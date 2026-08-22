import Notification from "../models/notification.model.js";

export const createNotification = (data) => Notification.create(data);

export const getNotifications = async (userId, query, admin) => {
  const { page, limit, userId: requestedUserId, ...filters } = query;
  const ownerId = admin && requestedUserId ? requestedUserId : userId;
  const criteria = { ...filters, userId: ownerId };
  const [notifications, total] = await Promise.all([
    Notification.find(criteria).select("-__v").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments(criteria),
  ]);

  return { notifications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getUnreadNotifications = (userId) =>
  Notification.find({ userId, isRead: false }).select("-__v").sort({ createdAt: -1 }).lean();

export const getNotification = (id, userId, admin) =>
  Notification.findOne(admin ? { _id: id } : { _id: id, userId }).select("-__v").lean();

export const markAsRead = (id, userId, admin) =>
  Notification.findOneAndUpdate(
    admin ? { _id: id } : { _id: id, userId },
    { isRead: true },
    { new: true }
  ).select("-__v").lean();

export const markAllAsRead = (userId) =>
  Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });

export const deleteNotification = (id, userId, admin) =>
  Notification.findOneAndDelete(admin ? { _id: id } : { _id: id, userId }).lean();

export const deleteAllNotifications = (userId) => Notification.deleteMany({ userId });