import mongoose from "mongoose";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Load environment variables if available
dotenv.config();

const ATLAS_BASE = "mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net";
const AUTH_MONGO_URI = process.env.AUTH_MONGO_URI || `${ATLAS_BASE}/auth-db?retryWrites=true&w=majority`;
const DOCTOR_MONGO_URI = process.env.DOCTOR_MONGO_URI || `${ATLAS_BASE}/doctor-db?retryWrites=true&w=majority`;
const PATIENT_MONGO_URI = process.env.PATIENT_MONGO_URI || `${ATLAS_BASE}/patient-db?retryWrites=true&w=majority`;

const BCRYPT_SALT_ROUNDS = 10;

// Schema definitions for seeding
const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["ADMIN", "DOCTOR", "PATIENT", "RECEPTIONIST"], default: "PATIENT" },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    passwordHistory: [{ type: String }],
    refreshToken: { type: String, default: null },
  },
  { timestamps: true }
);

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    specialization: { type: String, required: true, trim: true, index: true },
    qualification: { type: String, required: true, trim: true },
    appointmentCharges: { type: Number, min: 0, max: 20, default: 20 },
    licenseNumber: { type: String, required: true, unique: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    experience: { type: Number, required: true, min: 0, max: 80 },
    department: { type: String, required: true, trim: true, index: true },
    available: { type: Boolean, default: true, index: true },
    address: { type: addressSchema, required: true },
  },
  { timestamps: true, versionKey: false }
);

const patientSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"], required: true },
    bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
    phone: { type: String, required: true, trim: true },
    address: {
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true },
    },
    emergencyContact: {
      name: { type: String, required: true, trim: true },
      relationship: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
    },
    medicalHistory: [
      {
        condition: { type: String, required: true, trim: true },
        diagnosisDate: { type: Date },
        notes: { type: String, trim: true },
      },
    ],
    allergies: [
      {
        substance: { type: String, required: true, trim: true },
        reaction: { type: String, trim: true },
        severity: { type: String, enum: ["MILD", "MODERATE", "SEVERE"], default: "MILD" },
      },
    ],
    currentMedications: [
      {
        medicationName: { type: String, required: true, trim: true },
        dosage: { type: String, required: true, trim: true },
        frequency: { type: String, required: true, trim: true },
        prescribedBy: { type: String, trim: true },
        startDate: { type: Date },
        endDate: { type: Date },
        notes: { type: String, trim: true },
      },
    ],
    insurance: {
      providerName: { type: String, trim: true },
      policyNumber: { type: String, trim: true },
      memberId: { type: String, trim: true },
      groupNumber: { type: String, trim: true },
      planType: { type: String, trim: true },
      coverageStartDate: { type: Date },
      coverageEndDate: { type: Date },
      status: { type: String, enum: ["ACTIVE", "INACTIVE", "EXPIRED"], default: "ACTIVE" },
    },
    profileStatus: { type: String, enum: ["PENDING", "ACTIVE", "ON_HOLD", "ARCHIVED"], default: "ACTIVE" },
    isActive: { type: Boolean, default: true },
    notes: { type: String, trim: true },
    lastReviewedAt: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

// 30 Major Medical & Surgical Specialties Definitions
const SPECIALTY_DEFINITIONS = [
  // 1. General Medicine
  {
    department: "General Medicine",
    specialties: [
      { title: "General Physician", qual: "MBBS, MD (General Medicine)" },
      { title: "Internal Medicine Specialist", qual: "MBBS, MD (Internal Medicine), FACP" },
      { title: "Family Medicine Physician", qual: "MBBS, DNB (Family Medicine)" },
      { title: "Primary Care Physician", qual: "MBBS, MRCGP" },
    ],
  },
  // 2. Cardiology
  {
    department: "Cardiology",
    specialties: [
      { title: "Cardiologist", qual: "MBBS, MD, DM (Cardiology), FACC" },
      { title: "Interventional Cardiologist", qual: "MBBS, MD, DM (Interventional Cardiology), FSCAI" },
      { title: "Cardiac Electrophysiologist", qual: "MBBS, MD, DM, FHRS" },
      { title: "Preventive Cardiologist", qual: "MBBS, MD (Cardiology)" },
    ],
  },
  // 3. Neurology
  {
    department: "Neurology",
    specialties: [
      { title: "Neurologist", qual: "MBBS, MD, DM (Neurology)" },
      { title: "Neurophysician", qual: "MBBS, MD (Medicine), DM (Neurology)" },
      { title: "Stroke Specialist", qual: "MBBS, MD, Fellowship in Stroke Neurology" },
      { title: "Epileptologist", qual: "MBBS, MD, DM (Neurology), FAES" },
    ],
  },
  // 4. Neurosurgery
  {
    department: "Neurosurgery",
    specialties: [
      { title: "Neurosurgeon", qual: "MBBS, MS (Surgery), MCh (Neurosurgery)" },
      { title: "Spine Neurosurgeon", qual: "MBBS, MS, MCh (Neurosurgery), Fellowship in Spine" },
      { title: "Cerebrovascular Neurosurgeon", qual: "MBBS, MS, MCh (Neurosurgery)" },
    ],
  },
  // 5. Orthopedics & Orthopedic Surgery
  {
    department: "Orthopedics",
    specialties: [
      { title: "Orthopedic Surgeon", qual: "MBBS, MS (Orthopedics), FRCS" },
      { title: "Joint Replacement Specialist", qual: "MBBS, MS (Orthopedics), Fellowship in Arthroplasty" },
      { title: "Sports Medicine Specialist", qual: "MBBS, MS (Ortho), Fellowship in Arthroscopy" },
      { title: "Pediatric Orthopedic Surgeon", qual: "MBBS, MS (Orthopedics)" },
    ],
  },
  // 6. General Surgery
  {
    department: "General Surgery",
    specialties: [
      { title: "General Surgeon", qual: "MBBS, MS (General Surgery), FACS" },
      { title: "Laparoscopic Surgeon", qual: "MBBS, MS, FMAS, FIAGES" },
      { title: "Trauma Surgeon", qual: "MBBS, MS (Surgery), Fellowship in Trauma" },
    ],
  },
  // 7. Gastroenterology & Hepatology
  {
    department: "Gastroenterology",
    specialties: [
      { title: "Gastroenterologist", qual: "MBBS, MD, DM (Gastroenterology)" },
      { title: "Hepatologist", qual: "MBBS, MD, DM (Hepatology), FAASLD" },
      { title: "GI Endoscopist", qual: "MBBS, MD, DM (Gastroenterology)" },
    ],
  },
  // 8. Pulmonology / Respiratory Medicine
  {
    department: "Pulmonology",
    specialties: [
      { title: "Pulmonologist", qual: "MBBS, MD (Pulmonary Medicine), FCCP" },
      { title: "Respiratory Medicine Specialist", qual: "MBBS, DTCD, MD (Chest Medicine)" },
      { title: "Sleep Medicine Specialist", qual: "MBBS, MD (Pulmonology), ABSM" },
    ],
  },
  // 9. Dermatology
  {
    department: "Dermatology",
    specialties: [
      { title: "Dermatologist", qual: "MBBS, MD (Dermatology, Venereology & Leprosy)" },
      { title: "Cosmetic Dermatologist", qual: "MBBS, DVD, MD (Dermatology)" },
      { title: "Pediatric Dermatologist", qual: "MBBS, MD (Dermatology)" },
    ],
  },
  // 10. Pediatrics
  {
    department: "Pediatrics",
    specialties: [
      { title: "Pediatrician", qual: "MBBS, MD (Pediatrics), DCH, FAAP" },
      { title: "Neonatologist", qual: "MBBS, MD (Pediatrics), DM (Neonatology)" },
      { title: "Pediatric Pulmonologist", qual: "MBBS, MD (Pediatrics), Fellowship Pulm" },
      { title: "Pediatric Cardiologist", qual: "MBBS, MD (Pediatrics), DM (Pediatric Cardiology)" },
    ],
  },
  // 11. Obstetrics & Gynecology
  {
    department: "Obstetrics & Gynecology",
    specialties: [
      { title: "Gynecologist", qual: "MBBS, MS (Obstetrics & Gynecology), FACOG" },
      { title: "Obstetrician", qual: "MBBS, DGO, MD (OBG)" },
      { title: "Gynecologic Surgeon", qual: "MBBS, MS (OBG), Fellowship in Gynae-Oncology" },
      { title: "Reproductive Endocrinologist", qual: "MBBS, MS (OBG), Fellowship in Infertility" },
    ],
  },
  // 12. ENT (Otolaryngology)
  {
    department: "ENT",
    specialties: [
      { title: "ENT Specialist", qual: "MBBS, MS (ENT), DLO" },
      { title: "Otolaryngologist", qual: "MBBS, MS (Otolaryngology), FRCS" },
      { title: "Head and Neck Surgeon", qual: "MBBS, MS (ENT), MCh (Head & Neck)" },
    ],
  },
  // 13. Ophthalmology
  {
    department: "Ophthalmology",
    specialties: [
      { title: "Ophthalmologist", qual: "MBBS, MS (Ophthalmology), FICO" },
      { title: "Eye Surgeon", qual: "MBBS, DOMS, MS (Ophthal)" },
      { title: "Retinal Specialist", qual: "MBBS, MS (Ophthalmology), Vitreoretinal Fellowship" },
      { title: "Cornea Specialist", qual: "MBBS, MS (Ophthalmology), Cornea Fellowship" },
    ],
  },
  // 14. Urology
  {
    department: "Urology",
    specialties: [
      { title: "Urologist", qual: "MBBS, MS (Surgery), MCh (Urology)" },
      { title: "Urological Surgeon", qual: "MBBS, MS, MCh (Urology), FRCS" },
      { title: "Andrologist", qual: "MBBS, MS, MCh (Urology), Fellowship in Andrology" },
    ],
  },
  // 15. Nephrology
  {
    department: "Nephrology",
    specialties: [
      { title: "Nephrologist", qual: "MBBS, MD (Medicine), DM (Nephrology)" },
      { title: "Transplant Nephrologist", qual: "MBBS, MD, DM (Nephrology), FAST" },
      { title: "Clinical Nephrologist", qual: "MBBS, MD, DNB (Nephrology)" },
    ],
  },
  // 16. Endocrinology
  {
    department: "Endocrinology",
    specialties: [
      { title: "Endocrinologist", qual: "MBBS, MD (Medicine), DM (Endocrinology)" },
      { title: "Diabetologist", qual: "MBBS, MD, Post Graduate Diploma in Diabetology" },
      { title: "Thyroid Specialist", qual: "MBBS, MD, DM (Endocrinology), FACE" },
    ],
  },
  // 17. Oncology
  {
    department: "Oncology",
    specialties: [
      { title: "Medical Oncologist", qual: "MBBS, MD, DM (Medical Oncology), ESMO" },
      { title: "Surgical Oncologist", qual: "MBBS, MS, MCh (Surgical Oncology)" },
      { title: "Radiation Oncologist", qual: "MBBS, MD (Radiation Oncology)" },
    ],
  },
  // 18. Psychiatry
  {
    department: "Psychiatry",
    specialties: [
      { title: "Psychiatrist", qual: "MBBS, MD (Psychiatry), MRCPsych" },
      { title: "Neuropsychiatrist", qual: "MBBS, MD (Psychiatry), DPM" },
      { title: "Child and Adolescent Psychiatrist", qual: "MBBS, MD (Psychiatry), Fellowship Child Psych" },
    ],
  },
  // 19. Psychology
  {
    department: "Psychology",
    specialties: [
      { title: "Clinical Psychologist", qual: "M.Phil (Clinical Psychology), Ph.D." },
      { title: "Behavioral Therapist", qual: "M.Sc (Psychology), Post Graduate Diploma in CBT" },
      { title: "Neuropsychologist", qual: "Ph.D. in Clinical Neuropsychology" },
    ],
  },
  // 20. Dentistry
  {
    department: "Dentistry",
    specialties: [
      { title: "Dentist", qual: "BDS, MDS (Conservative Dentistry & Endodontics)" },
      { title: "Oral & Maxillofacial Surgeon", qual: "BDS, MDS (Oral & Maxillofacial Surgery)" },
      { title: "Orthodontist", qual: "BDS, MDS (Orthodontics & Dentofacial Orthopedics)" },
    ],
  },
  // 21. Anesthesiology
  {
    department: "Anesthesiology",
    specialties: [
      { title: "Anesthesiologist", qual: "MBBS, MD (Anesthesiology), DA" },
      { title: "Critical Care Specialist", qual: "MBBS, MD (Anesthesia), IDCCM, EDIC" },
      { title: "Pain Management Specialist", qual: "MBBS, MD (Anesthesiology), FIPP" },
    ],
  },
  // 22. Radiology
  {
    department: "Radiology",
    specialties: [
      { title: "Radiologist", qual: "MBBS, MD (Radio-Diagnosis), DMRD" },
      { title: "Interventional Radiologist", qual: "MBBS, MD (Radiology), Fellowship in Interventional Rad" },
      { title: "Musculoskeletal Radiologist", qual: "MBBS, MD (Radio-Diagnosis), FRCR" },
    ],
  },
  // 23. Pathology
  {
    department: "Pathology",
    specialties: [
      { title: "Clinical Pathologist", qual: "MBBS, MD (Pathology), DCP" },
      { title: "Hematopathologist", qual: "MBBS, MD (Pathology), FRCPath" },
      { title: "Histopathologist", qual: "MBBS, MD (Pathology)" },
    ],
  },
  // 24. Emergency Medicine
  {
    department: "Emergency Medicine",
    specialties: [
      { title: "Emergency Medicine Specialist", qual: "MBBS, MD (Emergency Medicine), FEM" },
      { title: "Trauma Care Physician", qual: "MBBS, MEM (Emergency Medicine), MRCEM" },
      { title: "Critical Care Physician", qual: "MBBS, MD, FNB (Critical Care)" },
    ],
  },
  // 25. Plastic Surgery
  {
    department: "Plastic Surgery",
    specialties: [
      { title: "Plastic Surgeon", qual: "MBBS, MS (Surgery), MCh (Plastic Surgery)" },
      { title: "Reconstructive Surgeon", qual: "MBBS, MS, MCh (Plastic & Reconstructive Surgery)" },
      { title: "Burn and Trauma Surgeon", qual: "MBBS, MS, MCh (Plastic Surgery)" },
    ],
  },
  // 26. Vascular Surgery
  {
    department: "Vascular Surgery",
    specialties: [
      { title: "Vascular Surgeon", qual: "MBBS, MS (Surgery), MCh (Vascular Surgery)" },
      { title: "Endovascular Specialist", qual: "MBBS, MS, MCh (Vascular Surgery), FACS" },
    ],
  },
  // 27. Cardiothoracic Surgery
  {
    department: "Cardiothoracic Surgery",
    specialties: [
      { title: "Cardiothoracic Surgeon", qual: "MBBS, MS (Surgery), MCh (CTVS), FRCS" },
      { title: "Heart Transplant Surgeon", qual: "MBBS, MS, MCh (CTVS), Fellowship in Heart Transplant" },
      { title: "Thoracic Surgeon", qual: "MBBS, MS (Surgery), MCh (Thoracic Surgery)" },
    ],
  },
  // 28. Pediatric Surgery
  {
    department: "Pediatric Surgery",
    specialties: [
      { title: "Pediatric Surgeon", qual: "MBBS, MS (Surgery), MCh (Pediatric Surgery)" },
      { title: "Neonatal Surgeon", qual: "MBBS, MS, MCh (Pediatric Surgery), FAAP" },
    ],
  },
  // 29. Colorectal Surgery
  {
    department: "Colorectal Surgery",
    specialties: [
      { title: "Colorectal Surgeon", qual: "MBBS, MS (Surgery), MCh (Surgical GI), FASCRS" },
      { title: "Proctologist", qual: "MBBS, MS (General Surgery), Fellowship in Proctology" },
    ],
  },
  // 30. Rheumatology
  {
    department: "Rheumatology",
    specialties: [
      { title: "Rheumatologist", qual: "MBBS, MD (Medicine), DM (Clinical Immunology & Rheumatology)" },
      { title: "Clinical Immunologist", qual: "MBBS, MD, DM (Immunology), FACR" },
    ],
  },
];

const DOCTOR_FIRST_NAMES = [
  "Alexander", "Beatrice", "Carlos", "Daphne", "Ethan", "Fatima", "Gabriel", "Helena",
  "Isaac", "Jasmine", "Kiran", "Lucas", "Maya", "Nathan", "Olivia", "Priya", "Quentin",
  "Rachel", "Sanjay", "Teresa", "Umar", "Valerie", "Winston", "Xenia", "Yusuf", "Zara",
  "Arthur", "Clara", "David", "Evelyn", "Felix", "Grace", "Henry", "Isla", "Julian",
  "Keira", "Leo", "Mia", "Noah", "Penelope", "Ronan", "Stella", "Tobias", "Uma", "Victor",
  "Wendy", "Xavier", "Yasmin", "Zack", "Aarav", "Ananya", "Brian", "Chloe", "Dev",
  "Elena", "Farhan", "Gauri", "Harish", "Ishaan", "Jyoti", "Karan", "Leila", "Manish",
  "Neha", "Omkar", "Pooja", "Rahul", "Simran", "Tarun", "Upasana", "Vivek", "Zoya",
  "Adrian", "Brianna", "Caleb", "Diana", "Eli", "Freya", "George", "Hazel", "Ian",
  "Joy", "Kevin", "Lydia", "Miles", "Nadia", "Oscar", "Piper", "Quincy", "Rowan",
  "Selena", "Tristan", "Vera", "Wyatt", "Yara", "Zane", "Althea", "Benedict", "Cynthia"
];

const DOCTOR_LAST_NAMES = [
  "Sterling", "Vance", "Mercer", "Sinclair", "Hawthorne", "Thorne", "Montague", "Fairchild",
  "Kensington", "Blackwood", "Ashford", "Winslow", "Prescott", "Bradford", "Carrington", "Holloway",
  "Pemberton", "Langston", "Beaumont", "Kingsley", "Waverly", "Stratford", "Abernathy", "Lockwood",
  "Livingston", "Huntington", "Stafford", "Ellington", "Montgomery", "Chamberlain", "Barrington", "Thornton",
  "Mehta", "Kapoor", "Sharma", "Verma", "Patel", "Reddy", "Gupta", "Nair", "Iyer", "Choudhury",
  "Deshmukh", "Bhattacharya", "Menon", "Joshi", "Kulkarni", "Banerjee", "Sengupta", "Chatterjee",
  "Morales", "Castillo", "Navarro", "Delgado", "Reyes", "Ortega", "Vargas", "Guerrero", "Rios",
  "Kim", "Park", "Chen", "Zhang", "Tanaka", "Yamamoto", "Sato", "Watanabe", "Nakamura", "Kobayashi"
];

const CITIES = [
  { city: "Metropolis", state: "NY", postalCode: "10001", country: "United States" },
  { city: "Starling", state: "CA", postalCode: "90001", country: "United States" },
  { city: "Central City", state: "IL", postalCode: "60601", country: "United States" },
  { city: "Gotham", state: "NJ", postalCode: "07001", country: "United States" },
  { city: "Coast City", state: "FL", postalCode: "33101", country: "United States" },
  { city: "Keystone", state: "PA", postalCode: "19101", country: "United States" },
  { city: "Silver City", state: "TX", postalCode: "77001", country: "United States" },
  { city: "Cascade", state: "WA", postalCode: "98101", country: "United States" },
];

// Patient synthetic generation templates
const PATIENT_CONDITIONS = [
  { condition: "Essential Hypertension", notes: "Managed on ACE inhibitors, blood pressure monitored monthly." },
  { condition: "Type 2 Diabetes Mellitus", notes: "Diet controlled with Metformin 500mg BD. HbA1c 6.8%." },
  { condition: "Bronchial Asthma", notes: "Occasional mild exacerbations during winter. Uses Albuterol inhaler PRN." },
  { condition: "Chronic Migraine", notes: "Occurs 2-3 times per month, responsive to Triptans." },
  { condition: "Osteoarthritis Knee", notes: "Bilateral mild-to-moderate knee pain, undergoes physiotherapy." },
  { condition: "Gastroesophageal Reflux Disease (GERD)", notes: "Acid reflux symptoms relieved with PPI therapy." },
  { condition: "Hypothyroidism", notes: "Maintained euthyroid state on Levothyroxine 50mcg daily." },
  { condition: "Hyperlipidemia", notes: "Total cholesterol elevated, on Atorvastatin 20mg." },
  { condition: "Chronic Kidney Disease (Stage 2)", notes: "Mild renal impairment, monitored every 6 months." },
  { condition: "Generalized Anxiety Disorder", notes: "Mild episodic anxiety, managed with CBT counseling." },
  { condition: "Allergic Rhinitis", notes: "Seasonal pollen allergies, uses antihistamines." },
  { condition: "Eczema (Atopic Dermatitis)", notes: "Dry skin flare-ups managed with topical moisturizers." },
  { condition: "Benign Prostatic Hyperplasia", notes: "Mild urinary hesitancy, on Tamsulosin." },
  { condition: "None (Healthy Checkup)", notes: "Routine preventive health examination, no chronic symptoms." },
];

const ALLERGIES_LIST = [
  { substance: "Penicillin", reaction: "Urticaria and skin rash", severity: "MODERATE" },
  { substance: "Sulfa Antibiotics", reaction: "Maculopapular rash", severity: "MODERATE" },
  { substance: "Peanuts", reaction: "Anaphylaxis and bronchospasm", severity: "SEVERE" },
  { substance: "Latex", reaction: "Contact dermatitis", severity: "MILD" },
  { substance: "NSAIDs (Ibuprofen)", reaction: "Facial angioedema", severity: "SEVERE" },
  { substance: "Tree Pollen", reaction: "Sneezing and conjunctivitis", severity: "MILD" },
  { substance: "Iodinated Contrast Dye", reaction: "Skin flushing and nausea", severity: "MODERATE" },
  { substance: "Shellfish", reaction: "Severe hives and throat tightness", severity: "SEVERE" },
  { substance: "Aspirin", reaction: "Wheezing and shortness of breath", severity: "MODERATE" },
];

const MEDICATIONS_LIST = [
  { medicationName: "Metformin", dosage: "500 mg", frequency: "Twice daily after meals", notes: "For glycemic control" },
  { medicationName: "Lisinopril", dosage: "10 mg", frequency: "Once daily in the morning", notes: "For hypertension" },
  { medicationName: "Atorvastatin", dosage: "20 mg", frequency: "Once daily at bedtime", notes: "For lipid management" },
  { medicationName: "Levothyroxine", dosage: "50 mcg", frequency: "Once daily on empty stomach", notes: "For thyroid replacement" },
  { medicationName: "Albuterol Inhaler", dosage: "90 mcg/puff", frequency: "1-2 puffs PRN every 4-6 hrs", notes: "For acute wheezing" },
  { medicationName: "Omeprazole", dosage: "20 mg", frequency: "Once daily 30 min before breakfast", notes: "For gastric protection" },
  { medicationName: "Amlodipine", dosage: "5 mg", frequency: "Once daily", notes: "For blood pressure control" },
  { medicationName: "Sertraline", dosage: "50 mg", frequency: "Once daily in morning", notes: "For mood stabilization" },
  { medicationName: "Cetirizine", dosage: "10 mg", frequency: "Once daily as needed", notes: "For allergic rhinitis" },
  { medicationName: "Losartan", dosage: "50 mg", frequency: "Once daily", notes: "For hypertension" },
];

const INSURANCE_PROVIDERS = [
  "BlueCross BlueShield", "Aetna Health Care", "UnitedHealthcare Global", "Cigna Premier Health",
  "Kaiser Permanente", "Medicare Advantage", "Humana Comprehensive", "Guardian Health Care"
];

const PATIENT_FIRST_NAMES = [
  "James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael", "Linda", "William", "Elizabeth",
  "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen",
  "Christopher", "Nancy", "Daniel", "Lisa", "Matthew", "Betty", "Anthony", "Margaret", "Mark", "Sandra",
  "Donald", "Ashley", "Steven", "Kimberly", "Paul", "Emily", "Andrew", "Donna", "Joshua", "Michelle",
  "Kenneth", "Dorothy", "Kevin", "Carol", "Brian", "Amanda", "George", "Melissa", "Edward", "Deborah",
  "Ronald", "Stephanie", "Timothy", "Rebecca", "Jason", "Sharon", "Jeffrey", "Laura", "Ryan", "Cynthia",
  "Jacob", "Kathleen", "Gary", "Amy", "Nicholas", "Shirley", "Eric", "Angela", "Jonathan", "Helen",
  "Stephen", "Anna", "Larry", "Brenda", "Justin", "Pamela", "Scott", "Nicole", "Brandon", "Emma",
  "Benjamin", "Samantha", "Samuel", "Katherine", "Gregory", "Christine", "Frank", "Debra", "Alexander", "Rachel",
  "Raymond", "Catherine", "Patrick", "Carolyn", "Jack", "Janet", "Dennis", "Ruth", "Jerry", "Maria"
];

const PATIENT_LAST_NAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
  "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
  "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson",
  "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
  "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts",
  "Gomez", "Phillips", "Evans", "Turner", "Diaz", "Parker", "Cruz", "Edwards", "Collins", "Reyes",
  "Stewart", "Morris", "Morales", "Murphy", "Cook", "Rogers", "Gutierrez", "Ortiz", "Morgan", "Cooper",
  "Peterson", "Bailey", "Reed", "Kelly", "Howard", "Ramos", "Kim", "Cox", "Ward", "Richardson",
  "Watson", "Brooks", "Chavez", "Wood", "James", "Bennett", "Gray", "Mendoza", "Ruiz", "Hughes",
  "Price", "Alvarez", "Castillo", "Sanders", "Patel", "Myers", "Long", "Ross", "Foster", "Jimenez"
];

async function seedDatabase(options = {}) {
  const { reset = false } = options;
  console.log("==================================================");
  console.log("   HOSPITAL MANAGEMENT SYSTEM (HMS) SEED RUNNER   ");
  console.log("==================================================");
  console.log(`Reset mode: ${reset ? "ENABLED (Existing collections will be reset)" : "SAFE / IDEMPOTENT (Existing records preserved)"}`);

  const authConn = await mongoose.createConnection(AUTH_MONGO_URI).asPromise();
  const doctorConn = await mongoose.createConnection(DOCTOR_MONGO_URI).asPromise();
  const patientConn = await mongoose.createConnection(PATIENT_MONGO_URI).asPromise();

  console.log(" Connected to MongoDB databases:");
  console.log(`   - Auth DB:    ${AUTH_MONGO_URI}`);
  console.log(`   - Doctor DB:  ${DOCTOR_MONGO_URI}`);
  console.log(`   - Patient DB: ${PATIENT_MONGO_URI}`);

  const UserModel = authConn.model("User", userSchema);
  const DoctorModel = doctorConn.model("Doctor", doctorSchema);
  const PatientModel = patientConn.model("Patient", patientSchema);

  if (reset) {
    console.log("\n🧹 Resetting existing data in collections...");
    await UserModel.deleteMany({});
    await DoctorModel.deleteMany({});
    await PatientModel.deleteMany({});
    console.log(" Collections cleared.");
  }

  const commonHashedPassword = await bcrypt.hash("HmsPassword123!", BCRYPT_SALT_ROUNDS);
  const adminHashedPassword = await bcrypt.hash("Admin@123456", BCRYPT_SALT_ROUNDS);

  // 1. Seed Admin User
  console.log("\n👤 [1/4] Seeding Admin Account...");
  const adminEmail = "admin@hms.local";
  let adminUser = await UserModel.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await UserModel.create({
      firstName: "Super",
      lastName: "Administrator",
      email: adminEmail,
      password: adminHashedPassword,
      role: "ADMIN",
      isVerified: true,
      isActive: true,
    });
    console.log(`   Created Admin: ${adminEmail} (Password: Admin@123456)`);
  } else {
    console.log(`   Admin already exists: ${adminEmail}`);
  }

  // 2. Seed 5 Receptionists
  console.log("\n📋 [2/4] Seeding 5 Receptionist Accounts...");
  const receptionists = [
    { firstName: "Clara", lastName: "Oswald", email: "receptionist1@hms.local" },
    { firstName: "Donna", lastName: "Noble", email: "receptionist2@hms.local" },
    { firstName: "Rose", lastName: "Tyler", email: "receptionist3@hms.local" },
    { firstName: "Martha", lastName: "Jones", email: "receptionist4@hms.local" },
    { firstName: "Amy", lastName: "Pond", email: "receptionist5@hms.local" },
  ];

  let receptionistsCreated = 0;
  for (const r of receptionists) {
    const existingRec = await UserModel.findOne({ email: r.email });
    if (!existingRec) {
      await UserModel.create({
        firstName: r.firstName,
        lastName: r.lastName,
        email: r.email,
        password: commonHashedPassword,
        role: "RECEPTIONIST",
        isVerified: true,
        isActive: true,
      });
      receptionistsCreated++;
    }
  }
  console.log(`   Seeded ${receptionistsCreated} new receptionists (5 total in directory).`);

  // 3. Seed Doctors (~100 doctors across 30 specialties)
  console.log("\n🩺 [3/4] Seeding Doctors across 30 Medical & Surgical Specialties...");
  let doctorCount = 0;
  let doctorNameIdx = 0;
  let availableCount = 0;
  let unavailableCount = 0;

  for (let sIdx = 0; sIdx < SPECIALTY_DEFINITIONS.length; sIdx++) {
    const specGroup = SPECIALTY_DEFINITIONS[sIdx];
    const { department, specialties } = specGroup;

    for (let subIdx = 0; subIdx < specialties.length; subIdx++) {
      const spec = specialties[subIdx];
      const firstName = DOCTOR_FIRST_NAMES[doctorNameIdx % DOCTOR_FIRST_NAMES.length];
      const lastName = DOCTOR_LAST_NAMES[doctorNameIdx % DOCTOR_LAST_NAMES.length];
      doctorNameIdx++;

      const docEmail = `dr.${firstName.toLowerCase()}.${lastName.toLowerCase()}${doctorNameIdx}@hms.local`;
      const licenseNumber = `LIC-MED-${1000 + doctorNameIdx}`;
      const phone = `+1-555-${String(1000 + doctorNameIdx).slice(1)}`;
      const experience = 4 + ((doctorNameIdx * 7) % 30); // 4 to 33 years

      // Availability: ~75% available, ~25% unavailable (to properly test AI filtering)
      const isAvailable = doctorNameIdx % 4 !== 0;
      if (isAvailable) availableCount++;
      else unavailableCount++;

      const cityObj = CITIES[doctorNameIdx % CITIES.length];
      const address = {
        line1: `${100 + doctorNameIdx} Medical Center Blvd, Suite ${200 + (doctorNameIdx % 30)}`,
        line2: `${department} Wing`,
        city: cityObj.city,
        state: cityObj.state,
        postalCode: cityObj.postalCode,
        country: cityObj.country,
      };

      // Check if User already exists
      let docUser = await UserModel.findOne({ email: docEmail });
      if (!docUser) {
        docUser = await UserModel.create({
          firstName,
          lastName,
          email: docEmail,
          password: commonHashedPassword,
          role: "DOCTOR",
          isVerified: true,
          isActive: true,
        });
      }

      // Upsert Doctor profile
      const existingDoctor = await DoctorModel.findOne({
        $or: [{ userId: docUser._id }, { licenseNumber }],
      });

      if (!existingDoctor) {
        await DoctorModel.create({
          userId: docUser._id,
          firstName,
          lastName,
          specialization: spec.title,
          qualification: spec.qual,
          appointmentCharges: Math.min(20, 10 + (doctorNameIdx % 11)),
          licenseNumber,
          phone,
          email: docEmail,
          experience,
          department,
          available: isAvailable,
          address,
        });
        doctorCount++;
      }
    }
  }
  console.log(`   Seeded ${doctorCount} new doctors across 30 departments.`);
  console.log(`   Availability breakdown: ${availableCount} Available, ${unavailableCount} Currently On Leave / Unavailable.`);

  // 4. Seed 100 Patients
  console.log("\n🧑‍🤝‍🧑 [4/4] Seeding 100 Synthetic Patients with Medical Histories & Insurance...");
  let patientsCreated = 0;

  for (let i = 1; i <= 100; i++) {
    const firstName = PATIENT_FIRST_NAMES[(i - 1) % PATIENT_FIRST_NAMES.length];
    const lastName = PATIENT_LAST_NAMES[(i - 1) % PATIENT_LAST_NAMES.length];
    const patientEmail = `patient${String(i).padStart(3, "0")}@hms.local`;
    const phone = `+1-555-${String(3000 + i).slice(1)}`;

    // Age between 4 and 85 years
    const ageYears = 4 + (i * 3) % 80;
    const birthDate = new Date();
    birthDate.setFullYear(birthDate.getFullYear() - ageYears);
    birthDate.setMonth((i * 5) % 12);
    birthDate.setDate(1 + (i % 28));

    const genders = ["MALE", "FEMALE", "FEMALE", "MALE", "OTHER"];
    const gender = genders[i % genders.length];

    const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    const bloodGroup = bloodGroups[i % bloodGroups.length];

    const cityObj = CITIES[i % CITIES.length];
    const address = {
      line1: `${200 + i} Oakwood Terrace, Apt ${10 + (i % 50)}`,
      line2: `Floor ${(i % 6) + 1}`,
      city: cityObj.city,
      state: cityObj.state,
      postalCode: cityObj.postalCode,
      country: cityObj.country,
    };

    const emergencyContact = {
      name: `${PATIENT_FIRST_NAMES[(i + 5) % PATIENT_FIRST_NAMES.length]} ${lastName}`,
      relationship: i % 3 === 0 ? "Spouse" : i % 3 === 1 ? "Parent" : "Sibling",
      phone: `+1-555-${String(8000 + i).slice(1)}`,
    };

    // Assign realistic condition based on index
    const conditionTemplate = PATIENT_CONDITIONS[i % PATIENT_CONDITIONS.length];
    const diagDate = new Date();
    diagDate.setFullYear(diagDate.getFullYear() - (1 + (i % 8)));
    const medicalHistory = [
      {
        condition: conditionTemplate.condition,
        diagnosisDate: diagDate,
        notes: conditionTemplate.notes,
      },
    ];

    // Assign allergy if applicable
    const allergies = [];
    if (i % 3 !== 0) {
      const allergyTemplate = ALLERGIES_LIST[i % ALLERGIES_LIST.length];
      allergies.push({
        substance: allergyTemplate.substance,
        reaction: allergyTemplate.reaction,
        severity: allergyTemplate.severity,
      });
    }

    // Assign medications if applicable
    const currentMedications = [];
    if (conditionTemplate.condition !== "None (Healthy Checkup)") {
      const medTemplate = MEDICATIONS_LIST[i % MEDICATIONS_LIST.length];
      const medStartDate = new Date();
      medStartDate.setMonth(medStartDate.getMonth() - (3 + (i % 12)));
      currentMedications.push({
        medicationName: medTemplate.medicationName,
        dosage: medTemplate.dosage,
        frequency: medTemplate.frequency,
        prescribedBy: `Dr. Specialist`,
        startDate: medStartDate,
        notes: medTemplate.notes,
      });
    }

    const insuranceProvider = INSURANCE_PROVIDERS[i % INSURANCE_PROVIDERS.length];
    const insurance = {
      providerName: insuranceProvider,
      policyNumber: `POL-${2024000 + i}`,
      memberId: `MBR-${900000 + i}`,
      groupNumber: `GRP-770${i % 10}`,
      planType: i % 2 === 0 ? "Comprehensive PPO" : "Standard HMO",
      coverageStartDate: new Date("2024-01-01"),
      coverageEndDate: new Date("2026-12-31"),
      status: "ACTIVE",
    };

    // Create User record in Auth DB
    let patientUser = await UserModel.findOne({ email: patientEmail });
    if (!patientUser) {
      patientUser = await UserModel.create({
        firstName,
        lastName,
        email: patientEmail,
        password: commonHashedPassword,
        role: "PATIENT",
        isVerified: true,
        isActive: true,
      });
    }

    // Upsert Patient record in Patient DB
    const existingPatient = await PatientModel.findOne({ userId: patientUser._id });
    if (!existingPatient) {
      await PatientModel.create({
        userId: patientUser._id,
        firstName,
        lastName,
        dateOfBirth: birthDate,
        gender,
        bloodGroup,
        phone,
        address,
        emergencyContact,
        medicalHistory,
        allergies,
        currentMedications,
        insurance,
        profileStatus: "ACTIVE",
        isActive: true,
        notes: "Registered synthetic profile for HMS integration testing.",
        lastReviewedAt: new Date(),
      });
      patientsCreated++;
    }
  }

  console.log(`   Seeded ${patientsCreated} new patients (100 total in directory).`);

  // Close connections
  await authConn.close();
  await doctorConn.close();
  await patientConn.close();

  console.log("\n==================================================");
  console.log("   SEEDING COMPLETED SUCCESSFULLY!");
  console.log("==================================================");
  console.log(" Summary of credentials seeded:");
  console.log(" - Admin:         admin@hms.local / Admin@123456");
  console.log(" - Receptionists: receptionist1@hms.local .. receptionist5@hms.local / HmsPassword123!");
  console.log(" - Doctors:       dr.firstname.lastnameN@hms.local / HmsPassword123!");
  console.log(" - Patients:      patient001@hms.local .. patient100@hms.local / HmsPassword123!");
  console.log("==================================================\n");
}

const isReset = process.argv.includes("--reset");
seedDatabase({ reset: isReset })
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ Seeding Failed:", err);
    process.exit(1);
  });
