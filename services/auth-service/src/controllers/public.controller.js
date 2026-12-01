import crypto from "crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/user.model.js";
import getCareerApplicationModel from "../models/careerApplication.model.js";
import { sendEmail } from "../utils/email.js";

const CURATED_CRITICAL_CASES = [
  {
    id: "case-stemi-01",
    code: "CODE STEMI",
    title: "Acute Anterior Wall Myocardial Infarction",
    department: "Cardiology",
    severity: "Critical Cardiac",
    responseTime: "18 mins Door-to-Balloon",
    outcome: "Full Cardiac Recovery",
    summary:
      "Rapid emergency primary angioplasty and stenting performed for an acute total LAD coronary occlusion, restoring myocardial perfusion within 18 minutes of ER arrival.",
    protocolSteps: [
      "Pre-hospital ECG & AI red-flag triage alert",
      "Direct Cath-Lab activation bypassing standard intake",
      "Primary PCI with post-procedure CCU monitoring",
    ],
  },
  {
    id: "case-stroke-02",
    code: "STROKE CODE",
    title: "Acute Ischemic Stroke (MCA Occlusion)",
    department: "Neurology",
    severity: "Neuro Emergency",
    responseTime: "24 mins Door-to-Needle",
    outcome: "Zero Neurological Deficit",
    summary:
      "Immediate CT-angiography and intravenous thrombolysis followed by mechanical thrombectomy for a sudden-onset left hemispheric ischemic stroke.",
    protocolSteps: [
      "Immediate FAST triage & stat non-contrast head CT",
      "IV alteplase initiated inside 24 minutes",
      "Neuro-ICU monitoring & early neuro-rehabilitation",
    ],
  },
  {
    id: "case-trauma-03",
    code: "LEVEL-1 TRAUMA",
    title: "Multi-System Polytrauma & Pelvic Stabilization",
    department: "Orthopedics",
    severity: "Level-1 Trauma",
    responseTime: "9 mins Trauma Team Activation",
    outcome: "Stabilized & Walking",
    summary:
      "Coordinated orthopedic, vascular, and critical-care resuscitation for complex pelvic ring fracture and hemorrhagic shock following high-impact trauma.",
    protocolSteps: [
      "Massive transfusion protocol & bedside FAST ultrasound",
      "External pelvic fixation & damage-control surgery",
      "Multidisciplinary ICU & reconstructive follow-up",
    ],
  },
  {
    id: "case-ards-04",
    code: "ACUTE ICU",
    title: "Severe ARDS & Acute Respiratory Failure",
    department: "Pulmonology",
    severity: "Intensive Care",
    responseTime: "6 mins ICU Intubation",
    outcome: "Weaned & Discharged",
    summary:
      "Lung-protective mechanical ventilation, prone positioning, and targeted antimicrobial therapy reversing severe hypoxemic respiratory failure.",
    protocolSteps: [
      "Rapid-sequence airway stabilization & arterial monitoring",
      "Prone-positioning cycles & continuous FiO2 titration",
      "Gradual ventilator weaning & pulmonary rehab",
    ],
  },
  {
    id: "case-nicu-05",
    code: "NICU CRITICAL",
    title: "Preterm Neonatal Sepsis & Respiratory Distress",
    department: "Pediatrics",
    severity: "Neonatal ICU",
    responseTime: "5 mins NICU Response",
    outcome: "Healthy Growth Milestone",
    summary:
      "Surfactant therapy, non-invasive CPAP support, and precision neonatal sepsis bundle for a 29-week preterm infant.",
    protocolSteps: [
      "Thermal stabilization & non-invasive CPAP ventilation",
      "Empiric targeted neonatal antimicrobial coverage",
      "24/7 neonatologist & specialized NICU nursing care",
    ],
  },
  {
    id: "case-gi-06",
    code: "GI BLEED",
    title: "Massive Upper GI Hemorrhage & Shock",
    department: "Gastroenterology",
    severity: "Emergency Endoscopy",
    responseTime: "22 mins Endoscopy",
    outcome: "Hemostasis Achieved",
    summary:
      "Urgent hemodynamic resuscitation and dual-modality endoscopic hemostasis arresting active arterial bleeding without open surgery.",
    protocolSteps: [
      "Dual large-bore IV resuscitation & blood typing",
      "Emergent bedside therapeutic upper GI endoscopy",
      "High-dose PPI infusion & 48-hour step-down care",
    ],
  },
];

const mapApplicationRoleToUserRole = (appRole) => {
  switch (String(appRole || "").toUpperCase()) {
    case "DOCTOR":
      return "DOCTOR";
    case "NURSE":
      return "NURSE";
    case "RECEPTIONIST":
      return "RECEPTIONIST";
    case "PHARMACIST":
      return "PHARMACIST";
    case "LAB_TECHNICIAN":
      return "LAB_TECHNICIAN";
    default:
      return "STAFF";
  }
};

const splitNameSafely = (fullName) => {
  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return { firstName: "Staff", lastName: "Member" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "Staff" };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
};

/* =========================================================================
   GET /api/auth/public-stats
   Returns live aggregated hospital telemetry (no PII exposed)
========================================================================= */
export const getPublicStats = asyncHandler(async (req, res) => {
  let dbPatients = 0;
  let dbDoctors = 0;
  let dbCompletedAppointments = 0;
  let dbTotalAppointments = 0;
  let dbMedicalRecords = 0;
  let dbResolvedRecords = 0;
  let departments = [];
  let liveMedicalHighlights = [];

  if (mongoose.connection.readyState === 1) {
    try {
      const patientDb = mongoose.connection.useDb("patient-db");
      const doctorDb = mongoose.connection.useDb("doctor-db");
      const appointmentDb = mongoose.connection.useDb("appointment-db");
      const medicalRecordDb = mongoose.connection.useDb("medical-record-db");

      const [
        patientsCount,
        doctorsCount,
        distinctDepts,
        completedAppts,
        totalAppts,
        recordsCount,
        resolvedCount,
        recentDiagnoses,
      ] = await Promise.all([
        patientDb.collection("patients").countDocuments().catch(() => 0),
        doctorDb.collection("doctors").countDocuments().catch(() => 0),
        doctorDb.collection("doctors").distinct("department").catch(() => []),
        appointmentDb
          .collection("appointments")
          .countDocuments({ status: "COMPLETED" })
          .catch(() => 0),
        appointmentDb.collection("appointments").countDocuments().catch(() => 0),
        medicalRecordDb.collection("medicalrecords").countDocuments().catch(() => 0),
        medicalRecordDb
          .collection("medicalrecords")
          .countDocuments({ status: "RESOLVED" })
          .catch(() => 0),
        medicalRecordDb
          .collection("medicalrecords")
          .find({}, { projection: { diagnosis: 1, treatment: 1, status: 1, createdAt: 1, _id: 0 } })
          .sort({ createdAt: -1 })
          .limit(4)
          .toArray()
          .catch(() => []),
      ]);

      dbPatients = patientsCount || 0;
      dbDoctors = doctorsCount || 0;
      departments = Array.isArray(distinctDepts) ? distinctDepts.filter(Boolean) : [];
      dbCompletedAppointments = completedAppts || 0;
      dbTotalAppointments = totalAppts || 0;
      dbMedicalRecords = recordsCount || 0;
      dbResolvedRecords = resolvedCount || 0;
      liveMedicalHighlights = Array.isArray(recentDiagnoses) ? recentDiagnoses : [];
    } catch (err) {
      console.warn("[Public Stats] Aggregation fallback:", err.message);
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        telemetry: {
          registeredPatients: dbPatients,
          completedConsultations: dbCompletedAppointments,
          totalAppointments: dbTotalAppointments,
          activeDoctors: dbDoctors,
          departmentsCount: departments.length || 10,
          departments:
            departments.length > 0
              ? departments
              : [
                  "Cardiology",
                  "Neurology",
                  "Orthopedics",
                  "Pulmonology",
                  "Pediatrics",
                  "Gastroenterology",
                  "Dermatology",
                  "General Medicine",
                ],
          medicalRecordsManaged: dbMedicalRecords,
          resolvedCases: dbResolvedRecords,
        },
        criticalCases: CURATED_CRITICAL_CASES,
        recentClinicalActivity: liveMedicalHighlights,
      },
      "Public hospital telemetry retrieved"
    )
  );
});

/* =========================================================================
   POST /api/auth/careers/apply
   Submit an application for Doctor, Nurse, Receptionist, or Other roles
========================================================================= */
export const submitCareerApplication = asyncHandler(async (req, res) => {
  const CareerApplication = getCareerApplicationModel();
  const payload = req.body;
  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const applicationRef = `HMS-${payload.role.slice(0, 3)}-${randomSuffix}`;

  const application = await CareerApplication.create({
    ...payload,
    applicationRef,
    status: "SUBMITTED",
  });

  const roleLabel =
    payload.role === "OTHER" && payload.otherRoleTitle
      ? payload.otherRoleTitle
      : payload.role.replace("_", " ");

  sendEmail({
    to: payload.email,
    subject: `Application Received (${applicationRef}) - MediFlow HMS Careers`,
    text: `Hello ${payload.fullName},\n\nThank you for applying for the ${roleLabel} position at MediFlow Medical Centre.\n\nYour application reference ID is: ${applicationRef}\nDepartment: ${payload.department || "General"}\n\nOur HR & Medical Credentialing team will review your profile and reach out shortly.\n\nBest regards,\nMediFlow Medical Centre Talent Team`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:10px;">
      <h2 style="color:#0f172a;margin-top:0;">Application Received</h2>
      <p style="color:#475569;">Hello <strong>${payload.fullName}</strong>,</p>
      <p style="color:#475569;">Thank you for applying for the <strong>${roleLabel}</strong> role at <strong>MediFlow Medical Centre</strong>.</p>
      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:14px;margin:16px 0;">
        <div style="font-size:12px;color:#0369a1;text-transform:uppercase;font-weight:700;">Application Reference</div>
        <div style="font-size:20px;color:#0f172a;font-weight:700;letter-spacing:1px;">${applicationRef}</div>
      </div>
      <p style="color:#64748b;font-size:13px;">Our credentialing and recruitment team will review your qualifications and contact you via email or phone.</p>
    </div>`,
  }).catch((err) => {
    console.warn("[Careers] Confirmation email skipped:", err.message);
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        _id: application._id,
        applicationRef: application.applicationRef,
        role: application.role,
        otherRoleTitle: application.otherRoleTitle,
        fullName: application.fullName,
        status: application.status,
        createdAt: application.createdAt,
      },
      "Career application submitted successfully"
    )
  );
});

/* =========================================================================
   GET /api/auth/careers
   Admin-only list of career applications with counts summary
========================================================================= */
export const listCareerApplications = asyncHandler(async (req, res) => {
  const CareerApplication = getCareerApplicationModel();
  const { status, role } = req.query;

  const filter = {};
  if (status && status !== "ALL") {
    filter.status = String(status).toUpperCase();
  }
  if (role && role !== "ALL") {
    filter.role = String(role).toUpperCase();
  }

  const [applications, totalCount, pendingCount, approvedCount, rejectedCount] =
    await Promise.all([
      CareerApplication.find(filter).sort({ createdAt: -1 }).limit(200).lean(),
      CareerApplication.countDocuments(),
      CareerApplication.countDocuments({
        status: { $in: ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"] },
      }),
      CareerApplication.countDocuments({ status: { $in: ["APPROVED", "HIRED"] } }),
      CareerApplication.countDocuments({ status: "REJECTED" }),
    ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        applications,
        summary: {
          total: totalCount,
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
        },
      },
      "Career applications retrieved"
    )
  );
});

/* =========================================================================
   PATCH /api/auth/careers/:id/approve
   Admin approves applicant -> creates Staff/Doctor User account (+ Doctor profile)
========================================================================= */
export const approveCareerApplication = asyncHandler(async (req, res) => {
  const CareerApplication = getCareerApplicationModel();
  const { id } = req.params;
  const { adminRemarks = "", appointmentCharges = 15, customPassword } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid career application ID");
  }

  const application = await CareerApplication.findById(id);
  if (!application) {
    throw new ApiError(404, "Career application not found");
  }

  if (application.status === "APPROVED") {
    throw new ApiError(400, "This application has already been approved");
  }

  const targetUserRole = mapApplicationRoleToUserRole(application.role);
  const { firstName, lastName } = splitNameSafely(application.fullName);

  // Check if user account already exists with this email
  let userAccount = await User.findOne({ email: application.email.toLowerCase() });
  let temporaryPassword = null;
  let alreadyExisted = false;

  if (userAccount) {
    alreadyExisted = true;
    userAccount.role = targetUserRole;
    userAccount.isVerified = true;
    userAccount.isActive = true;
    await userAccount.save();
  } else {
    temporaryPassword =
      customPassword || `MediFlow@${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    userAccount = await User.create({
      firstName,
      lastName,
      email: application.email.toLowerCase(),
      phone: application.phone || undefined,
      password: hashedPassword,
      passwordHistory: [hashedPassword],
      role: targetUserRole,
      isVerified: true,
      isActive: true,
    });
  }

  // If approved as DOCTOR, automatically provision a Doctor profile in doctor-db
  if (targetUserRole === "DOCTOR") {
    try {
      const doctorDb = mongoose.connection.useDb("doctor-db", { useCache: true });
      const generatedLicense =
        application.licenseNumber?.trim() ||
        `LIC-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

      await doctorDb.collection("doctors").updateOne(
        { userId: userAccount._id },
        {
          $setOnInsert: {
            userId: userAccount._id,
            firstName: firstName.length >= 2 ? firstName : `${firstName}Dr`,
            lastName: lastName.length >= 2 ? lastName : "Doctor",
            specialization: application.department || "General Medicine",
            qualification: application.qualification || "MBBS",
            appointmentCharges: Number(appointmentCharges) || 15,
            licenseNumber: generatedLicense,
            phone: application.phone || "9876543210",
            email: application.email.toLowerCase(),
            experience: Number(application.experienceYears) || 1,
            department: application.department || "General Medicine",
            available: true,
            address: {
              line1: "MediFlow Medical Centre",
              city: "New Delhi",
              state: "Delhi",
              postalCode: "110001",
              country: "India",
            },
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );
    } catch (docErr) {
      console.error("[Careers Approve] Failed to provision Doctor profile:", docErr.message);
    }
  }

  const reviewerId = req.user?._id || req.user?.id || null;
  let reviewerName = req.user?.email || "Admin";
  if (reviewerId) {
    const reviewerDoc = await User.findById(reviewerId).select("firstName lastName email").lean().catch(() => null);
    if (reviewerDoc?.firstName) {
      reviewerName = `${reviewerDoc.firstName} ${reviewerDoc.lastName || ""}`.trim();
    }
  }

  application.status = "APPROVED";
  application.reviewedBy = reviewerId;
  application.reviewedByName = reviewerName;
  application.reviewedAt = new Date();
  application.adminRemarks = adminRemarks;
  application.provisionedUserId = userAccount._id;
  application.provisionedRole = targetUserRole;
  await application.save();

  const roleLabel =
    application.role === "OTHER" && application.otherRoleTitle
      ? application.otherRoleTitle
      : targetUserRole;

  sendEmail({
    to: application.email,
    subject: `Congratulations! Application Approved (${application.applicationRef}) - MediFlow HMS`,
    text: `Hello ${application.fullName},\n\nYour application (${application.applicationRef}) for ${roleLabel} at MediFlow Medical Centre has been APPROVED.\n\nLogin Email: ${application.email}\nRole: ${targetUserRole}\n${
      temporaryPassword
        ? `Temporary Password: ${temporaryPassword}\nPlease sign in and change your password immediately.\n`
        : "Your existing account has been upgraded to the approved staff role.\n"
    }\n${adminRemarks ? `Admin Remarks: ${adminRemarks}\n` : ""}\nWelcome aboard,\nMediFlow Medical Centre`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:10px;">
      <h2 style="color:#047857;margin-top:0;">Application Approved!</h2>
      <p style="color:#334155;">Hello <strong>${application.fullName}</strong>,</p>
      <p style="color:#334155;">Congratulations! Your application (<strong>${application.applicationRef}</strong>) for <strong>${roleLabel}</strong> has been approved.</p>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:16px 0;">
        <p style="margin:4px 0;font-size:14px;"><strong>Portal Email:</strong> ${application.email}</p>
        <p style="margin:4px 0;font-size:14px;"><strong>Assigned Role:</strong> ${targetUserRole}</p>
        ${
          temporaryPassword
            ? `<p style="margin:4px 0;font-size:14px;"><strong>Temporary Password:</strong> <code>${temporaryPassword}</code></p>`
            : `<p style="margin:4px 0;font-size:13px;color:#475569;">Use your existing account password to sign in.</p>`
        }
      </div>
      ${adminRemarks ? `<p style="color:#475569;font-size:13px;"><strong>Remarks:</strong> ${adminRemarks}</p>` : ""}
      <p style="color:#64748b;font-size:12px;">You can now sign in to access your staff portal and leave management workspace.</p>
    </div>`,
  }).catch((err) => {
    console.warn("[Careers Approve] Approval email skipped:", err.message);
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        application,
        provisionedCredentials: {
          userId: userAccount._id,
          email: userAccount.email,
          role: targetUserRole,
          temporaryPassword,
          alreadyExisted,
        },
      },
      "Application approved and staff portal account provisioned"
    )
  );
});

/* =========================================================================
   PATCH /api/auth/careers/:id/reject
   Admin rejects applicant with optional remarks
========================================================================= */
export const rejectCareerApplication = asyncHandler(async (req, res) => {
  const CareerApplication = getCareerApplicationModel();
  const { id } = req.params;
  const { adminRemarks = "" } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid career application ID");
  }

  const application = await CareerApplication.findById(id);
  if (!application) {
    throw new ApiError(404, "Career application not found");
  }

  if (application.status === "APPROVED") {
    throw new ApiError(400, "Cannot reject an already approved application");
  }

  const reviewerId = req.user?._id || req.user?.id || null;
  let reviewerName = req.user?.email || "Admin";
  if (reviewerId) {
    const reviewerDoc = await User.findById(reviewerId).select("firstName lastName email").lean().catch(() => null);
    if (reviewerDoc?.firstName) {
      reviewerName = `${reviewerDoc.firstName} ${reviewerDoc.lastName || ""}`.trim();
    }
  }

  application.status = "REJECTED";
  application.reviewedBy = reviewerId;
  application.reviewedByName = reviewerName;
  application.reviewedAt = new Date();
  application.adminRemarks = adminRemarks;
  await application.save();

  sendEmail({
    to: application.email,
    subject: `Application Update (${application.applicationRef}) - MediFlow Medical Centre`,
    text: `Hello ${application.fullName},\n\nThank you for your interest in MediFlow Medical Centre (${application.applicationRef}). After review, we are unable to proceed with your application at this time.\n${
      adminRemarks ? `\nNotes: ${adminRemarks}\n` : ""
    }\nBest regards,\nMediFlow Medical Centre HR Team`,
  }).catch((err) => {
    console.warn("[Careers Reject] Email skipped:", err.message);
  });

  return res.status(200).json(
    new ApiResponse(200, { application }, "Career application marked as rejected")
  );
});
