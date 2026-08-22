import Joi from "joi";

const objectId = Joi.string().hex().length(24);

const medicine = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  dosage: Joi.string().trim().min(1).max(80).required(),
  frequency: Joi.string().trim().min(1).max(80).required(),
  duration: Joi.string().trim().min(1).max(80).required(),
});

export const createPrescriptionSchema = Joi.object({
  patientId: objectId.required(),
  doctorId: objectId.required(),
  appointmentId: objectId.required(),
  medicines: Joi.array().items(medicine).min(1).required(),
  instructions: Joi.string().trim().max(1000).allow("", null),
  status: Joi.string().valid("PRESCRIBED", "COMPLETED", "CANCELLED"),
  prescribedAt: Joi.date(),
});

export const updatePrescriptionSchema = Joi.object({
  patientId: objectId,
  doctorId: objectId,
  appointmentId: objectId,
  medicines: Joi.array().items(medicine).min(1),
  instructions: Joi.string().trim().max(1000).allow("", null),
  status: Joi.string().valid("PRESCRIBED", "COMPLETED", "CANCELLED"),
  prescribedAt: Joi.date(),
}).min(1);

export const idSchema = Joi.object({ id: objectId.required() });
export const patientIdSchema = Joi.object({ patientId: objectId.required() });
export const doctorIdSchema = Joi.object({ doctorId: objectId.required() });

export const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  patientId: objectId,
  doctorId: objectId,
  appointmentId: objectId,
  status: Joi.string().valid("PRESCRIBED", "COMPLETED", "CANCELLED"),
});