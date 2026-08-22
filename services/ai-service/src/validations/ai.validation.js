import Joi from "joi";

const text = Joi.string().trim().min(1).max(5000).required();

export const summarizeRecordSchema = Joi.object({
  diagnosis: text,
  symptoms: text,
  treatment: Joi.string().trim().max(5000).allow("", null),
  notes: Joi.string().trim().max(5000).allow("", null),
});

export const analyzeSymptomsSchema = Joi.object({
  symptoms: text,
  age: Joi.number().integer().min(0).max(120).required(),
  gender: Joi.string().trim().min(1).max(50).required(),
});

export const prescriptionSummarySchema = Joi.object({
  medicines: Joi.array().items(
    Joi.object({
      name: Joi.string().trim().min(1).max(200).required(),
      dose: Joi.string().trim().min(1).max(100).required(),
      frequency: Joi.string().trim().min(1).max(100).required(),
    })
  ).min(1).required(),
});