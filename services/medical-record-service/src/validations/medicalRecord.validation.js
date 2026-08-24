import Joi from "joi";

const objectId = Joi.string().hex().length(24);

const medicationSchema = Joi.object({
  name: Joi.string().trim().min(1).max(200).required(),
  dosage: Joi.string().trim().max(100).allow("", null),
  frequency: Joi.string().trim().max(100).allow("", null),
});

export const createMedicalRecordSchema = Joi.object({
  patientId: objectId.required(),
  doctorId: objectId.required(),
  appointmentId: objectId.required(),
  diagnosis: Joi.string().trim().min(1).max(500).required(),
  symptoms: Joi.alternatives().try(
    Joi.string().trim().max(2000).allow("", null),
    Joi.array().items(Joi.string().trim().max(500))
  ),
  treatment: Joi.string().trim().max(2000).allow("", null),
  medications: Joi.array().items(medicationSchema).default([]),
  notes: Joi.string().trim().max(2000).allow("", null),
  status: Joi.string().valid("ACTIVE", "RESOLVED", "ARCHIVED").default("ACTIVE"),
});

export const updateMedicalRecordSchema = Joi.object({
  patientId: objectId,
  doctorId: objectId,
  appointmentId: objectId,
  diagnosis: Joi.string().trim().min(1).max(500),
  symptoms: Joi.alternatives().try(
    Joi.string().trim().max(2000).allow("", null),
    Joi.array().items(Joi.string().trim().max(500))
  ),
  treatment: Joi.string().trim().max(2000).allow("", null),
  medications: Joi.array().items(medicationSchema),
  notes: Joi.string().trim().max(2000).allow("", null),
  status: Joi.string().valid("ACTIVE", "RESOLVED", "ARCHIVED"),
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
  status: Joi.string().valid("ACTIVE", "RESOLVED", "ARCHIVED"),
});