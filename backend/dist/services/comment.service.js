"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIssueComments = getIssueComments;
exports.createComment = createComment;
const prisma_1 = require("../lib/prisma");
async function getIssueComments(issueId) {
    return prisma_1.prisma.comment.findMany({
        where: {
            issueId,
        },
        include: {
            user: {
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
async function createComment(issueId, userId, text) {
    const issue = await prisma_1.prisma.issue.findUnique({
        where: {
            id: issueId,
        },
    });
    if (!issue) {
        throw new Error("ISSUE_NOT_FOUND");
    }
    return prisma_1.prisma.comment.create({
        data: {
            issueId,
            userId,
            text,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    role: true,
                },
            },
        },
    });
}
