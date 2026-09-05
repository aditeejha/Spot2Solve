"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upvoteIssue = upvoteIssue;
const prisma_1 = require("../lib/prisma");
async function upvoteIssue(userId, issueId) {
    const issue = await prisma_1.prisma.issue.findUnique({
        where: {
            id: issueId,
        },
    });
    if (!issue) {
        throw new Error("ISSUE_NOT_FOUND");
    }
    const existingUpvote = await prisma_1.prisma.upvote.findUnique({
        where: {
            userId_issueId: {
                userId,
                issueId,
            },
        },
    });
    if (existingUpvote) {
        throw new Error("ALREADY_UPVOTED");
    }
    return prisma_1.prisma.upvote.create({
        data: {
            userId,
            issueId,
        },
    });
}
