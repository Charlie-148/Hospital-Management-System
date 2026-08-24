import Joi from "joi";

const objectId = Joi.string().hex().length(24);
const paymentStatuses = ["PENDING", "PAID", "PARTIAL", "CANCELLED", "REFUNDED"];
const paymentMethods = ["CASH", "CARD", "UPI", "ONLINE"];

const itemSchema = Joi.object({
  description: Joi.string().trim().min(1).max(200).required(),
  quantity: Joi.number().integer().min(1).required(),
  price: Joi.number().min(0).optional(),
  unitPrice: Joi.number().min(0).optional(),
  total: Joi.number().min(0).optional(),
}).or("price", "unitPrice");

export const createBillSchema = Joi.object({
  patientId: objectId.required(),
  doctorId: objectId.required(),
  appointmentId: objectId.required(),
  items: Joi.array().items(itemSchema).min(1).required(),
  subtotal: Joi.number().min(0).optional(),
  discount: Joi.number().min(0).default(0),
  tax: Joi.number().min(0).default(0),
  totalAmount: Joi.number().min(0).optional(),
  paymentStatus: Joi.string().valid(...paymentStatuses),
  paymentMethod: Joi.string().valid(...paymentMethods),
  notes: Joi.string().trim().max(2000).allow("", null),
});

export const updateBillSchema = Joi.object({
  patientId: objectId,
  doctorId: objectId,
  appointmentId: objectId,
  items: Joi.array().items(itemSchema).min(1),
  subtotal: Joi.number().min(0),
  discount: Joi.number().min(0),
  tax: Joi.number().min(0),
  totalAmount: Joi.number().min(0),
  paymentMethod: Joi.string().valid(...paymentMethods),
  notes: Joi.string().trim().max(2000).allow("", null),
}).min(1);

export const statusSchema = Joi.object({ paymentStatus: Joi.string().valid(...paymentStatuses).required() });
export const idSchema = Joi.object({ id: objectId.required() });
export const patientIdSchema = Joi.object({ patientId: objectId.required() });
export const appointmentIdSchema = Joi.object({ appointmentId: objectId.required() });

export const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  patientId: objectId,
  doctorId: objectId,
  paymentStatus: Joi.string().valid(...paymentStatuses),
});