"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyUserController = verifyUserController;
exports.getAllUsersController = getAllUsersController;
exports.changeUserRoleController = changeUserRoleController;
exports.createAuthorityController = createAuthorityController;
const user_service_1 = require("../services/user.service");
async function verifyUserController(req, res) {
    try {
        const { userId } = req.params;
        const { verified } = req.body;
        if (typeof verified !== "boolean") {
            return res.status(400).json({
                message: "verified must be true or false",
            });
        }
        const user = await (0, user_service_1.setUserVerified)(userId, verified);
        return res.status(200).json({
            message: verified
                ? "Account approved"
                : "Account access suspended",
            user,
        });
    }
    catch (error) {
        if (error instanceof Error &&
            error.message === "USER_NOT_FOUND") {
            return res.status(404).json({
                message: "User not found",
            });
        }
        console.error("Verify user error:", error);
        return res.status(500).json({
            message: "Something went wrong while updating the account",
        });
    }
}
async function getAllUsersController(_req, res) {
    try {
        const users = await (0, user_service_1.getAllUsers)();
        return res.status(200).json({
            users,
        });
    }
    catch (error) {
        console.error("Get users error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching users",
        });
    }
}
async function changeUserRoleController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { userId } = req.params;
        const { role } = req.body;
        const validRoles = ["CITIZEN", "AUTHORITY", "ADMIN"];
        if (!role || !validRoles.includes(role)) {
            return res.status(400).json({
                message: "Role must be CITIZEN, AUTHORITY or ADMIN",
            });
        }
        const user = await (0, user_service_1.changeUserRole)(userId, role, req.user.userId);
        return res.status(200).json({
            message: `Role updated to ${role}`,
            user,
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message === "CANNOT_CHANGE_OWN_ROLE") {
                return res.status(400).json({
                    message: "You cannot change your own role",
                });
            }
            if (error.message === "USER_NOT_FOUND") {
                return res.status(404).json({
                    message: "User not found",
                });
            }
        }
        console.error("Change role error:", error);
        return res.status(500).json({
            message: "Something went wrong while changing the role",
        });
    }
}
async function createAuthorityController(req, res) {
    try {
        const { name, email, employeeId, designation, phone, departmentId, } = req.body;
        if (!name || !email || !employeeId) {
            return res.status(400).json({
                message: "Name, email and employee ID are required for authority accounts",
            });
        }
        const result = await (0, user_service_1.createAuthorityAccount)({
            name,
            email,
            employeeId,
            designation,
            phone,
            departmentId: departmentId || undefined,
        });
        return res.status(201).json({
            message: "Authority account created",
            user: result.user,
            tempPassword: result.tempPassword,
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message === "EMAIL_ALREADY_EXISTS") {
                return res.status(409).json({
                    message: "A user with this email already exists",
                });
            }
            if (error.message === "EMPLOYEE_ID_ALREADY_EXISTS") {
                return res.status(409).json({
                    message: "An account with this employee ID already exists",
                });
            }
            if (error.message === "DEPARTMENT_NOT_FOUND") {
                return res.status(404).json({
                    message: "Department not found",
                });
            }
        }
        console.error("Create authority error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the authority account",
        });
    }
}
