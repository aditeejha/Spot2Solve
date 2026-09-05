"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../src/lib/prisma");
/**
 * Production seed: the minimum data a freshly deployed
 * Spot2Solve needs — the admin account, one authority, one
 * citizen, the organisation structure, and four sample
 * issues that show the full lifecycle on the public pages.
 *
 *   npm run seed        -> reset to this baseline
 *   npm run seed:demo   -> the large local-testing dataset
 */
const ADMIN = {
    name: "Spot2Solve Admin",
    email: "admin@gmail.com",
    password: "123456789",
};
const AUTHORITY = {
    name: "Sunil Kumar",
    email: "authority@spot2solve.com",
    password: "Authority@123",
    employeeId: "MCD-2026-0147",
    designation: "Junior Engineer",
    phone: "+91 98100 22147",
};
const CITIZEN = {
    name: "Ananya Sharma",
    email: "citizen@spot2solve.com",
    password: "Citizen@123",
};
const photo = (seed) => `https://picsum.photos/seed/${seed}/900/600`;
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);
const hoursAhead = (h) => new Date(Date.now() + h * 3600 * 1000);
async function wipe() {
    console.log("Clearing existing data...");
    await prisma_1.prisma.message.deleteMany();
    await prisma_1.prisma.comment.deleteMany();
    await prisma_1.prisma.notification.deleteMany();
    await prisma_1.prisma.resolutionVerification.deleteMany();
    await prisma_1.prisma.escalation.deleteMany();
    await prisma_1.prisma.sLA.deleteMany();
    await prisma_1.prisma.statusHistory.deleteMany();
    await prisma_1.prisma.upvote.deleteMany();
    await prisma_1.prisma.assignment.deleteMany();
    await prisma_1.prisma.complaint.deleteMany();
    await prisma_1.prisma.issue.deleteMany();
    await prisma_1.prisma.categoryRule.deleteMany();
    await prisma_1.prisma.ward.deleteMany();
    await prisma_1.prisma.user.deleteMany();
    await prisma_1.prisma.department.deleteMany();
}
async function main() {
    await wipe();
    // ── Organisation ────────────────────────────────
    console.log("Seeding departments and wards...");
    const [roads, sanitation, water, electrical] = await Promise.all([
        prisma_1.prisma.department.create({
            data: { name: "Roads & Infrastructure" },
        }),
        prisma_1.prisma.department.create({
            data: { name: "Sanitation & Waste" },
        }),
        prisma_1.prisma.department.create({
            data: { name: "Water & Drainage" },
        }),
        prisma_1.prisma.department.create({
            data: { name: "Electrical & Lighting" },
        }),
    ]);
    const [ward12, ward7, ward21] = await Promise.all([
        prisma_1.prisma.ward.create({
            data: { name: "Gandhi Nagar", code: "W-12" },
        }),
        prisma_1.prisma.ward.create({
            data: { name: "Nehru Colony", code: "W-07" },
        }),
        prisma_1.prisma.ward.create({
            data: { name: "Model Town", code: "W-21" },
        }),
    ]);
    await prisma_1.prisma.categoryRule.createMany({
        data: [
            { category: "ROAD_DAMAGE", departmentId: roads.id },
            { category: "GARBAGE", departmentId: sanitation.id },
            { category: "WATER_LEAKAGE", departmentId: water.id },
            { category: "DRAINAGE", departmentId: water.id },
            {
                category: "STREETLIGHT",
                departmentId: electrical.id,
            },
        ],
    });
    // ── Accounts ────────────────────────────────────
    console.log("Seeding accounts...");
    const admin = await prisma_1.prisma.user.create({
        data: {
            name: ADMIN.name,
            email: ADMIN.email,
            passwordHash: await bcryptjs_1.default.hash(ADMIN.password, 12),
            role: "ADMIN",
            isVerified: true,
        },
    });
    const officer = await prisma_1.prisma.user.create({
        data: {
            name: AUTHORITY.name,
            email: AUTHORITY.email,
            passwordHash: await bcryptjs_1.default.hash(AUTHORITY.password, 12),
            role: "AUTHORITY",
            isVerified: true,
            employeeId: AUTHORITY.employeeId,
            designation: AUTHORITY.designation,
            phone: AUTHORITY.phone,
            departmentId: roads.id,
        },
    });
    const citizen = await prisma_1.prisma.user.create({
        data: {
            name: CITIZEN.name,
            email: CITIZEN.email,
            passwordHash: await bcryptjs_1.default.hash(CITIZEN.password, 12),
            role: "CITIZEN",
            points: 30,
            ward: "Gandhi Nagar (W-12)",
            isVerified: true,
        },
    });
    // ── Four sample issues covering the lifecycle ───
    console.log("Seeding sample issues...");
    // 1. REPORTED — fresh, unassigned, with an active SLA
    const reported = await prisma_1.prisma.issue.create({
        data: {
            title: "Deep pothole cluster near Gandhi Market crossing",
            description: "Three large potholes fill with water after every rain. Two-wheelers swerve into oncoming traffic to avoid them.",
            category: "ROAD_DAMAGE",
            severity: "HIGH",
            status: "REPORTED",
            latitude: 28.6139,
            longitude: 77.209,
            address: "Gandhi Market Road, Gandhi Nagar, New Delhi",
            aiConfidence: 0.91,
            wardId: ward12.id,
            departmentId: roads.id,
            createdAt: hoursAgo(8),
        },
    });
    await prisma_1.prisma.complaint.create({
        data: {
            citizenId: citizen.id,
            issueId: reported.id,
            imageUrl: photo("spot2solve-pothole-a"),
            photos: [
                photo("spot2solve-pothole-a"),
                photo("spot2solve-pothole-b"),
            ],
            description: "Three large potholes fill with water after every rain. Two-wheelers swerve into oncoming traffic to avoid them.",
            latitude: 28.6139,
            longitude: 77.209,
            createdAt: hoursAgo(8),
        },
    });
    await prisma_1.prisma.statusHistory.create({
        data: {
            issueId: reported.id,
            changedBy: citizen.id,
            status: "REPORTED",
            note: "Issue reported by a citizen",
            createdAt: hoursAgo(8),
        },
    });
    await prisma_1.prisma.sLA.create({
        data: {
            issueId: reported.id,
            durationMin: 2880,
            deadline: hoursAhead(40),
        },
    });
    // 2. IN_PROGRESS — assigned, accepted, started, with a
    //    progress update so the timeline has real content
    const inProgress = await prisma_1.prisma.issue.create({
        data: {
            title: "Road surface broken outside the community hall",
            description: "Tar has peeled away over a ten metre stretch, exposing loose gravel that keeps causing skids.",
            category: "ROAD_DAMAGE",
            severity: "HIGH",
            status: "IN_PROGRESS",
            latitude: 28.6121,
            longitude: 77.2201,
            address: "Community Hall Road, Model Town, New Delhi",
            aiConfidence: 0.88,
            wardId: ward21.id,
            departmentId: roads.id,
            createdAt: hoursAgo(72),
        },
    });
    await prisma_1.prisma.complaint.create({
        data: {
            citizenId: citizen.id,
            issueId: inProgress.id,
            imageUrl: photo("spot2solve-road-a"),
            photos: [
                photo("spot2solve-road-a"),
                photo("spot2solve-road-b"),
            ],
            description: "Tar has peeled away over a ten metre stretch, exposing loose gravel that keeps causing skids.",
            latitude: 28.6121,
            longitude: 77.2201,
            createdAt: hoursAgo(72),
        },
    });
    const inProgressAssignment = await prisma_1.prisma.assignment.create({
        data: {
            issueId: inProgress.id,
            authorityId: officer.id,
            departmentId: roads.id,
            wardId: ward21.id,
            assignedAt: hoursAgo(60),
            acceptedAt: hoursAgo(54),
        },
    });
    await prisma_1.prisma.statusHistory.createMany({
        data: [
            {
                issueId: inProgress.id,
                changedBy: citizen.id,
                status: "REPORTED",
                note: "Issue reported by a citizen",
                createdAt: hoursAgo(72),
            },
            {
                issueId: inProgress.id,
                changedBy: admin.id,
                status: "ASSIGNED",
                note: `Assigned to ${officer.name}`,
                createdAt: hoursAgo(60),
            },
            {
                issueId: inProgress.id,
                changedBy: officer.id,
                status: "ACKNOWLEDGED",
                note: "Authority accepted the assignment",
                createdAt: hoursAgo(54),
            },
            {
                issueId: inProgress.id,
                changedBy: officer.id,
                status: "IN_PROGRESS",
                note: "Authority started working on the issue",
                createdAt: hoursAgo(30),
            },
            {
                issueId: inProgress.id,
                changedBy: officer.id,
                status: "IN_PROGRESS",
                note: "Base layer laid. Final surfacing scheduled for tomorrow morning.",
                imageUrl: photo("spot2solve-progress-1"),
                createdAt: hoursAgo(5),
            },
        ],
    });
    await prisma_1.prisma.sLA.create({
        data: {
            issueId: inProgress.id,
            durationMin: 4320,
            deadline: hoursAhead(10),
        },
    });
    await prisma_1.prisma.message.createMany({
        data: [
            {
                issueId: inProgress.id,
                senderId: officer.id,
                text: "Hello, I am the engineer assigned to your report. Could you confirm whether the damage extends past the hall gate?",
                createdAt: hoursAgo(28),
            },
            {
                issueId: inProgress.id,
                senderId: citizen.id,
                text: "Yes, it continues about five metres past the gate towards the water tank.",
                createdAt: hoursAgo(27),
            },
        ],
    });
    await prisma_1.prisma.comment.create({
        data: {
            issueId: inProgress.id,
            userId: officer.id,
            text: "Only half the carriageway will be closed during the work. Access to the hall stays open.",
            createdAt: hoursAgo(26),
        },
    });
    // 3. RESOLVED — awaiting citizen verification, with
    //    a proof photo so the before/after view works
    const resolved = await prisma_1.prisma.issue.create({
        data: {
            title: "Streetlight out on the entire 4th Cross stretch",
            description: "Six consecutive streetlights are dead. The lane is pitch dark after 7pm and feels unsafe.",
            category: "STREETLIGHT",
            severity: "MEDIUM",
            status: "RESOLVED",
            latitude: 28.6202,
            longitude: 77.2043,
            address: "4th Cross, Nehru Colony, New Delhi",
            aiConfidence: 0.86,
            wardId: ward7.id,
            departmentId: electrical.id,
            resolutionImageUrl: photo("spot2solve-light-proof"),
            createdAt: hoursAgo(120),
        },
    });
    await prisma_1.prisma.complaint.create({
        data: {
            citizenId: citizen.id,
            issueId: resolved.id,
            imageUrl: photo("spot2solve-streetlight-a"),
            photos: [photo("spot2solve-streetlight-a")],
            description: "Six consecutive streetlights are dead. The lane is pitch dark after 7pm and feels unsafe.",
            latitude: 28.6202,
            longitude: 77.2043,
            createdAt: hoursAgo(120),
        },
    });
    await prisma_1.prisma.assignment.create({
        data: {
            issueId: resolved.id,
            authorityId: officer.id,
            departmentId: electrical.id,
            wardId: ward7.id,
            assignedAt: hoursAgo(110),
            acceptedAt: hoursAgo(104),
            completedAt: hoursAgo(6),
        },
    });
    await prisma_1.prisma.statusHistory.createMany({
        data: [
            {
                issueId: resolved.id,
                changedBy: citizen.id,
                status: "REPORTED",
                note: "Issue reported by a citizen",
                createdAt: hoursAgo(120),
            },
            {
                issueId: resolved.id,
                changedBy: admin.id,
                status: "ASSIGNED",
                note: `Assigned to ${officer.name}`,
                createdAt: hoursAgo(110),
            },
            {
                issueId: resolved.id,
                changedBy: officer.id,
                status: "ACKNOWLEDGED",
                note: "Authority accepted the assignment",
                createdAt: hoursAgo(104),
            },
            {
                issueId: resolved.id,
                changedBy: officer.id,
                status: "IN_PROGRESS",
                note: "Replacement fittings collected from the depot",
                createdAt: hoursAgo(40),
            },
            {
                issueId: resolved.id,
                changedBy: officer.id,
                status: "RESOLVED",
                note: "All six lights replaced and tested. Please verify.",
                createdAt: hoursAgo(6),
            },
        ],
    });
    // 4. CLOSED — verified by the citizen with a rating,
    //    so stats, ratings and the leaderboard have data
    const closed = await prisma_1.prisma.issue.create({
        data: {
            title: "Uncollected construction debris blocking half the road",
            description: "A pile of rubble from a private build has been sitting on the public road for two weeks.",
            category: "GARBAGE",
            severity: "MEDIUM",
            status: "CLOSED",
            latitude: 28.6175,
            longitude: 77.2035,
            address: "Nehru Colony Main Road, New Delhi",
            aiConfidence: 0.83,
            wardId: ward7.id,
            departmentId: sanitation.id,
            resolutionImageUrl: photo("spot2solve-debris-proof"),
            createdAt: hoursAgo(260),
        },
    });
    await prisma_1.prisma.complaint.create({
        data: {
            citizenId: citizen.id,
            issueId: closed.id,
            imageUrl: photo("spot2solve-debris-a"),
            photos: [photo("spot2solve-debris-a")],
            description: "A pile of rubble from a private build has been sitting on the public road for two weeks.",
            latitude: 28.6175,
            longitude: 77.2035,
            createdAt: hoursAgo(260),
        },
    });
    await prisma_1.prisma.assignment.create({
        data: {
            issueId: closed.id,
            authorityId: officer.id,
            departmentId: sanitation.id,
            wardId: ward7.id,
            assignedAt: hoursAgo(250),
            acceptedAt: hoursAgo(244),
            completedAt: hoursAgo(200),
        },
    });
    await prisma_1.prisma.statusHistory.createMany({
        data: [
            {
                issueId: closed.id,
                changedBy: citizen.id,
                status: "REPORTED",
                note: "Issue reported by a citizen",
                createdAt: hoursAgo(260),
            },
            {
                issueId: closed.id,
                changedBy: admin.id,
                status: "ASSIGNED",
                note: `Assigned to ${officer.name}`,
                createdAt: hoursAgo(250),
            },
            {
                issueId: closed.id,
                changedBy: officer.id,
                status: "ACKNOWLEDGED",
                note: "Authority accepted the assignment",
                createdAt: hoursAgo(244),
            },
            {
                issueId: closed.id,
                changedBy: officer.id,
                status: "IN_PROGRESS",
                note: "Clearance vehicle scheduled",
                createdAt: hoursAgo(220),
            },
            {
                issueId: closed.id,
                changedBy: officer.id,
                status: "RESOLVED",
                note: "Debris cleared and road swept",
                createdAt: hoursAgo(200),
            },
            {
                issueId: closed.id,
                changedBy: citizen.id,
                status: "CLOSED",
                note: "Citizen verified the resolution",
                createdAt: hoursAgo(196),
            },
        ],
    });
    await prisma_1.prisma.sLA.create({
        data: {
            issueId: closed.id,
            durationMin: 4320,
            deadline: hoursAgo(188),
        },
    });
    await prisma_1.prisma.resolutionVerification.create({
        data: {
            issueId: closed.id,
            citizenId: citizen.id,
            verified: true,
            stars: 5,
            comment: "Cleared the very next morning. Excellent response.",
            createdAt: hoursAgo(196),
        },
    });
    // A few upvotes so the community signals are not empty
    await prisma_1.prisma.upvote.createMany({
        data: [
            { userId: citizen.id, issueId: inProgress.id },
            { userId: officer.id, issueId: reported.id },
            { userId: admin.id, issueId: reported.id },
        ],
    });
    // Opening notifications
    await prisma_1.prisma.notification.createMany({
        data: [
            {
                userId: citizen.id,
                title: "Issue Resolved",
                message: `Your civic issue "${resolved.title}" has been marked as resolved. Please verify whether the issue has actually been fixed.`,
                createdAt: hoursAgo(6),
            },
            {
                userId: citizen.id,
                title: "Progress Update",
                message: `Update on "${inProgress.title}": Base layer laid. Final surfacing scheduled for tomorrow morning.`,
                createdAt: hoursAgo(5),
            },
            {
                userId: officer.id,
                title: "New Issue Assigned",
                message: `A new civic issue "${reported.title}" needs attention in your ward.`,
                createdAt: hoursAgo(7),
            },
        ],
    });
    const counts = {
        users: await prisma_1.prisma.user.count(),
        issues: await prisma_1.prisma.issue.count(),
        complaints: await prisma_1.prisma.complaint.count(),
        departments: await prisma_1.prisma.department.count(),
        wards: await prisma_1.prisma.ward.count(),
    };
    console.log("\nSeed complete:", counts);
    console.log(`
=========================================================
  ACCOUNTS
=========================================================
  ADMIN      ${ADMIN.email}         ${ADMIN.password}
  AUTHORITY  ${AUTHORITY.email}  ${AUTHORITY.password}
  CITIZEN    ${CITIZEN.email}    ${CITIZEN.password}
=========================================================
  Change the admin password after the first login.
`);
}
main()
    .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
