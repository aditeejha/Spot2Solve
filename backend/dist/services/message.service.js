"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIssueMessages = getIssueMessages;
exports.sendIssueMessage = sendIssueMessage;
const prisma_1 = require("../lib/prisma");
const notification_service_1 = require("./notification.service");
async function assertParticipant(issueId, userId, role) {
    const issue = await prisma_1.prisma.issue.findUnique({
        where: { id: issueId },
        include: {
            complaints: {
                select: { citizenId: true },
            },
            assignments: {
                orderBy: { assignedAt: "desc" },
                take: 1,
                select: { authorityId: true },
            },
        },
    });
    if (!issue) {
        throw new Error("ISSUE_NOT_FOUND");
    }
    const isComplainant = issue.complaints.some((complaint) => complaint.citizenId === userId);
    const isAssignedAuthority = issue.assignments[0]?.authorityId === userId;
    if (!isComplainant &&
        !isAssignedAuthority &&
        role !== "ADMIN") {
        throw new Error("NOT_A_PARTICIPANT");
    }
    return issue;
}
async function getIssueMessages(issueId, userId, role) {
    await assertParticipant(issueId, userId, role);
    return prisma_1.prisma.message.findMany({
        where: { issueId },
        include: {
            sender: {
                select: {
                    id: true,
                    name: true,
                    role: true,
                },
            },
        },
        orderBy: {
            createdAt: "asc",
        },
    });
}
async function sendIssueMessage(issueId, userId, role, text) {
    const issue = await assertParticipant(issueId, userId, role);
    const message = await prisma_1.prisma.message.create({
        data: {
            issueId,
            senderId: userId,
            text,
        },
        include: {
            sender: {
                select: {
                    id: true,
                    name: true,
                    role: true,
                },
            },
        },
    });
    // Notify the other side of the thread.
    const recipients = new Set();
    issue.complaints.forEach((complaint) => {
        if (complaint.citizenId) {
            recipients.add(complaint.citizenId);
        }
    });
    const authorityId = issue.assignments[0]?.authorityId;
    if (authorityId) {
        recipients.add(authorityId);
    }
    recipients.delete(userId);
    for (const recipientId of recipients) {
        await (0, notification_service_1.createNotification)(recipientId, "New Message", `${message.sender.name} sent a message on "${issue.title}".`);
    }
    return message;
}
