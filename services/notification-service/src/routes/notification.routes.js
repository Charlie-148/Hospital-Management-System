import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createNotification,
  getNotifications,
  getUnreadNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../controllers/notification.controller.js";
import { createNotificationSchema, querySchema, idSchema } from "../validations/notification.validation.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createNotificationSchema, "body"), createNotification);
router.get("/", validate(querySchema, "query"), getNotifications);
router.get("/unread", getUnreadNotifications);
router.patch("/read-all", markAllAsRead);
router.delete("/", deleteAllNotifications);
router.get("/:id", validate(idSchema, "params"), getNotification);
router.patch("/:id/read", validate(idSchema, "params"), markAsRead);
router.delete("/:id", validate(idSchema, "params"), deleteNotification);

export default router;