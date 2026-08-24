import {
  createAppointmentService,
  getAppointmentsService,
  getAppointmentByIdService,
  updateAppointmentService,
  deleteAppointmentService,
  getDoctorAvailabilityService,
} from "../services/appointment.service.js";

export const createAppointmentController = async (req, res, next) => {
  try {
    const appointment = await createAppointmentService(req.body, req.user);
    return res.status(201).json({
      success: true,
      data: appointment,
      message: "Appointment created successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const getAppointmentsController = async (req, res, next) => {
  try {
    const result = await getAppointmentsService(req.query, req.user);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAppointmentByIdController = async (req, res, next) => {
  try {
    const appointment = await getAppointmentByIdService(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

export const updateAppointmentController = async (req, res, next) => {
  try {
    const appointment = await updateAppointmentService(req.params.id, req.body, req.user);
    return res.status(200).json({
      success: true,
      data: appointment,
      message: "Appointment updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const getDoctorAvailabilityController = async (req, res, next) => {
  try {
    const doctorId = req.params.doctorId || req.params.id;
    const queryDate = req.query.date;
    const availability = await getDoctorAvailabilityService(doctorId, queryDate, req.user);
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Doctor availability retrieved successfully",
      data: availability,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAppointmentController = async (req, res, next) => {
  try {
    const appointment = await deleteAppointmentService(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      data: appointment,
      message: "Appointment deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
