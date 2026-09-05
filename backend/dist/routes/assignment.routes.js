"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = __importDefault(require("../middleware/upload.middleware"));
const assignment_controller_1 = require("../controllers/assignment.controller");
const router = (0, express_1.Router)();
// Create / reassign an issue
router.post("/", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), assignment_controller_1.createAssignmentController);
// Get all assignments — Admin
router.get("/all", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), assignment_controller_1.getAllAssignmentsController);
// Get assignments belonging to logged-in authority
router.get("/my", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), assignment_controller_1.getMyAssignmentsController);
// Accept assignment
router.patch("/:assignmentId/accept", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), assignment_controller_1.acceptAssignmentController);
// Start work
router.patch("/:assignmentId/start", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), assignment_controller_1.startAssignmentController);
// Post a mid-work progress update (note + optional photo)
router.post("/:assignmentId/progress", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), upload_middleware_1.default.single("photo"), assignment_controller_1.addProgressUpdateController);
// Resolve issue (optional "proof" photo of the completed work)
router.patch("/:assignmentId/resolve", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("AUTHORITY", "ADMIN"), upload_middleware_1.default.single("proof"), assignment_controller_1.resolveAssignmentController);
exports.default = router;
