"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const upload_middleware_1 = __importDefault(require("../middleware/upload.middleware"));
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
router.post("/register", auth_controller_1.register);
router.post("/register/authority", auth_controller_1.registerAuthorityController);
router.post("/login", auth_controller_1.login);
router.patch("/profile", auth_middleware_1.authenticate, upload_middleware_1.default.single("avatar"), auth_controller_1.updateProfileController);
router.patch("/password", auth_middleware_1.authenticate, auth_controller_1.changePasswordController);
exports.default = router;
