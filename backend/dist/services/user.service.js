"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setUserVerified = setUserVerified;
exports.getAllUsers = getAllUsers;
exports.changeUserRole = changeUserRole;
exports.createAuthorityAccount = createAuthorityAccount;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../lib/prisma");
async function setUserVerified(userId, verified) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new Error("USER_NOT_FOUND");
    }
    const updated = await prisma_1.prisma.user.update({
        where: { id: userId },
        data: { isVerified: verified },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isVerified: true,
        },
    });
    await prisma_1.prisma.notification.create({
        data: {
            userId,
            title: verified
                ? "Account Approved"
                : "Account Access Suspended",
            message: verified
                ? "Your authority account has been verified and approved. You can now sign in and start working on assigned issues."
                : "Your authority account access has been suspended by an administrator.",
        },
    });
    return updated;
}
async function getAllUsers() {
    return prisma_1.prisma.user.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            points: true,
            isVerified: true,
            employeeId: true,
            designation: true,
            phone: true,
            department: {
                select: {
                    id: true,
                    name: true,
                },
            },
            createdAt: true,
            _count: {
                select: {
                    complaints: true,
                    assignments: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
}
async function changeUserRole(userId, role, actingAdminId) {
    if (userId === actingAdminId) {
        throw new Error("CANNOT_CHANGE_OWN_ROLE");
    }
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new Error("USER_NOT_FOUND");
    }
    return prisma_1.prisma.user.update({
        where: { id: userId },
        data: {
            role: role,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });
}
async function createAuthorityAccount(data) {
    const existingEmail = await prisma_1.prisma.user.findUnique({
        where: { email: data.email },
    });
    if (existingEmail) {
        throw new Error("EMAIL_ALREADY_EXISTS");
    }
    const existingEmployee = await prisma_1.prisma.user.findUnique({
        where: { employeeId: data.employeeId },
    });
    if (existingEmployee) {
        throw new Error("EMPLOYEE_ID_ALREADY_EXISTS");
    }
    if (data.departmentId) {
        const department = await prisma_1.prisma.department.findUnique({
            where: { id: data.departmentId },
        });
        if (!department) {
            throw new Error("DEPARTMENT_NOT_FOUND");
        }
    }
    const tempPassword = crypto_1.default
        .randomBytes(9)
        .toString("base64url");
    const passwordHash = await bcryptjs_1.default.hash(tempPassword, 12);
    const user = await prisma_1.prisma.user.create({
        data: {
            name: data.name,
            email: data.email,
            passwordHash,
            role: "AUTHORITY",
            employeeId: data.employeeId,
            designation: data.designation,
            phone: data.phone,
            departmentId: data.departmentId,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            employeeId: true,
            designation: true,
            phone: true,
            department: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
    return { user, tempPassword };
}
