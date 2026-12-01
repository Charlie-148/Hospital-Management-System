import Joi from "joi";

const objectIdSchema = Joi.string().hex().length(24);

const bloodGroupSchema = Joi.string().valid(
  "Don't Know",
  "Unknown",
  "UNKNOWN",
  "DONT_KNOW",
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-"
);

const genderSchema = Joi.string().valid(
  "MALE",
  "FEMALE",
  "OTHER",
  "PREFER_NOT_TO_SAY"
);

const addressCreateSchema = Joi.object({
  line1: Joi.string().trim().min(2).max(120).required(),
  line2: Joi.string().trim().max(120).allow("", null),
  city: Joi.string().trim().min(2).max(80).required(),
  state: Joi.string().trim().min(2).max(80).required(),
  postalCode: Joi.string().trim().min(2).max(20).required(),
  country: Joi.string().trim().min(2).max(80).required(),
});

const addressUpdateSchema = Joi.object({
  line1: Joi.string().trim().min(2).max(120),
  line2: Joi.string().trim().max(120).allow("", null),
  city: Joi.string().trim().min(2).max(80),
  state: Joi.string().trim().min(2).max(80),
  postalCode: Joi.string().trim().min(2).max(20),
  country: Joi.string().trim().min(2).max(80),
}).min(1);

const emergencyContactCreateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  relationship: Joi.string().trim().min(2).max(80).required(),
  phone: Joi.string()
    .trim()
    .pattern(/^[0-9+\-()\s]{7,20}$/)
    .required(),
});

const emergencyContactUpdateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  relationship: Joi.string().trim().min(2).max(80),
  phone: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/),
}).min(1);

const medicalHistorySchema = Joi.array().items(
  Joi.object({
    condition: Joi.string().trim().min(2).max(120).required(),
    diagnosisDate: Joi.date().max("now"),
    notes: Joi.string().trim().max(1000).allow("", null),
  })
);

const allergySchema = Joi.array().items(
  Joi.object({
    substance: Joi.string().trim().min(2).max(120).required(),
    reaction: Joi.string().trim().max(500).allow("", null),
    severity: Joi.string().valid("MILD", "MODERATE", "SEVERE"),
  })
);

const currentMedicationSchema = Joi.array().items(
  Joi.object({
    medicationName: Joi.string().trim().min(2).max(120).required(),
    dosage: Joi.string().trim().min(1).max(80).required(),
    frequency: Joi.string().trim().min(1).max(80).required(),
    prescribedBy: Joi.string().trim().max(120).allow("", null),
    startDate: Joi.date().max("now"),
    endDate: Joi.date().min(Joi.ref("startDate")).allow(null),
    notes: Joi.string().trim().max(1000).allow("", null),
  })
);

const insuranceSchema = Joi.object({
  providerName: Joi.string().trim().min(2).max(120),
  policyNumber: Joi.string().trim().min(2).max(120),
  memberId: Joi.string().trim().min(2).max(120),
  groupNumber: Joi.string().trim().min(2).max(120),
  planType: Joi.string().trim().min(2).max(120),
  coverageStartDate: Joi.date().max("now"),
  coverageEndDate: Joi.date().min(Joi.ref("coverageStartDate")),
  status: Joi.string().valid("ACTIVE", "INACTIVE", "EXPIRED"),
}).min(1);

export const createPatientSchema = Joi.object({
  userId: objectIdSchema.required(),
  firstName: Joi.string().trim().min(2).max(50).required(),
  lastName: Joi.string().trim().min(2).max(50).required(),
  dateOfBirth: Joi.date().max("now").required(),
  gender: genderSchema.required(),
  bloodGroup: bloodGroupSchema,
  phone: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/).required(),
  address: addressCreateSchema.required(),
  emergencyContact: emergencyContactCreateSchema.required(),
  medicalHistory: medicalHistorySchema,
  allergies: allergySchema,
  currentMedications: currentMedicationSchema,
  insurance: insuranceSchema,
  profileStatus: Joi.string().valid("PENDING", "ACTIVE", "ON_HOLD", "ARCHIVED"),
  isActive: Joi.boolean(),
  notes: Joi.string().trim().max(1000),
  lastReviewedAt: Joi.date().max("now"),
});

export const updatePatientSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50),
  lastName: Joi.string().trim().min(2).max(50),
  dateOfBirth: Joi.date().max("now"),
  gender: genderSchema,
  bloodGroup: bloodGroupSchema,
  phone: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/),
  address: addressUpdateSchema,
  emergencyContact: emergencyContactUpdateSchema,
  medicalHistory: medicalHistorySchema,
  allergies: allergySchema,
  currentMedications: currentMedicationSchema,
  insurance: insuranceSchema,
  profileStatus: Joi.string().valid("PENDING", "ACTIVE", "ON_HOLD", "ARCHIVED"),
  isActive: Joi.boolean(),
  notes: Joi.string().trim().max(1000),
  lastReviewedAt: Joi.date().max("now"),
}).min(1);

export const patientIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const patientUserIdSchema = Joi.object({
  userId: objectIdSchema.required(),
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});