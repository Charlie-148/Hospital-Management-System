import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import env from "../config/env.js";
import Appointment from "../models/appointment.model.js";

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const host = env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(env.SMTP_PORT) || 465;
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASSWORD;
  const secure = port === 465;

  if (user && pass) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
    return cachedTransporter;
  }
  return null;
};

// Internal service-to-service auth token generator
const getServiceToken = () => {
  return jwt.sign(
    { id: "000000000000000000000001", role: "ADMIN", email: "system@hospital.internal" },
    env.ACCESS_TOKEN_SECRET,
    { expiresIn: "10m" }
  );
};

/**
 * Fetch patient contact info (Email, Phone, Name)
 */
export const resolvePatientContact = async (patientId) => {
  try {
    const token = getServiceToken();
    let patientData = null;

    // 1. Try fetching patient profile by patientId
    let pRes = await fetch(`${env.PATIENT_SERVICE_URL}/api/patients/${patientId}`, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);

    // If 404, patientId might be the auth userId
    if (!pRes || !pRes.ok) {
      pRes = await fetch(`${env.PATIENT_SERVICE_URL}/api/patients/user/${patientId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }

    if (pRes && pRes.ok) {
      const json = await pRes.json();
      patientData = json.data || json;
    }

    let email = "";
    let phone = patientData?.phone || "";
    let name = patientData ? `${patientData.firstName || ""} ${patientData.lastName || ""}`.trim() : "";

    // 2. Fetch email & info from auth service
    const userId = patientData?.userId || (String(patientId).match(/^[0-9a-fA-F]{24}$/) ? patientId : null);
    if (userId) {
      const uRes = await fetch(`${env.AUTH_SERVICE_URL}/api/auth/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
      if (uRes && uRes.ok) {
        const uJson = await uRes.json();
        const userObj = uJson.data || uJson.user;
        if (userObj) {
          if (!email) email = userObj.email || "";
          if (!phone) phone = userObj.phone || "";
          if (!name) name = `${userObj.firstName || ""} ${userObj.lastName || ""}`.trim();
        }
      }
    }

    // Direct MongoDB fallback for 100% reliable patient contact resolution
    if (!email && mongoose.connection?.client) {
      try {
        const client = mongoose.connection.client;
        const targetUserId = userId || (mongoose.isValidObjectId(patientId) ? new mongoose.Types.ObjectId(patientId) : null);
        if (targetUserId) {
          const uDoc = await client.db("auth-db").collection("users").findOne({
            $or: [
              { _id: targetUserId },
              { _id: String(targetUserId) },
            ],
          });
          if (uDoc) {
            if (!email) email = uDoc.email || "";
            if (!phone) phone = uDoc.phone || "";
            if (!name) name = `${uDoc.firstName || ""} ${uDoc.lastName || ""}`.trim();
          }
        }
      } catch (e) {}
    }

    // Never return the host email as patient email
    if (email && email.trim().toLowerCase() === "suryansh1807@gmail.com") {
      email = "";
    }

    return { email, phone, name, userId: patientData?.userId || patientId };
  } catch (err) {
    console.warn(`[Appointment Notifier] Error resolving patient contact (${patientId}):`, err.message);
    return { email: "", phone: "", name: "Valued Patient", userId: patientId };
  }
};

/**
 * Fetch doctor info (Name, Specialization)
 */
export const resolveDoctorInfo = async (doctorId) => {
  try {
    const token = getServiceToken();
    const dRes = await fetch(`${env.DOCTOR_SERVICE_URL}/api/doctors/${doctorId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (dRes.ok) {
      const json = await dRes.json();
      const doc = json.data || json;
      return {
        name: `Dr. ${doc.firstName || ""} ${doc.lastName || ""}`.trim(),
        specialization: doc.specialization || "General Medicine",
        department: doc.department || "Clinical",
      };
    }
  } catch (err) {
    console.warn(`[Appointment Notifier] Error resolving doctor info (${doctorId}):`, err.message);
  }
  return { name: "Doctor", specialization: "Specialist", department: "Clinical" };
};

/**
 * Dispatch Email to recipient
 */
export const dispatchEmail = async ({ to, subject, html, text }) => {
  const recipient = (to || "").trim().toLowerCase();
  if (!recipient || !recipient.includes("@")) {
    console.log(`[Appointment Notifier] Skipping email: Invalid recipient (${to})`);
    return false;
  }

  // Never send confirmation or notifications to host email suryansh1807@gmail.com
  if (recipient === "suryansh1807@gmail.com") {
    console.warn(`[Appointment Notifier] Blocked email dispatch to host address: ${recipient}. Notifications must only go to the user's personal email.`);
    return false;
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[Appointment Notifier] SMTP transporter not configured");
    return false;
  }

  try {
    const info = await transporter.sendMail({
      from: env.MAIL_FROM || "Hospital Management System <suryansh1807@gmail.com>",
      to: recipient,
      subject,
      text: text || subject,
      html,
    });
    console.log(`[Appointment Notifier] 📧 Email delivered to ${recipient} | Msg ID: ${info.messageId}`);
    return true;
  } catch (err) {
    console.error(`[Appointment Notifier] Failed to send email to ${recipient}:`, err.message);
    return false;
  }
};

/**
 * Dispatch SMS to patient phone
 */
export const dispatchSMS = async ({ phone, message }) => {
  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  if (!cleanPhone || cleanPhone.length < 10) {
    console.log(`[Appointment Notifier] Skipping SMS: Invalid phone number (${phone})`);
    return false;
  }

  console.info(
    `\n============================================================\n` +
    `📱 [SMS Dispatch - Patient Notification]\n` +
    `   Recipient Mobile: +91-${cleanPhone}\n` +
    `   Message Content:  ${message}\n` +
    `============================================================\n`
  );

  // If Fast2SMS or Twilio is configured in env
  const provider = process.env.SMS_PROVIDER?.toUpperCase();
  if (provider === "FAST2SMS" && process.env.FAST2SMS_API_KEY) {
    try {
      await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "q",
          message,
          numbers: cleanPhone,
        }),
      });
      return true;
    } catch (e) {
      console.warn("[Appointment Notifier] Fast2SMS dispatch error:", e.message);
    }
  }

  return true;
};

/**
 * Record in-app notification in notification-service
 */
export const createInAppNotification = async ({ userId, title, message, appointmentId }) => {
  if (!userId) return;
  try {
    const token = getServiceToken();
    await fetch(`${env.NOTIFICATION_SERVICE_URL}/api/notifications`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        userId,
        type: "APPOINTMENT",
        title,
        message,
        data: { appointmentId },
      }),
    });
  } catch (err) {
    console.warn("[Appointment Notifier] In-app notification creation skipped:", err.message);
  }
};

/**
 * Send Booking Confirmation (Email + SMS + In-App)
 */
export const sendAppointmentBookingConfirmation = async (appointment, actor = null) => {
  try {
    let emailTo = appointment.patientEmail || actor?.email || "";
    let phoneTo = appointment.patientPhone || actor?.phone || "";
    let patientName =
      appointment.patientName ||
      (actor ? `${actor.firstName || ""} ${actor.lastName || ""}`.trim() : "") ||
      "";
    let doctorName = appointment.doctorName || "";
    let doctorSpec = appointment.doctorSpecialization || "";
    let doctorDept = appointment.doctorDepartment || "";
    let patientUserId = appointment.patientId;

    // Resolve any missing patient or doctor details
    if (!emailTo || !phoneTo || !patientName) {
      const patient = await resolvePatientContact(appointment.patientId);
      if (patient) {
        if (!emailTo) emailTo = patient.email;
        if (!phoneTo) phoneTo = patient.phone;
        if (!patientName || patientName === "Valued Patient") patientName = patient.name;
        if (patient.userId) patientUserId = patient.userId;
      }
    }

    if (!doctorName) {
      const doctor = await resolveDoctorInfo(appointment.doctorId);
      if (doctor) {
        doctorName = doctor.name;
        if (!doctorSpec) doctorSpec = doctor.specialization;
        if (!doctorDept) doctorDept = doctor.department;
      }
    }

    // Default fallbacks
    if (!patientName) patientName = "Valued Patient";
    if (!doctorName) doctorName = "Attending Specialist";
    if (!doctorSpec) doctorSpec = "General Consultation";
    // Never fallback emailTo to host address suryansh1807@gmail.com
    if (emailTo && String(emailTo).trim().toLowerCase() === "suryansh1807@gmail.com") {
      emailTo = "";
    }

    const formattedDate = new Date(appointment.scheduledAt).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    // Update appointment document cache
    appointment.patientEmail = emailTo;
    if (phoneTo) appointment.patientPhone = phoneTo;
    appointment.doctorName = doctorName;
    appointment.doctorSpecialization = doctorSpec;
    if (doctorDept) appointment.doctorDepartment = doctorDept;
    appointment.patientName = patientName;
    await appointment.save().catch(() => {});

    // 1. Dispatch Email with Full Consultation & Contact / Timing Change Details
    if (emailTo) {
      const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); padding: 24px; border-radius: 10px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.025em;">Appointment Confirmed</h1>
          <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.95;">Hospital Management System • Official Booking Receipt</p>
        </div>

        <!-- Body -->
        <div style="padding: 24px 8px 12px 8px;">
          <p style="font-size: 15px; color: #1e293b; margin-top: 0;">
            Dear <strong>${patientName}</strong>,
          </p>
          <p style="font-size: 14px; color: #475569; line-height: 1.6;">
            Your medical consultation appointment has been successfully scheduled with <strong>${doctorName}</strong>. Below are your consultation details and essential contact info:
          </p>

          <!-- Appointment Summary Table -->
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600; width: 140px;">Doctor:</td>
                <td style="padding: 8px 0; color: #0f172a; font-weight: 700;">${doctorName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Specialization:</td>
                <td style="padding: 8px 0; color: #0284c7; font-weight: 600;">${doctorSpec} ${doctorDept ? `• ${doctorDept} Department` : ""}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Date & Time:</td>
                <td style="padding: 8px 0; color: #0f172a; font-weight: 700; font-size: 15px;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Consultation Fee:</td>
                <td style="padding: 8px 0; color: #16a34a; font-weight: 700; font-size: 15px;">$${Number(appointment.appointmentCharges ?? 20).toFixed(2)} (Affordable Clinic Rate)</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Reason for Visit:</td>
                <td style="padding: 8px 0; color: #334155;">${appointment.reason || "General Medical Consultation"}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Booking Ref ID:</td>
                <td style="padding: 8px 0; font-family: monospace; color: #475569; font-weight: 600;">${appointment._id}</td>
              </tr>
            </table>
          </div>

          <!-- Contact & Timing Change Info Box -->
          <div style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 10px; padding: 18px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #166534; font-size: 14px; font-weight: 700; display: flex; align-items: center;">
              📞 Need to Change Timing or Contact the Hospital?
            </h3>
            <p style="margin: 0 0 12px 0; color: #15803d; font-size: 13px; line-height: 1.5;">
              If you need to reschedule, modify consultation timing, or have queries prior to your visit, please reach out through any of these communication channels:
            </p>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 5px 0; color: #166534; font-weight: 600; width: 140px;">Clinic Helpline:</td>
                <td style="padding: 5px 0; color: #0f172a; font-weight: 700;">+91 98765 43210 / +91 1800-123-4567</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #166534; font-weight: 600;">Hospital Email:</td>
                <td style="padding: 5px 0; color: #0284c7; font-weight: 600;">support@hospital-care.org</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #166534; font-weight: 600;">Location / OPD:</td>
                <td style="padding: 5px 0; color: #334155;">Central Hospital Complex, OPD Wing - Block B, 2nd Floor</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; color: #166534; font-weight: 600;">Timing Policy:</td>
                <td style="padding: 5px 0; color: #334155;">You can reschedule online via the Patient Portal or call us at least 2 hours prior to your slot.</td>
              </tr>
            </table>
          </div>

          <!-- Guidelines -->
          <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 14px; margin-top: 20px; font-size: 12.5px; color: #92400e; line-height: 1.5;">
            <strong>Patient Instructions:</strong> Please arrive at the clinic 10-15 minutes prior to your scheduled consultation. Kindly bring your previous medical prescriptions or diagnostic reports.
          </div>
        </div>

        <!-- Footer -->
        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center; font-size: 12px; color: #94a3b8;">
          <p style="margin: 0;">Hospital Management System • Automated Patient Notification Service</p>
        </div>
      </div>
      `;

      await dispatchEmail({
        to: emailTo,
        subject: `Appointment Confirmed: ${doctorName} on ${formattedDate} | Booking #${appointment._id?.toString().slice(-6)}`,
        html: emailHtml,
        text: `Dear ${patientName}, your appointment with ${doctorName} is confirmed for ${formattedDate}. Contact Helpline: +91 98765 43210 for time changes or queries. Booking Ref: ${appointment._id}`,
      });
    }

    // 2. Dispatch SMS
    if (phoneTo) {
      const smsMessage = `HMS: Dear ${patientName}, appointment confirmed with ${doctorName} on ${formattedDate}. Ref ID: ${appointment._id}. For time change or info, call +91-9876543210.`;
      await dispatchSMS({ phone: phoneTo, message: smsMessage });
    }

    // 3. In-App Notification
    await createInAppNotification({
      userId: patientUserId,
      title: "Appointment Booked Successfully",
      message: `Your appointment with ${doctorName} is confirmed for ${formattedDate}. Helpline: +91 98765 43210.`,
      appointmentId: appointment._id,
    });
  } catch (error) {
    console.error("[Appointment Notifier] Confirmation dispatch failed:", error.message);
  }
};

/**
 * Send Reminder Notification (1 Day Before or Same Day)
 */
export const sendAppointmentReminderNotification = async (appointment, reminderType) => {
  try {
    const patientName = appointment.patientName || "Valued Patient";
    const doctorName = appointment.doctorName || "Doctor";
    const emailTo = appointment.patientEmail;
    const phoneTo = appointment.patientPhone;

    const formattedDate = new Date(appointment.scheduledAt).toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const isOneDay = reminderType === "1_DAY";
    const timeText = isOneDay ? "tomorrow" : "today in a few hours";
    const subjectPrefix = isOneDay ? "Reminder: Appointment Tomorrow" : "Urgent Reminder: Appointment Today";

    if (emailTo) {
      const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="background-color: ${isOneDay ? "#0284c7" : "#e11d48"}; padding: 18px; border-radius: 8px 8px 0 0; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">${subjectPrefix}</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px;">Hospital Management System Reminder</p>
        </div>
        <div style="padding: 24px;">
          <p style="font-size: 15px; color: #334155;">Hello <strong>${patientName}</strong>,</p>
          <p style="font-size: 14px; color: #475569; line-height: 1.5;">
            This is a friendly reminder that you have a scheduled appointment with <strong>${doctorName}</strong> ${timeText}:
          </p>
          <div style="background-color: #f1f5f9; border-left: 4px solid #0284c7; padding: 14px; margin: 18px 0; border-radius: 4px;">
            <p style="margin: 0; font-size: 15px; font-weight: bold; color: #0f172a;">${formattedDate}</p>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">Specialist: ${doctorName}</p>
          </div>
          <p style="font-size: 13px; color: #64748b;">
            Please ensure you have your medical records and arrive on time. If you need to reschedule or cancel, please contact the reception.
          </p>
        </div>
      </div>
      `;

      await dispatchEmail({
        to: emailTo,
        subject: `${subjectPrefix} with ${doctorName} at ${formattedDate}`,
        html: emailHtml,
        text: `Reminder: You have an appointment with ${doctorName} ${timeText} at ${formattedDate}.`,
      });
    }

    if (phoneTo) {
      const smsMessage = `HMS Reminder: You have an appointment ${timeText} at ${formattedDate} with ${doctorName}. Please arrive 10m early.`;
      await dispatchSMS({ phone: phoneTo, message: smsMessage });
    }

    await createInAppNotification({
      userId: appointment.patientId,
      title: `${subjectPrefix}`,
      message: `Your appointment with ${doctorName} is scheduled for ${formattedDate}.`,
      appointmentId: appointment._id,
    });
  } catch (error) {
    console.error(`[Appointment Notifier] ${reminderType} reminder dispatch failed:`, error.message);
  }
};

/**
 * Background Cron Job: Expiration & Reminders
 */
export const runAppointmentBackgroundJobs = async () => {
  try {
    const now = new Date();

    // 1. TTL / Status Expiration:
    // Any SCHEDULED appointment whose scheduledAt was more than 2 hours ago is marked EXPIRED
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const expireResult = await Appointment.updateMany(
      {
        status: "SCHEDULED",
        scheduledAt: { $lt: twoHoursAgo },
      },
      {
        $set: { status: "EXPIRED" },
      }
    );

    if (expireResult.modifiedCount > 0) {
      console.log(`[Appointment Jobs] ⏰ Marked ${expireResult.modifiedCount} overdue appointments as EXPIRED (TTL).`);
    }

    // 2. 1-Day Before Reminder: (Between 23 and 25 hours from now)
    const reminder1DayStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const reminder1DayEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    const upcoming1DayAppointments = await Appointment.find({
      status: "SCHEDULED",
      reminder1DaySent: { $ne: true },
      scheduledAt: { $gte: reminder1DayStart, $lte: reminder1DayEnd },
    });

    for (const apt of upcoming1DayAppointments) {
      await sendAppointmentReminderNotification(apt, "1_DAY");
      apt.reminder1DaySent = true;
      await apt.save().catch(() => {});
    }

    // 3. Same-Day Reminder (1 to 3 hours before appointment):
    const reminderSameDayStart = new Date(now.getTime() + 1 * 60 * 60 * 1000);
    const reminderSameDayEnd = new Date(now.getTime() + 3 * 60 * 60 * 1000);

    const upcomingSameDayAppointments = await Appointment.find({
      status: "SCHEDULED",
      reminderSameDaySent: { $ne: true },
      scheduledAt: { $gte: reminderSameDayStart, $lte: reminderSameDayEnd },
    });

    for (const apt of upcomingSameDayAppointments) {
      await sendAppointmentReminderNotification(apt, "SAME_DAY");
      apt.reminderSameDaySent = true;
      await apt.save().catch(() => {});
    }
  } catch (error) {
    console.error("[Appointment Jobs] Background job cycle failed:", error.message);
  }
};

