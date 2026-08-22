import mongoose from "mongoose";
import {
  createBill as createBillService,
  getBills as getBillsService,
  getBillById,
  getBillsByField,
  updateBill as updateBillService,
  updateBillStatus as updateBillStatusService,
  deleteBill as deleteBillService,
} from "../services/bill.service.js";

const send = (res, statusCode, message, data) => res.status(statusCode).json({ success: statusCode < 400, statusCode, message, data });
const currentUserId = (req) => req.user.id || req.user._id || req.user.sub;

export const createBill = async (req, res, next) => {
  try {
    const bill = await createBillService({ ...req.body, createdBy: currentUserId(req) });
    return send(res, 201, "Bill created successfully", bill);
  } catch (error) { return next(error); }
};

export const getBills = async (req, res, next) => {
  try { return send(res, 200, "Bills retrieved successfully", await getBillsService(req.validatedQuery)); }
  catch (error) { return next(error); }
};

export const getBill = async (req, res, next) => {
  try {
    const bill = await getBillById(req.params.id);
    return bill ? send(res, 200, "Bill retrieved successfully", bill) : send(res, 404, "Bill not found", null);
  } catch (error) { return next(error); }
};

const getByField = (field, label) => async (req, res, next) => {
  try { return send(res, 200, `Bills for ${label} retrieved successfully`, await getBillsByField(field, req.params[field])); }
  catch (error) { return next(error); }
};

export const getPatientBills = getByField("patientId", "patient");
export const getAppointmentBills = getByField("appointmentId", "appointment");

export const updateBill = async (req, res, next) => {
  try {
    const bill = await updateBillService(req.params.id, req.body);
    return bill ? send(res, 200, "Bill updated successfully", bill) : send(res, 404, "Bill not found", null);
  } catch (error) { return next(error); }
};

export const updateBillStatus = async (req, res, next) => {
  try {
    const bill = await updateBillStatusService(req.params.id, req.body.paymentStatus);
    return bill ? send(res, 200, "Bill status updated successfully", bill) : send(res, 404, "Bill not found", null);
  } catch (error) { return next(error); }
};

export const deleteBill = async (req, res, next) => {
  try {
    const bill = await deleteBillService(req.params.id);
    return bill ? send(res, 200, "Bill deleted successfully", bill) : send(res, 404, "Bill not found", null);
  } catch (error) { return next(error); }
};

export const errorHandler = (error, req, res, next) => {
  if (error instanceof mongoose.Error.CastError) return send(res, 400, "Invalid bill ID", null);
  if (error instanceof mongoose.Error.ValidationError) return send(res, 400, Object.values(error.errors)[0].message, null);
  if (error.code === 11000) return send(res, 409, "Bill already exists", null);
  console.error(error);
  return send(res, 500, "Internal server error", null);
};