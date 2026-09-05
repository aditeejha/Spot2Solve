"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upvoteIssueController = upvoteIssueController;
const upvote_service_1 = require("../services/upvote.service");
async function upvoteIssueController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { issueId } = req.params;
        if (!issueId) {
            return res.status(400).json({
                message: "Issue ID is required",
            });
        }
        await (0, upvote_service_1.upvoteIssue)(req.user.userId, issueId);
        return res.status(201).json({
            message: "Issue upvoted successfully",
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message === "ISSUE_NOT_FOUND") {
                return res.status(404).json({
                    message: "Issue not found",
                });
            }
            if (error.message === "ALREADY_UPVOTED") {
                return res.status(409).json({
                    message: "You have already upvoted this issue",
                });
            }
        }
        console.error("Upvote error:", error);
        return res.status(500).json({
            message: "Something went wrong while upvoting the issue",
        });
    }
}
