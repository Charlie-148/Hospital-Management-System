import express from "express";

import {
  createDoctorController,
  getDoctorController,
  getDoctorByUserController,
  getDoctorsController,
  updateDoctorController,
  deleteDoctorController,
} from "../controllers/doctor.controller.js";

import authenticate from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createDoctorSchema,
  doctorIdSchema,
  doctorUserIdSchema,
  updateDoctorSchema,
  doctorQuerySchema,
} from "../validations/doctor.validation.js";
import { ROLES } from "../constants/roles.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Doctors
 *     description: Doctor profile management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Address:
 *       type: object
 *       properties:
 *         line1:
 *           type: string
 *         line2:
 *           type: string
 *         city:
 *           type: string
 *         state:
 *           type: string
 *         postalCode:
 *           type: string
 *         country:
 *           type: string
 *     Doctor:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         userId:
 *           type: string
 *         firstName:
 *           type: string
 *         lastName:
 *           type: string
 *         specialization:
 *           type: string
 *         qualification:
 *           type: string
 *         licenseNumber:
 *           type: string
 *         phone:
 *           type: string
 *         email:
 *           type: string
 *         experience:
 *           type: integer
 *         department:
 *           type: string
 *         available:
 *           type: boolean
 *         address:
 *           $ref: '#/components/schemas/Address'
 */

/**
 * @swagger
 * /api/doctors:
 *   post:
 *     summary: Create a doctor profile
 *     tags:
 *       - Doctors
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN role only.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Doctor'
 *     responses:
 *       201:
 *         description: Doctor created successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       409:
 *         description: Doctor profile already exists or duplicate license number
 */
router.post(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN),
  validate(createDoctorSchema),
  createDoctorController
);

/**
 * @swagger
 * /api/doctors:
 *   get:
 *     summary: List doctors with pagination and filters
 *     tags:
 *       - Doctors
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
 *       - in: query
 *         name: specialization
 *         schema:
 *           type: string
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *       - in: query
 *         name: available
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Doctors retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get(
  "/",
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.PATIENT),
  validate(doctorQuerySchema, "query"),
  getDoctorsController
);

/**
 * @swagger
 * /api/doctors/user/{userId}:
 *   get:
 *     summary: Get doctor profile by auth user ID
 *     tags:
 *       - Doctors
 *     security:
 *       - bearerAuth: []
 *     description: A DOCTOR can access only their own profile. ADMIN and RECEPTIONIST can access any profile.
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Doctor retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Doctor not found
 */
router.get(
  "/user/:userId",
  authenticate,
  validate(doctorUserIdSchema, "params"),
  getDoctorByUserController
);

/**
 * @swagger
 * /api/doctors/{id}:
 *   get:
 *     summary: Get doctor profile by doctor ID
 *     tags:
 *       - Doctors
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
 *         description: Doctor retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Doctor not found
 */
router.get(
  "/:id",
  authenticate,
  validate(doctorIdSchema, "params"),
  getDoctorController
);

/**
 * @swagger
 * /api/doctors/{id}:
 *   put:
 *     summary: Update a doctor profile
 *     tags:
 *       - Doctors
 *     security:
 *       - bearerAuth: []
 *     description: ADMIN can update any doctor. DOCTOR can update only their own permitted fields.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Doctor updated successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Doctor not found
 */
router.put(
  "/:id",
  authenticate,
  validate(doctorIdSchema, "params"),
  validate(updateDoctorSchema),
  updateDoctorController
);

/**
 * @swagger
 * /api/doctors/{id}:
 *   patch:
 *     summary: Partially update a doctor profile
 *     tags:
 *       - Doctors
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
 *         description: Doctor updated successfully
 *       400:
 *         description: Invalid request payload
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Doctor not found
 */
router.patch(
  "/:id",
  authenticate,
  validate(doctorIdSchema, "params"),
  validate(updateDoctorSchema),
  updateDoctorController
);

/**
 * @swagger
 * /api/doctors/{id}:
 *   delete:
 *     summary: Delete a doctor profile
 *     tags:
 *       - Doctors
 *     security:
 *       - bearerAuth: []
 *     description: Allowed for ADMIN only.
 *     responses:
 *       200:
 *         description: Doctor deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Doctor not found
 */
router.delete(
  "/:id",
  authenticate,
  authorizeRoles(ROLES.ADMIN),
  validate(doctorIdSchema, "params"),
  deleteDoctorController
);

export default router;