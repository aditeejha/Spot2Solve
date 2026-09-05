"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotificationsController = getNotificationsController;
exports.markNotificationAsReadController = markNotificationAsReadController;
exports.markAllNotificationsAsReadController = markAllNotificationsAsReadController;
const notification_service_1 = require("../services/notification.service");
async function getNotificationsController(req, res) {
    try {
        const userId = req.user.userId;
        const notifications = await (0, notification_service_1.getUserNotifications)(userId);
        return res.status(200).json({
            notifications,
        });
    }
    catch (error) {
        console.error("Get notifications error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching notifications.",
        });
    }
}
async function markNotificationAsReadController(req, res) {
    try {
        const userId = req.user.userId;
        const { notificationId } = req.params;
        await (0, notification_service_1.markNotificationAsRead)(notificationId, userId);
        return res.status(200).json({
            message: "Notification marked as read.",
        });
    }
    catch (error) {
        if (error instanceof Error &&
            error.message === "NOTIFICATION_NOT_FOUND") {
            return res.status(404).json({
                message: "Notification not found.",
            });
        }
        console.error("Mark notification as read error:", error);
        return res.status(500).json({
            message: "Something went wrong while updating the notification.",
        });
    }
}
async function markAllNotificationsAsReadController(req, res) {
    try {
        const userId = req.user.userId;
        await (0, notification_service_1.markAllNotificationsAsRead)(userId);
        return res.status(200).json({
            message: "All notifications marked as read.",
        });
    }
    catch (error) {
        console.error("Mark all notifications as read error:", error);
        return res.status(500).json({
            message: "Something went wrong while updating notifications.",
        });
    }
}
