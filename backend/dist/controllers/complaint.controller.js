"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withdrawComplaintController = withdrawComplaintController;
exports.createComplaintController = createComplaintController;
exports.createAnonymousComplaintController = createAnonymousComplaintController;
exports.createFieldReportController = createFieldReportController;
exports.getMyComplaintsController = getMyComplaintsController;
exports.getComplaintByIdController = getComplaintByIdController;
exports.verifyComplaintResolutionController = verifyComplaintResolutionController;
const complaint_service_1 = require("../services/complaint.service");
async function withdrawComplaintController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { id } = req.params;
        await (0, complaint_service_1.withdrawComplaint)(id, req.user.userId);
        return res.status(200).json({
            message: "Complaint withdrawn",
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message === "COMPLAINT_NOT_FOUND") {
                return res.status(404).json({
                    message: "Complaint not found",
                });
            }
            if (error.message === "NOT_WITHDRAWABLE") {
                return res.status(409).json({
                    message: "This complaint can no longer be withdrawn — work on it has already started",
                });
            }
        }
        console.error("Withdraw complaint error:", error);
        return res.status(500).json({
            message: "Something went wrong while withdrawing the complaint",
        });
    }
}
const image_service_1 = require("../services/image.service");
const gemini_service_1 = require("../services/gemini.service");
const complaint_service_2 = require("../services/complaint.service");
function collectReportFiles(req) {
    const files = (req.files || {});
    const images = [
        ...(files.image || []),
        ...(files.images || []),
    ].slice(0, 5);
    return { images, audio: files.audio?.[0] };
}
async function uploadReportMedia(images, audio) {
    const photos = [];
    for (const file of images) {
        photos.push(await (0, image_service_1.uploadImage)(file.buffer));
    }
    let audioUrl;
    if (audio) {
        audioUrl = await (0, image_service_1.uploadAudio)(audio.buffer);
    }
    return { photos, audioUrl };
}
async function createComplaintController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { images, audio } = collectReportFiles(req);
        if (images.length === 0) {
            return res.status(400).json({
                message: "At least one photo is required",
            });
        }
        const { description, latitude, longitude, isEmergency, } = req.body;
        if (latitude === undefined ||
            longitude === undefined) {
            return res.status(400).json({
                message: "Latitude and longitude are required",
            });
        }
        const { photos, audioUrl } = await uploadReportMedia(images, audio);
        let aiResult = {
            title: "Civic Issue",
            category: "OTHER",
            severity: "MEDIUM",
            confidence: 0,
        };
        try {
            aiResult = await (0, gemini_service_1.analyzeCivicIssue)(images[0].buffer, images[0].mimetype, description);
        }
        catch (error) {
            console.error("Gemini analysis failed. Using fallback classification:", error);
        }
        const complaint = await (0, complaint_service_1.createComplaint)({
            citizenId: req.user.userId,
            imageUrl: photos[0],
            photos,
            audioUrl,
            isEmergency: isEmergency === "true",
            description,
            latitude: Number(latitude),
            longitude: Number(longitude),
            title: aiResult.title,
            category: aiResult.category,
            severity: aiResult.severity,
            aiConfidence: aiResult.confidence,
        });
        console.log("STEP 7: Complaint created:", complaint.id);
        return res.status(201).json({
            message: "Complaint submitted successfully",
            complaint,
            ai: aiResult,
        });
    }
    catch (error) {
        console.error("========== CREATE COMPLAINT FAILED ==========");
        console.error(error);
        if (error instanceof Error) {
            console.error("Message:", error.message);
            console.error("Stack:", error.stack);
        }
        console.error("==============================================");
        return res.status(500).json({
            message: "Something went wrong while creating the complaint",
        });
    }
}
async function createAnonymousComplaintController(req, res) {
    try {
        const { images, audio } = collectReportFiles(req);
        if (images.length === 0) {
            return res.status(400).json({
                message: "At least one photo is required",
            });
        }
        const { description, latitude, longitude, isEmergency, } = req.body;
        if (latitude === undefined ||
            longitude === undefined) {
            return res.status(400).json({
                message: "Latitude and longitude are required",
            });
        }
        const { photos, audioUrl } = await uploadReportMedia(images, audio);
        let aiResult = {
            title: "Civic Issue",
            category: "OTHER",
            severity: "MEDIUM",
            confidence: 0,
        };
        try {
            aiResult = await (0, gemini_service_1.analyzeCivicIssue)(images[0].buffer, images[0].mimetype, description);
        }
        catch (error) {
            console.error("Gemini analysis failed. Using fallback classification:", error);
        }
        const complaint = await (0, complaint_service_1.createComplaint)({
            citizenId: null,
            imageUrl: photos[0],
            photos,
            audioUrl,
            isEmergency: isEmergency === "true",
            description,
            latitude: Number(latitude),
            longitude: Number(longitude),
            title: aiResult.title,
            category: aiResult.category,
            severity: aiResult.severity,
            aiConfidence: aiResult.confidence,
        });
        return res.status(201).json({
            message: "Complaint submitted successfully",
            complaint,
            ai: aiResult,
        });
    }
    catch (error) {
        console.error("Create anonymous complaint error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the complaint",
        });
    }
}
async function createFieldReportController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { images } = collectReportFiles(req);
        if (images.length === 0) {
            return res.status(400).json({
                message: "At least one photo is required",
            });
        }
        const { title, category, severity, description, latitude, longitude, } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "A title is required",
            });
        }
        if (latitude === undefined ||
            longitude === undefined) {
            return res.status(400).json({
                message: "Latitude and longitude are required",
            });
        }
        const { photos } = await uploadReportMedia(images);
        const issue = await (0, complaint_service_2.createFieldReport)({
            authorityId: req.user.userId,
            title: title.trim(),
            category: category || "OTHER",
            severity: severity || "MEDIUM",
            description,
            latitude: Number(latitude),
            longitude: Number(longitude),
            imageUrl: photos[0],
            photos,
        });
        return res.status(201).json({
            message: "Field report logged and assigned to you",
            issue,
        });
    }
    catch (error) {
        console.error("Create field report error:", error);
        return res.status(500).json({
            message: "Something went wrong while logging the field report",
        });
    }
}
async function getMyComplaintsController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const complaints = await (0, complaint_service_1.getMyComplaints)(req.user.userId);
        return res.status(200).json({
            complaints,
        });
    }
    catch (error) {
        console.error("Get complaints error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching complaints",
        });
    }
}
async function getComplaintByIdController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({
                message: "Complaint ID is required",
            });
        }
        const complaint = await (0, complaint_service_1.getComplaintById)(id, req.user.userId);
        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found",
            });
        }
        return res.status(200).json({
            complaint,
        });
    }
    catch (error) {
        console.error("Get complaint error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the complaint",
        });
    }
}
async function verifyComplaintResolutionController(req, res) {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }
        const { complaintId } = req.params;
        const { approved, note, stars } = req.body;
        if (!complaintId) {
            return res.status(400).json({
                message: "Complaint ID is required",
            });
        }
        if (typeof approved !== "boolean") {
            return res.status(400).json({
                message: "Approved must be true or false",
            });
        }
        if (stars !== undefined &&
            (!Number.isInteger(stars) ||
                stars < 1 ||
                stars > 5)) {
            return res.status(400).json({
                message: "Rating must be 1 to 5 stars",
            });
        }
        const issue = await (0, complaint_service_1.verifyComplaintResolution)(complaintId, req.user.userId, approved, note, stars);
        return res.status(200).json({
            message: approved
                ? "Complaint resolution verified successfully"
                : "Complaint reopened successfully",
            issue,
        });
    }
    catch (error) {
        if (error instanceof Error) {
            if (error.message ===
                "COMPLAINT_NOT_FOUND") {
                return res.status(404).json({
                    message: "Complaint not found",
                });
            }
            if (error.message ===
                "INVALID_STATUS") {
                return res.status(409).json({
                    message: "Complaint is not ready for verification",
                });
            }
        }
        console.error("Verify complaint resolution error:", error);
        return res.status(500).json({
            message: "Something went wrong while verifying the resolution",
        });
    }
}
