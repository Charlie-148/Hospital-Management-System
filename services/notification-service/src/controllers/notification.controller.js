import mongoose from "mongoose";
import { isAdmin } from "../middlewares/role.middleware.js";
import {
  createNotification as createNotificationService,
  getNotifications as getNotificationsService,
  getUnreadNotifications as getUnreadNotificationsService,
  getNotification as getNotificationService,
  markAsRead as markAsReadService,
  markAllAsRead as markAllAsReadService,
  deleteNotification as deleteNotificationService,
  deleteAllNotifications as deleteAllNotificationsService,
} from "../services/notification.service.js";

const send = (res, statusCode, message, data) =>
  res.status(statusCode).json({ success: statusCode < 400, statusCode, message, data });

const userId = (req) => String(req.user.id || req.user._id || req.user.sub || "");

export const createNotification = async (req, res, next) => {
  try {
    if (!isAdmin(req.user) && String(req.body.userId) !== userId(req)) {
      return send(res, 403, "You can only create notifications for yourself", null);
    }

    const notification = await createNotificationService(req.body);
    return send(res, 201, "Notification created successfully", notification);
  } catch (error) {
    return next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const data = await getNotificationsService(userId(req), req.validatedQuery, isAdmin(req.user));
    return send(res, 200, "Notifications retrieved successfully", data);
  } catch (error) {
    return next(error);
  }
};

export const getUnreadNotifications = async (req, res, next) => {
  try {
    const notifications = await getUnreadNotificationsService(userId(req));
    return send(res, 200, "Unread notifications retrieved successfully", notifications);
  } catch (error) {
    return next(error);
  }
};

const findNotification = (operation) => async (req, res, next) => {
  try {
    const notification = await operation(req.params.id, userId(req), isAdmin(req.user));
    return notification
      ? send(res, 200, "Notification retrieved successfully", notification)
      : send(res, 404, "Notification not found", null);
  } catch (error) {
    return next(error);
  }
};

export const getNotification = findNotification(getNotificationService);
export const markAsRead = findNotification(markAsReadService);
export const deleteNotification = findNotification(deleteNotificationService);

export const markAllAsRead = async (req, res, next) => {
  try {
    const result = await markAllAsReadService(userId(req));
    return send(res, 200, "All notifications marked as read", { modifiedCount: result.modifiedCount });
  } catch (error) {
    return next(error);
  }
};

export const deleteAllNotifications = async (req, res, next) => {
  try {
    const result = await deleteAllNotificationsService(userId(req));
    return send(res, 200, "All notifications deleted successfully", { deletedCount: result.deletedCount });
  } catch (error) {
    return next(error);
  }
};

export const errorHandler = (error, req, res, next) => {
  if (error instanceof mongoose.Error.CastError) return send(res, 400, "Invalid notification ID", null);
  if (error instanceof mongoose.Error.ValidationError) return send(res, 400, Object.values(error.errors)[0].message, null);
  if (error.code === 11000) return send(res, 409, "Notification already exists", null);
  console.error(error);
  return send(res, 500, "Internal server error", null);
};