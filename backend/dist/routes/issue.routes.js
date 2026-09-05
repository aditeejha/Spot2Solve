"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const issue_controller_1 = require("../controllers/issue.controller");
const comment_controller_1 = require("../controllers/comment.controller");
const message_controller_1 = require("../controllers/message.controller");
const router = (0, express_1.Router)();
// ─────────────────────────────────────────────
// PUBLIC ISSUES
// ─────────────────────────────────────────────
router.get("/", issue_controller_1.getPublicIssuesController);
// ─────────────────────────────────────────────
// ADMIN — ALL ISSUES
// IMPORTANT: This must come BEFORE /:issueId
// ─────────────────────────────────────────────
router.get("/admin/all", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), issue_controller_1.getAllIssuesController);
router.get("/nearby", issue_controller_1.getNearbyIssuesController);
router.get("/:issueId/comments", comment_controller_1.getIssueCommentsController);
router.post("/:issueId/comments", auth_middleware_1.authenticate, comment_controller_1.createCommentController);
router.get("/:issueId/messages", auth_middleware_1.authenticate, message_controller_1.getIssueMessagesController);
router.post("/:issueId/messages", auth_middleware_1.authenticate, message_controller_1.sendIssueMessageController);
// ─────────────────────────────────────────────
// ISSUE BY ID
// ─────────────────────────────────────────────
router.get("/:issueId", issue_controller_1.getIssueByIdController);
// ─────────────────────────────────────────────
// UPDATE ISSUE STATUS
// ─────────────────────────────────────────────
router.patch("/:issueId/status", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), issue_controller_1.updateIssueStatusController);
router.post("/:issueId/duplicate", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), issue_controller_1.markDuplicateController);
exports.default = router;
