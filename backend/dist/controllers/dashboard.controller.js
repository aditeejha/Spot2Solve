"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicStatsController = getPublicStatsController;
exports.getMyBadgesController = getMyBadgesController;
exports.getChronicIssuesController = getChronicIssuesController;
exports.getMyImpactController = getMyImpactController;
exports.getMyPerformanceController = getMyPerformanceController;
exports.getAuditLogController = getAuditLogController;
exports.getDashboardStatsController = getDashboardStatsController;
exports.getAnalyticsController = getAnalyticsController;
exports.getLeaderboardController = getLeaderboardController;
exports.exportIssuesCSVController = exportIssuesCSVController;
const dashboard_service_1 = require("../services/dashboard.service");
async function getPublicStatsController(_req, res) {
    try {
        const stats = await (0, dashboard_service_1.getPublicStats)();
        return res.status(200).json({ stats });
    }
    catch (error) {
        console.error("Get public stats error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching stats",
        });
    }
}
async function getMyBadgesController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const badges = await (0, dashboard_service_1.getMyBadges)(req.user.userId);
        return res.status(200).json({ badges });
    }
    catch (error) {
        console.error("Get badges error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching badges",
        });
    }
}
async function getChronicIssuesController(_req, res) {
    try {
        const issues = await (0, dashboard_service_1.getChronicIssues)();
        return res.status(200).json({ issues });
    }
    catch (error) {
        console.error("Get chronic issues error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching chronic issues",
        });
    }
}
async function getMyImpactController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const impact = await (0, dashboard_service_1.getMyImpact)(req.user.userId);
        return res.status(200).json({ impact });
    }
    catch (error) {
        console.error("Get my impact error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching your impact",
        });
    }
}
async function getMyPerformanceController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const performance = await (0, dashboard_service_1.getMyPerformance)(req.user.userId);
        return res.status(200).json({ performance });
    }
    catch (error) {
        console.error("Get performance error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching your performance",
        });
    }
}
async function getAuditLogController(req, res) {
    try {
        const limit = Number(req.query.limit) || 100;
        const offset = Number(req.query.offset) || 0;
        const audit = await (0, dashboard_service_1.getAuditLog)(limit, offset);
        return res.status(200).json(audit);
    }
    catch (error) {
        console.error("Get audit log error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the audit log",
        });
    }
}
async function getDashboardStatsController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const stats = await (0, dashboard_service_1.getDashboardStats)();
        return res.status(200).json({
            stats,
        });
    }
    catch (error) {
        console.error("Get dashboard stats error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching dashboard statistics",
        });
    }
}
async function getAnalyticsController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const analytics = await (0, dashboard_service_1.getAnalytics)();
        return res.status(200).json({
            analytics,
        });
    }
    catch (error) {
        console.error("Get analytics error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching analytics",
        });
    }
}
async function getLeaderboardController(_req, res) {
    try {
        const leaderboard = await (0, dashboard_service_1.getLeaderboard)();
        return res.status(200).json({
            leaderboard,
        });
    }
    catch (error) {
        console.error("Get leaderboard error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the leaderboard",
        });
    }
}
async function exportIssuesCSVController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const csv = await (0, dashboard_service_1.getIssuesCSV)();
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="spot2solve-issues-${new Date().toISOString().slice(0, 10)}.csv"`);
        return res.status(200).send(csv);
    }
    catch (error) {
        console.error("Export issues CSV error:", error);
        return res.status(500).json({
            message: "Something went wrong while exporting issues",
        });
    }
}
