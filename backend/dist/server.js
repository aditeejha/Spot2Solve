"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const prisma_1 = require("./lib/prisma");
const sla_job_1 = require("./jobs/sla.job");
const geocoding_service_1 = require("./services/geocoding.service");
const auth_service_1 = require("./services/auth.service");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const complaint_routes_1 = __importDefault(require("./routes/complaint.routes"));
const issue_routes_1 = __importDefault(require("./routes/issue.routes"));
const upvote_routes_1 = __importDefault(require("./routes/upvote.routes"));
const assignment_routes_1 = __importDefault(require("./routes/assignment.routes"));
const organization_routes_1 = __importDefault(require("./routes/organization.routes"));
const sla_routes_1 = __importDefault(require("./routes/sla.routes"));
const dashboard_routes_1 = __importDefault(require("./routes/dashboard.routes"));
const notification_routes_1 = __importDefault(require("./routes/notification.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const auth_middleware_1 = require("./middleware/auth.middleware");
const app = (0, express_1.default)();
const PORT = Number(process.env.PORT ?? 5000);
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// ─────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────
app.use("/api/auth", auth_routes_1.default);
app.use("/api/complaints", complaint_routes_1.default);
app.use("/api/issues", issue_routes_1.default);
app.use("/api/issues", upvote_routes_1.default);
app.use("/api/assignments", assignment_routes_1.default);
app.use("/api/organization", organization_routes_1.default);
app.use("/api/sla", sla_routes_1.default);
app.use("/api/dashboard", dashboard_routes_1.default);
app.use("/api/notifications", notification_routes_1.default);
app.use("/api/users", user_routes_1.default);
// ─────────────────────────────────────────────
// REVERSE GEOCODING
// ─────────────────────────────────────────────
app.get("/api/geocode", async (req, res) => {
    const latitude = Number(req.query.lat);
    const longitude = Number(req.query.lng);
    if (!Number.isFinite(latitude) ||
        !Number.isFinite(longitude)) {
        return res.status(400).json({
            message: "Valid lat and lng are required",
        });
    }
    const address = await (0, geocoding_service_1.reverseGeocode)(latitude, longitude);
    return res.json({
        address,
    });
});
// ─────────────────────────────────────────────
// SHARE PAGE — OG tags for link previews
// ─────────────────────────────────────────────
app.get("/share/issue/:id", async (req, res) => {
    const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
    const target = `${frontendUrl}/issues/${req.params.id}`;
    try {
        const issue = await prisma_1.prisma.issue.findUnique({
            where: {
                id: req.params.id,
            },
            include: {
                complaints: {
                    orderBy: {
                        createdAt: "asc",
                    },
                    take: 1,
                    select: {
                        imageUrl: true,
                    },
                },
                ward: true,
            },
        });
        if (!issue) {
            return res.redirect(target);
        }
        const esc = (text) => text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const title = esc(issue.title);
        const description = esc(`${issue.category.replace(/_/g, " ")} · ${issue.status.replace(/_/g, " ")}${issue.ward ? ` · ${issue.ward.name}` : ""} — reported on Spot2Solve. Upvote it to raise its priority.`);
        const image = issue.complaints[0]?.imageUrl ?? "";
        return res.send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title} — Spot2Solve</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Spot2Solve">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ""}
<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
</head>
<body>
<p>Redirecting to <a href="${esc(target)}">Spot2Solve</a>…</p>
</body>
</html>`);
    }
    catch (error) {
        console.error("Share page error:", error);
        return res.redirect(target);
    }
});
// ─────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────
app.get("/", (_req, res) => {
    res.json({
        message: "Spot2Solve backend is running",
    });
});
app.get("/api/health/db", async (_req, res) => {
    try {
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        res.json({
            status: "ok",
            database: "connected",
        });
    }
    catch (error) {
        console.error("Database connection failed:", error);
        res.status(500).json({
            status: "error",
            database: "disconnected",
        });
    }
});
// ─────────────────────────────────────────────
// CURRENT USER
// ─────────────────────────────────────────────
app.get("/api/auth/me", auth_middleware_1.authenticate, async (req, res) => {
    try {
        const user = await prisma_1.prisma.user.findUnique({
            where: {
                id: req.user.userId,
            },
            select: auth_service_1.PROFILE_SELECT,
        });
        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }
        return res.json({
            user,
        });
    }
    catch (error) {
        console.error("Fetch user error:", error);
        return res.status(500).json({
            message: "Something went wrong",
        });
    }
});
(0, sla_job_1.startSLABreachJob)();
// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`Spot2Solve backend running on http://localhost:${PORT}`);
});
