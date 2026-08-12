import Joi from "joi";

export const createPatientSchema = Joi.object({
  userId: Joi.string()
    .hex()
    .length(24)
    .required(),

  firstName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .required(),

  lastName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .required(),

  dateOfBirth: Joi.date()
    .max("now")
    .required(),

  gender: Joi.string()
    .valid("MALE", "FEMALE", "OTHER")
    .required(),

  bloodGroup: Joi.string()
    .valid(
      "A+",
      "A-",
      "B+",
      "B-",
      "AB+",
      "AB-",
      "O+",
      "O-"
    ),

  phone: Joi.string()
    .trim()
    .pattern(/^[0-9]{10}$/),

  address: Joi.object({
    street: Joi.string().trim(),
    city: Joi.string().trim(),
    state: Joi.string().trim(),
    postalCode: Joi.string().trim(),
    country: Joi.string().trim(),
  }),

  emergencyContact: Joi.object({
    name: Joi.string().trim(),
    relationship: Joi.string().trim(),
    phone: Joi.string()
      .trim()
      .pattern(/^[0-9]{10}$/),
  }),

  medicalHistory: Joi.array().items(
    Joi.object({
      condition: Joi.string().trim(),
      diagnosisDate: Joi.date().max("now"),
      notes: Joi.string().trim(),
    })
  ),

  allergies: Joi.array().items(
    Joi.object({
      type: Joi.string().trim(),
      reaction: Joi.string().trim(),
    })
  ),
});

export const updatePatientSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50),

  lastName: Joi.string().trim().min(2).max(50),

  dateOfBirth: Joi.date().max("now"),

  gender: Joi.string().valid(
    "MALE",
    "FEMALE",
    "OTHER"
  ),

  bloodGroup: Joi.string().valid(
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-"
  ),

  phone: Joi.string()
    .trim()
    .pattern(/^[0-9]{10}$/),

  address: Joi.object({
    street: Joi.string().trim(),
    city: Joi.string().trim(),
    state: Joi.string().trim(),
    postalCode: Joi.string().trim(),
    country: Joi.string().trim(),
  }),

  emergencyContact: Joi.object({
    name: Joi.string().trim(),
    relationship: Joi.string().trim(),
    phone: Joi.string()
      .trim()
      .pattern(/^[0-9]{10}$/),
  }),

  medicalHistory: Joi.array().items(
    Joi.object({
      condition: Joi.string().trim(),
      diagnosisDate: Joi.date().max("now"),
      notes: Joi.string().trim(),
    })
  ),

  allergies: Joi.array().items(
    Joi.object({
      type: Joi.string().trim(),
      reaction: Joi.string().trim(),
    })
  ),
});