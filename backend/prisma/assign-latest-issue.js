"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../src/lib/prisma");
const assignment_service_1 = require("../src/services/assignment.service");
async function main() {
    const authority = await prisma_1.prisma.user.findUnique({
        where: {
            email: "authority@spot2solve.test",
        },
    });
    if (!authority) {
        throw new Error("AUTHORITY_NOT_FOUND");
    }
    const issue = await prisma_1.prisma.issue.findFirst({
        where: {
            status: "REPORTED",
            assignments: {
                none: {},
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
    if (!issue) {
        throw new Error("NO_UNASSIGNED_REPORTED_ISSUE");
    }
    const assignment = await (0, assignment_service_1.createAssignment)({
        issueId: issue.id,
        authorityId: authority.id,
    });
    console.log("New issue assigned successfully!");
    console.log({
        issueId: issue.id,
        title: issue.title,
        status: issue.status,
        assignmentId: assignment.id,
        authority: assignment.authority?.email,
        acceptedAt: assignment.acceptedAt,
    });
}
main()
    .catch((error) => {
    console.error("Assignment failed:", error);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
