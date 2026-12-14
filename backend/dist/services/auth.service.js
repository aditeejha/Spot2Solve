"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFILE_SELECT = void 0;
exports.registerUser = registerUser;
exports.registerAuthority = registerAuthority;
exports.loginUser = loginUser;
exports.updateProfile = updateProfile;
exports.changePassword = changePassword;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../lib/prisma");
function signAuthToken(userId, role) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error("JWT_SECRET_NOT_CONFIGURED");
    }
    return jsonwebtoken_1.default.sign({
        userId,
        role,
    }, jwtSecret, {
        expiresIn: "7d",
    });
}
async function registerUser(name, email, password) {
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: { email },
    });
    if (existingUser) {
        throw new Error("EMAIL_ALREADY_EXISTS");
    }
    const passwordHash = await bcryptjs_1.default.hash(password, 12);
    const user = await prisma_1.prisma.user.create({
        data: {
            name,
            email,
            passwordHash,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            points: true,
            avatarUrl: true,
            bio: true,
            ward: true,
            phone: true,
            employeeId: true,
            designation: true,
            createdAt: true,
        },
    });
    // Citizens are verified on creation, so sign them in straight away.
    const token = signAuthToken(user.id, user.role);
    return { token, user };
}
// Authority self-signup: the account is created but stays
// unverified until an admin approves it, so nobody can grant
// themselves staff access.
async function registerAuthority(data) {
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
    const passwordHash = await bcryptjs_1.default.hash(data.password, 12);
    const user = await prisma_1.prisma.user.create({
        data: {
            name: data.name,
            email: data.email,
            passwordHash,
            role: "AUTHORITY",
            isVerified: false,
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
            isVerified: true,
        },
    });
    // Alert every admin that an approval is waiting.
    const admins = await prisma_1.prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
    });
    for (const admin of admins) {
        await prisma_1.prisma.notification.create({
            data: {
                userId: admin.id,
                title: "Authority Account Pending Approval",
                message: `${user.name} (${user.employeeId}${user.designation ? `, ${user.designation}` : ""}) registered as an authority and is waiting for approval.`,
            },
        });
    }
    return user;
}
async function loginUser(email, password) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { email },
    });
    if (!user) {
        throw new Error("INVALID_CREDENTIALS");
    }
    const passwordValid = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!passwordValid) {
        throw new Error("INVALID_CREDENTIALS");
    }
    // Staff accounts must be approved by an admin first.
    if (!user.isVerified) {
        throw new Error("ACCOUNT_PENDING_APPROVAL");
    }
    const token = signAuthToken(user.id, user.role);
    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            points: user.points,
            avatarUrl: user.avatarUrl,
            bio: user.bio,
            ward: user.ward,
            phone: user.phone,
            employeeId: user.employeeId,
            designation: user.designation,
            createdAt: user.createdAt,
        },
    };
}
exports.PROFILE_SELECT = {
    id: true,
    name: true,
    email: true,
    role: true,
    points: true,
    avatarUrl: true,
    bio: true,
    ward: true,
    phone: true,
    employeeId: true,
    designation: true,
    department: {
        select: { id: true, name: true },
    },
    createdAt: true,
};
async function updateProfile(userId, data) {
    return prisma_1.prisma.user.update({
        where: { id: userId },
        data,
        select: exports.PROFILE_SELECT,
    });
}
async function changePassword(userId, currentPassword, newPassword) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new Error("USER_NOT_FOUND");
    }
    const passwordValid = await bcryptjs_1.default.compare(currentPassword, user.passwordHash);
    if (!passwordValid) {
        throw new Error("INVALID_CURRENT_PASSWORD");
    }
    if (newPassword.length < 8) {
        throw new Error("PASSWORD_TOO_SHORT");
    }
    const passwordHash = await bcryptjs_1.default.hash(newPassword, 12);
    await prisma_1.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
    });
    return { changed: true };
}
