import Joi from "joi";

const objectId = Joi.string().hex().length(24);

export const createMedicalRecordSchema = Joi.object({
  patientId: objectId.required(),
  doctorId: objectId.required(),
  appointmentId: objectId.required(),
  diagnosis: Joi.string().trim().min(1).max(500).required(),
  symptoms: Joi.string().trim().max(2000).allow("", null),
  treatment: Joi.string().trim().max(2000).allow("", null),
  notes: Joi.string().trim().max(2000).allow("", null),
});

export const updateMedicalRecordSchema = Joi.object({
  patientId: objectId,
  doctorId: objectId,
  appointmentId: objectId,
  diagnosis: Joi.string().trim().min(1).max(500),
  symptoms: Joi.string().trim().max(2000).allow("", null),
  treatment: Joi.string().trim().max(2000).allow("", null),
  notes: Joi.string().trim().max(2000).allow("", null),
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
});