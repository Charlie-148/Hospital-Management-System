import Joi from "joi";

const objectId = Joi.string().hex().length(24);
const types = ["APPOINTMENT", "PRESCRIPTION", "MEDICAL_RECORD", "SYSTEM", "PAYMENT", "GENERAL"];

export const createNotificationSchema = Joi.object({
  userId: objectId.required(),
  type: Joi.string().valid(...types).required(),
  title: Joi.string().trim().min(1).max(200).required(),
  message: Joi.string().trim().min(1).max(2000).required(),
  data: Joi.object().unknown(true),
});

export const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  isRead: Joi.boolean(),
  type: Joi.string().valid(...types),
  userId: objectId,
});

export const idSchema = Joi.object({ id: objectId.required() });