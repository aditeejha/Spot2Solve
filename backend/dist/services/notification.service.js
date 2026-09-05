"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNotification = createNotification;
exports.notifyIssueWatchers = notifyIssueWatchers;
exports.getUserNotifications = getUserNotifications;
exports.markNotificationAsRead = markNotificationAsRead;
exports.markAllNotificationsAsRead = markAllNotificationsAsRead;
const prisma_1 = require("../lib/prisma");
const email_service_1 = require("./email.service");
async function createNotification(userId, title, message) {
    const notification = await prisma_1.prisma.notification.create({
        data: {
            userId,
            title,
            message,
        },
    });
    prisma_1.prisma.user
        .findUnique({
        where: { id: userId },
        select: { email: true },
    })
        .then((user) => {
        if (user?.email) {
            return (0, email_service_1.sendEmail)(user.email, `Spot2Solve: ${title}`, message);
        }
    })
        .catch((error) => {
        console.error("Notification email failed:", error);
    });
    return notification;
}
// Notifies everyone watching an issue — upvoters and
// (optionally) complainants — deduplicated.
async function notifyIssueWatchers(issueId, title, message, options = {}) {
    const [complaints, upvotes] = await Promise.all([
        prisma_1.prisma.complaint.findMany({
            where: { issueId },
            select: { citizenId: true },
        }),
        prisma_1.prisma.upvote.findMany({
            where: { issueId },
            select: { userId: true },
        }),
    ]);
    const complainantIds = new Set(complaints
        .map((complaint) => complaint.citizenId)
        .filter((id) => !!id));
    const recipients = new Set();
    upvotes.forEach((upvote) => recipients.add(upvote.userId));
    if (options.excludeComplainants) {
        complainantIds.forEach((id) => recipients.delete(id));
    }
    else {
        complainantIds.forEach((id) => recipients.add(id));
    }
    if (options.excludeUserId) {
        recipients.delete(options.excludeUserId);
    }
    for (const userId of recipients) {
        await createNotification(userId, title, message);
    }
}
async function getUserNotifications(userId) {
    return prisma_1.prisma.notification.findMany({
        where: {
            userId,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
}
async function markNotificationAsRead(notificationId, userId) {
    const notification = await prisma_1.prisma.notification.findFirst({
        where: {
            id: notificationId,
            userId,
        },
    });
    if (!notification) {
        throw new Error("NOTIFICATION_NOT_FOUND");
    }
    return prisma_1.prisma.notification.update({
        where: {
            id: notificationId,
        },
        data: {
            isRead: true,
        },
    });
}
async function markAllNotificationsAsRead(userId) {
    return prisma_1.prisma.notification.updateMany({
        where: {
            userId,
            isRead: false,
        },
        data: {
            isRead: true,
        },
    });
}
