import express from "express";

import {
  createAppointmentController,
  getAppointmentsController,
  getAppointmentByIdController,
  updateAppointmentController,
  deleteAppointmentController,
  getDoctorAvailabilityController,
} from "../controllers/appointment.controller.js";

import authenticate from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createAppointmentSchema,
  appointmentIdSchema,
  updateAppointmentSchema,
  appointmentQuerySchema,
} from "../validations/appointment.validation.js";
import { ROLES } from "../constants/roles.js";

const router = express.Router();

/**
 * @swagger
 * /api/appointments:
 *   post:
 *     summary: Create an appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientId, doctorId, scheduledAt]
 *             properties:
 *               patientId:
 *                 type: string
 *               doctorId:
 *                 type: string
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *               reason:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Appointment created successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       409:
 *         description: Booking conflict
 */
router.post(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.PATIENT),
  validate(createAppointmentSchema),
  createAppointmentController
);

/**
 * @swagger
 * /api/appointments:
 *   get:
 *     summary: List appointments
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Appointments retrieved successfully
 *       401:
 *         description: Authentication required
 */
router.get(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.DOCTOR, ROLES.PATIENT, ROLES.RECEPTIONIST),
  validate(appointmentQuerySchema, "query"),
  getAppointmentsController
);

/**
 * @swagger
 * /api/appointments/availability/{doctorId}:
 *   get:
 *     summary: Get doctor appointment availability slots
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: doctorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Availability slots retrieved successfully
 *       401:
 *         description: Authentication required
 */
router.get(
  "/availability/:doctorId",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.DOCTOR, ROLES.PATIENT, ROLES.RECEPTIONIST),
  getDoctorAvailabilityController
);

/**
 * @swagger
 * /api/appointments/{id}:
 *   get:
 *     summary: Get appointment by ID
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Appointment retrieved successfully
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Appointment not found
 */
router.get(
  "/:id",
  authenticate,
  validate(appointmentIdSchema, "params"),
  getAppointmentByIdController
);

/**
 * @swagger
 * /api/appointments/{id}:
 *   put:
 *     summary: Update an appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Appointment updated successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 */
router.put(
  "/:id",
  authenticate,
  validate(appointmentIdSchema, "params"),
  validate(updateAppointmentSchema),
  updateAppointmentController
);

/**
 * @swagger
 * /api/appointments/{id}:
 *   delete:
 *     summary: Delete an appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Appointment deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 */
router.delete(
  "/:id",
  authenticate,
  validate(appointmentIdSchema, "params"),
  deleteAppointmentController
);

export default router;
