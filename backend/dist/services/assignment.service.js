"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAssignment = createAssignment;
exports.acceptAssignment = acceptAssignment;
exports.startAssignment = startAssignment;
exports.addProgressUpdate = addProgressUpdate;
exports.resolveAssignment = resolveAssignment;
exports.getMyAssignments = getMyAssignments;
exports.getAllAssignments = getAllAssignments;
const prisma_1 = require("../lib/prisma");
const notification_service_1 = require("./notification.service");
async function createAssignment(data) {
    const issue = await prisma_1.prisma.issue.findUnique({
        where: {
            id: data.issueId,
        },
        include: {
            assignments: true,
        },
    });
    if (!issue) {
        throw new Error("ISSUE_NOT_FOUND");
    }
    const authority = await prisma_1.prisma.user.findUnique({
        where: {
            id: data.authorityId,
        },
    });
    if (!authority || authority.role !== "AUTHORITY") {
        throw new Error("INVALID_AUTHORITY");
    }
    if (data.departmentId) {
        const department = await prisma_1.prisma.department.findUnique({
            where: {
                id: data.departmentId,
            },
        });
        if (!department) {
            throw new Error("DEPARTMENT_NOT_FOUND");
        }
    }
    if (data.wardId) {
        const ward = await prisma_1.prisma.ward.findUnique({
            where: {
                id: data.wardId,
            },
        });
        if (!ward) {
            throw new Error("WARD_NOT_FOUND");
        }
    }
    const activeAssignment = issue.assignments.find((assignment) => !assignment.completedAt);
    const assignment = await prisma_1.prisma.$transaction(async (tx) => {
        // Reassign an existing active assignment
        // instead of creating a duplicate assignment.
        if (activeAssignment) {
            return tx.assignment.update({
                where: {
                    id: activeAssignment.id,
                },
                data: {
                    authorityId: data.authorityId,
                    departmentId: data.departmentId,
                    wardId: data.wardId,
                    acceptedAt: null,
                    completedAt: null,
                    assignedAt: new Date(),
                },
                include: {
                    authority: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            role: true,
                        },
                    },
                    department: true,
                    ward: true,
                    issue: true,
                },
            });
        }
        // Create a new assignment when
        // there is no active assignment.
        return tx.assignment.create({
            data: {
                issueId: data.issueId,
                authorityId: data.authorityId,
                departmentId: data.departmentId,
                wardId: data.wardId,
            },
            include: {
                authority: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                    },
                },
                department: true,
                ward: true,
                issue: true,
            },
        });
    });
    // Notify the assigned authority.
    await (0, notification_service_1.createNotification)(assignment.authority.id, activeAssignment
        ? "Issue Reassigned"
        : "New Issue Assigned", activeAssignment
        ? `The civic issue "${assignment.issue.title}" has been reassigned to you.`
        : `A new civic issue "${assignment.issue.title}" has been assigned to you.`);
    return assignment;
}
async function acceptAssignment(assignmentId, authorityId) {
    const assignment = await prisma_1.prisma.assignment.findUnique({
        where: {
            id: assignmentId,
        },
        include: {
            issue: {
                include: {
                    complaints: {
                        select: {
                            citizenId: true,
                        },
                    },
                },
            },
        },
    });
    if (!assignment) {
        throw new Error("ASSIGNMENT_NOT_FOUND");
    }
    if (assignment.authorityId !== authorityId) {
        throw new Error("NOT_ASSIGNED_AUTHORITY");
    }
    if (assignment.acceptedAt) {
        throw new Error("ALREADY_ACCEPTED");
    }
    // Temporary debug log to verify that the issue
    // contains the expected citizen complaint(s).
    console.log("ACCEPT ASSIGNMENT DEBUG:", assignment.issueId, assignment.issue.complaints);
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const updatedAssignment = await tx.assignment.update({
            where: {
                id: assignmentId,
            },
            data: {
                acceptedAt: new Date(),
            },
            include: {
                authority: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                    },
                },
                department: true,
                ward: true,
                issue: true,
            },
        });
        await tx.issue.update({
            where: {
                id: assignment.issueId,
            },
            data: {
                status: "ACKNOWLEDGED",
            },
        });
        await tx.statusHistory.create({
            data: {
                issueId: assignment.issueId,
                changedBy: authorityId,
                status: "ACKNOWLEDGED",
                note: "Authority accepted the assignment",
            },
        });
        for (const complaint of assignment.issue.complaints) {
            if (!complaint.citizenId) {
                continue;
            }
            await tx.notification.create({
                data: {
                    userId: complaint.citizenId,
                    title: "Issue Acknowledged",
                    message: `Your civic issue "${assignment.issue.title}" has been acknowledged by the assigned authority.`,
                },
            });
        }
        return updatedAssignment;
    });
    await (0, notification_service_1.notifyIssueWatchers)(assignment.issueId, "Issue Acknowledged", `"${assignment.issue.title}" has been acknowledged by the assigned authority.`, { excludeComplainants: true });
    return result;
}
async function startAssignment(assignmentId, authorityId) {
    const assignment = await prisma_1.prisma.assignment.findUnique({
        where: {
            id: assignmentId,
        },
        include: {
            issue: {
                include: {
                    complaints: {
                        select: {
                            citizenId: true,
                        },
                    },
                },
            },
        },
    });
    if (!assignment) {
        throw new Error("ASSIGNMENT_NOT_FOUND");
    }
    if (assignment.authorityId !== authorityId) {
        throw new Error("NOT_ASSIGNED_AUTHORITY");
    }
    if (!assignment.acceptedAt) {
        throw new Error("ASSIGNMENT_NOT_ACCEPTED");
    }
    if (assignment.issue.status !== "ACKNOWLEDGED" &&
        assignment.issue.status !== "REOPENED") {
        throw new Error("INVALID_STATUS");
    }
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const updatedIssue = await tx.issue.update({
            where: {
                id: assignment.issueId,
            },
            data: {
                status: "IN_PROGRESS",
            },
        });
        await tx.statusHistory.create({
            data: {
                issueId: assignment.issueId,
                changedBy: authorityId,
                status: "IN_PROGRESS",
                note: assignment.issue.status === "REOPENED"
                    ? "Authority resumed work after citizen reopened the issue"
                    : "Authority started working on the issue",
            },
        });
        for (const complaint of assignment.issue.complaints) {
            if (!complaint.citizenId) {
                continue;
            }
            await tx.notification.create({
                data: {
                    userId: complaint.citizenId,
                    title: "Work Started",
                    message: `Work has started on your civic issue "${assignment.issue.title}".`,
                },
            });
        }
        return updatedIssue;
    });
    await (0, notification_service_1.notifyIssueWatchers)(assignment.issueId, "Work Started", `Work has started on "${assignment.issue.title}".`, { excludeComplainants: true });
    return result;
}
// ─────────────────────────────────────────────
// PROGRESS UPDATE — mid-work note + photo
// ─────────────────────────────────────────────
async function addProgressUpdate(assignmentId, authorityId, note, imageUrl) {
    const assignment = await prisma_1.prisma.assignment.findUnique({
        where: {
            id: assignmentId,
        },
        include: {
            issue: true,
        },
    });
    if (!assignment) {
        throw new Error("ASSIGNMENT_NOT_FOUND");
    }
    if (assignment.authorityId !== authorityId) {
        throw new Error("NOT_ASSIGNED_AUTHORITY");
    }
    if (assignment.issue.status !== "IN_PROGRESS") {
        throw new Error("INVALID_STATUS");
    }
    const entry = await prisma_1.prisma.statusHistory.create({
        data: {
            issueId: assignment.issueId,
            changedBy: authorityId,
            status: "IN_PROGRESS",
            note,
            imageUrl,
        },
    });
    await (0, notification_service_1.notifyIssueWatchers)(assignment.issueId, "Progress Update", `Update on "${assignment.issue.title}": ${note}`);
    return entry;
}
async function resolveAssignment(assignmentId, authorityId, note, resolutionImageUrl) {
    const assignment = await prisma_1.prisma.assignment.findUnique({
        where: {
            id: assignmentId,
        },
        include: {
            issue: {
                include: {
                    complaints: {
                        select: {
                            citizenId: true,
                        },
                    },
                },
            },
        },
    });
    if (!assignment) {
        throw new Error("ASSIGNMENT_NOT_FOUND");
    }
    if (assignment.authorityId !== authorityId) {
        throw new Error("NOT_ASSIGNED_AUTHORITY");
    }
    if (!assignment.acceptedAt) {
        throw new Error("ASSIGNMENT_NOT_ACCEPTED");
    }
    if (assignment.issue.status !== "IN_PROGRESS") {
        throw new Error("INVALID_STATUS");
    }
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const updatedAssignment = await tx.assignment.update({
            where: {
                id: assignmentId,
            },
            data: {
                completedAt: new Date(),
            },
        });
        await tx.issue.update({
            where: {
                id: assignment.issueId,
            },
            data: {
                status: "RESOLVED",
                ...(resolutionImageUrl
                    ? { resolutionImageUrl }
                    : {}),
            },
        });
        await tx.statusHistory.create({
            data: {
                issueId: assignment.issueId,
                changedBy: authorityId,
                status: "RESOLVED",
                note: note ??
                    "Authority resolved the issue",
            },
        });
        for (const complaint of assignment.issue.complaints) {
            if (!complaint.citizenId) {
                continue;
            }
            await tx.notification.create({
                data: {
                    userId: complaint.citizenId,
                    title: "Issue Resolved",
                    message: `Your civic issue "${assignment.issue.title}" has been marked as resolved. Please verify whether the issue has actually been fixed.`,
                },
            });
        }
        return updatedAssignment;
    });
    await (0, notification_service_1.notifyIssueWatchers)(assignment.issueId, "Issue Resolved", `"${assignment.issue.title}" has been marked as resolved.`, { excludeComplainants: true });
    return result;
}
async function getMyAssignments(authorityId) {
    return prisma_1.prisma.assignment.findMany({
        where: {
            authorityId,
        },
        include: {
            issue: {
                include: {
                    department: true,
                    ward: true,
                    sla: true,
                    statusHistory: {
                        orderBy: {
                            createdAt: "asc",
                        },
                    },
                },
            },
            department: true,
            ward: true,
        },
        orderBy: {
            assignedAt: "desc",
        },
    });
}
async function getAllAssignments() {
    return prisma_1.prisma.assignment.findMany({
        include: {
            issue: {
                include: {
                    department: true,
                    ward: true,
                    sla: true,
                },
            },
            authority: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                },
            },
            department: true,
            ward: true,
        },
        orderBy: {
            assignedAt: "desc",
        },
    });
}
