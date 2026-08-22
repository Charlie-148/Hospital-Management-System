import express from "express";

import {
  createPatientController,
  getPatientController,
  getPatientByUserController,
  getPatientsController,
  updatePatientController,
  deletePatientController,
} from "../controllers/patient.controller.js";

import authenticate from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createPatientSchema,
  patientIdSchema,
  patientUserIdSchema,
  updatePatientSchema,
  paginationSchema,
} from "../validations/patient.validation.js";
import { ROLES } from "../constants/roles.js";

const router = express.Router();

/**
 * @swagger
 * /api/patients:
 *   post:
 *     summary: Create a patient profile
 *     tags:
 *       - Patients
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN and RECEPTIONIST roles.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - firstName
 *               - lastName
 *               - dateOfBirth
 *               - gender
 *               - phone
 *               - address
 *               - emergencyContact
 *     responses:
 *       201:
 *         description: Patient created successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       409:
 *         description: Patient profile already exists
 */
router.post(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.RECEPTIONIST),
  validate(createPatientSchema),
  createPatientController
);

/**
 * @swagger
 * /api/patients:
 *   get:
 *     summary: List patients with pagination
 *     tags:
 *       - Patients
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN, DOCTOR and RECEPTIONIST roles.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *     responses:
 *       200:
 *         description: Patients retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.DOCTOR, ROLES.RECEPTIONIST),
  validate(paginationSchema, "query"),
  getPatientsController
);

/**
 * @swagger
 * /api/patients/user/{userId}:
 *   get:
 *     summary: Get a patient profile by auth user ID
 *     tags:
 *       - Patients
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     description: Patients can only access their own record. Staff can access any patient.
 *     responses:
 *       200:
 *         description: Patient retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Patient not found
 */
router.get(
  "/user/:userId",
  authenticate,
  validate(patientUserIdSchema, "params"),
  getPatientByUserController
);

/**
 * @swagger
 * /api/patients/{id}:
 *   get:
 *     summary: Get a patient profile by patient ID
 *     tags:
 *       - Patients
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
 *         description: Patient retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Patient not found
 */
router.get(
  "/:id",
  authenticate,
  validate(patientIdSchema, "params"),
  getPatientController
);

/**
 * @swagger
 * /api/patients/{id}:
 *   put:
 *     summary: Update a patient profile
 *     tags:
 *       - Patients
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN, RECEPTIONIST and the owning PATIENT for permitted fields.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Patient updated successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Patient not found
 */
router.put(
  "/:id",
  authenticate,
  validate(patientIdSchema, "params"),
  validate(updatePatientSchema),
  updatePatientController
);

/**
 * @swagger
 * /api/patients/{id}:
 *   patch:
 *     summary: Partially update a patient profile
 *     tags:
 *       - Patients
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
 *         description: Patient updated successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Patient not found
 */
router.patch(
  "/:id",
  authenticate,
  validate(patientIdSchema, "params"),
  validate(updatePatientSchema),
  updatePatientController
);

/**
 * @swagger
 * /api/patients/{id}:
 *   delete:
 *     summary: Delete a patient profile
 *     tags:
 *       - Patients
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN only.
 *     responses:
 *       200:
 *         description: Patient deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Patient not found
 */
router.delete(
  "/:id",
  authenticate,
  authorizeRoles(ROLES.ADMIN),
  validate(patientIdSchema, "params"),
  deletePatientController
);

export default router;