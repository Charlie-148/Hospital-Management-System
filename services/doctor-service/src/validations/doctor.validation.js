import Joi from "joi";

const objectIdSchema = Joi.string().hex().length(24);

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

export const createDoctorSchema = Joi.object({
  userId: objectIdSchema.required(),
  firstName: Joi.string().trim().min(2).max(50).required(),
  lastName: Joi.string().trim().min(2).max(50).required(),
  specialization: Joi.string().trim().min(2).max(80).required(),
  qualification: Joi.string().trim().min(2).max(120).required(),
  appointmentCharges: Joi.number().min(5).max(30).default(15).messages({
    "number.min": "Appointment charges must be at least 5 dollars ($5)",
    "number.max": "Appointment charges cannot be higher than 30 dollars ($30)",
  }),
  licenseNumber: Joi.string().trim().min(3).max(50).optional(),
  phone: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/).required(),
  email: Joi.string().trim().email().required(),
  experience: Joi.number().integer().min(0).max(80).required(),
  department: Joi.string().trim().min(2).max(80).required(),
  available: Joi.boolean(),
  address: addressCreateSchema.required(),
});

export const updateDoctorSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50),
  lastName: Joi.string().trim().min(2).max(50),
  specialization: Joi.string().trim().min(2).max(80),
  qualification: Joi.string().trim().min(2).max(120),
  appointmentCharges: Joi.number().min(5).max(30).messages({
    "number.min": "Appointment charges must be at least 5 dollars ($5)",
    "number.max": "Appointment charges cannot be higher than 30 dollars ($30)",
  }),
  licenseNumber: Joi.string().trim().min(3).max(50),
  phone: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/),
  email: Joi.string().trim().email(),
  experience: Joi.number().integer().min(0).max(80),
  department: Joi.string().trim().min(2).max(80),
  available: Joi.boolean(),
  address: addressUpdateSchema,
}).min(1);

export const doctorIdSchema = Joi.object({
  id: objectIdSchema.required(),
});

export const doctorUserIdSchema = Joi.object({
  userId: objectIdSchema.required(),
});

export const doctorQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(10),
  specialization: Joi.string().trim().min(2).max(80),
  department: Joi.string().trim().min(2).max(80),
  search: Joi.string().trim().max(100),
  available: Joi.boolean(),
});