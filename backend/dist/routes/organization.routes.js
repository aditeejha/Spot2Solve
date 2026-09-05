"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const organization_controller_1 = require("../controllers/organization.controller");
const router = (0, express_1.Router)();
// ─────────────────────────────────────────────
// DEPARTMENTS
// ─────────────────────────────────────────────
router.post("/departments", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), organization_controller_1.createDepartmentController);
router.get("/departments", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN", "AUTHORITY"), organization_controller_1.getDepartmentsController);
// Public: needed by the authority signup form
router.get("/public-departments", organization_controller_1.getDepartmentsController);
// ─────────────────────────────────────────────
// WARDS
// ─────────────────────────────────────────────
router.post("/wards", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), organization_controller_1.createWardController);
router.get("/wards", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN", "AUTHORITY"), organization_controller_1.getWardsController);
// ─────────────────────────────────────────────
// AUTHORITIES
// ─────────────────────────────────────────────
router.get("/authorities", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), organization_controller_1.getAuthoritiesController);
// ─────────────────────────────────────────────────
// AUTO-ASSIGNMENT RULES
// ─────────────────────────────────────────────────
router.get("/rules", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), organization_controller_1.getCategoryRulesController);
router.put("/rules", auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)("ADMIN"), organization_controller_1.setCategoryRuleController);
exports.default = router;
