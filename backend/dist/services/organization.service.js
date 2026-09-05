"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDepartment = createDepartment;
exports.getDepartments = getDepartments;
exports.getCategoryRules = getCategoryRules;
exports.setCategoryRule = setCategoryRule;
exports.createWard = createWard;
exports.getWards = getWards;
exports.getAuthorities = getAuthorities;
const prisma_1 = require("../lib/prisma");
// ─────────────────────────────────────────────
// DEPARTMENTS
// ─────────────────────────────────────────────
async function createDepartment(name) {
    const existing = await prisma_1.prisma.department.findUnique({
        where: { name },
    });
    if (existing) {
        throw new Error("DEPARTMENT_ALREADY_EXISTS");
    }
    return prisma_1.prisma.department.create({
        data: {
            name,
        },
    });
}
async function getDepartments() {
    return prisma_1.prisma.department.findMany({
        orderBy: {
            name: "asc",
        },
    });
}
// ─────────────────────────────────────────────
// AUTO-ASSIGNMENT RULES
// ─────────────────────────────────────────────
async function getCategoryRules() {
    return prisma_1.prisma.categoryRule.findMany({
        include: {
            department: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
        orderBy: {
            category: "asc",
        },
    });
}
async function setCategoryRule(category, departmentId) {
    if (!departmentId) {
        await prisma_1.prisma.categoryRule.deleteMany({
            where: {
                category: category,
            },
        });
        return null;
    }
    const department = await prisma_1.prisma.department.findUnique({
        where: { id: departmentId },
    });
    if (!department) {
        throw new Error("DEPARTMENT_NOT_FOUND");
    }
    return prisma_1.prisma.categoryRule.upsert({
        where: {
            category: category,
        },
        create: {
            category: category,
            departmentId,
        },
        update: {
            departmentId,
        },
        include: {
            department: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}
// ─────────────────────────────────────────────
// WARDS
// ─────────────────────────────────────────────
async function createWard(name, code) {
    const existing = await prisma_1.prisma.ward.findUnique({
        where: { code },
    });
    if (existing) {
        throw new Error("WARD_ALREADY_EXISTS");
    }
    return prisma_1.prisma.ward.create({
        data: {
            name,
            code,
        },
    });
}
async function getWards() {
    return prisma_1.prisma.ward.findMany({
        orderBy: {
            name: "asc",
        },
    });
}
// ─────────────────────────────────────────────
// AUTHORITIES
// ─────────────────────────────────────────────
async function getAuthorities() {
    return prisma_1.prisma.user.findMany({
        where: {
            role: "AUTHORITY",
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
        },
        orderBy: {
            name: "asc",
        },
    });
}
