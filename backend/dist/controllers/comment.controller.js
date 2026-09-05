"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIssueCommentsController = getIssueCommentsController;
exports.createCommentController = createCommentController;
const comment_service_1 = require("../services/comment.service");
async function getIssueCommentsController(req, res) {
    try {
        const { issueId } = req.params;
        const comments = await (0, comment_service_1.getIssueComments)(issueId);
        return res.status(200).json({
            comments,
        });
    }
    catch (error) {
        console.error("Get comments error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching comments",
        });
    }
}
async function createCommentController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { issueId } = req.params;
        const { text } = req.body;
        if (!text ||
            typeof text !== "string" ||
            !text.trim()) {
            return res.status(400).json({
                message: "Comment text is required",
            });
        }
        if (text.length > 2000) {
            return res.status(400).json({
                message: "Comment is too long (max 2000 characters)",
            });
        }
        const comment = await (0, comment_service_1.createComment)(issueId, req.user.userId, text.trim());
        return res.status(201).json({
            message: "Comment added",
            comment,
        });
    }
    catch (error) {
        if (error instanceof Error &&
            error.message === "ISSUE_NOT_FOUND") {
            return res.status(404).json({
                message: "Issue not found",
            });
        }
        console.error("Create comment error:", error);
        return res.status(500).json({
            message: "Something went wrong while adding the comment",
        });
    }
}
