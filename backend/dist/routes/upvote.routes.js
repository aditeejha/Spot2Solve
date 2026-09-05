"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const upvote_controller_1 = require("../controllers/upvote.controller");
const router = (0, express_1.Router)();
router.post("/:issueId/upvote", auth_middleware_1.authenticate, upvote_controller_1.upvoteIssueController);
exports.default = router;
