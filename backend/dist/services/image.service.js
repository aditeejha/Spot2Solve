"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImage = uploadImage;
exports.uploadAudio = uploadAudio;
const cloudinary_1 = __importDefault(require("../lib/cloudinary"));
async function uploadImage(buffer, folder = "spot2solve/complaints") {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary_1.default.uploader.upload_stream({
            folder,
            resource_type: "image",
        }, (error, result) => {
            if (error || !result) {
                reject(error ?? new Error("Image upload failed"));
                return;
            }
            resolve(result.secure_url);
        });
        uploadStream.end(buffer);
    });
}
// Cloudinary stores audio under the "video" resource type.
async function uploadAudio(buffer, folder = "spot2solve/voice-notes") {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary_1.default.uploader.upload_stream({
            folder,
            resource_type: "video",
        }, (error, result) => {
            if (error || !result) {
                reject(error ?? new Error("Audio upload failed"));
                return;
            }
            resolve(result.secure_url);
        });
        uploadStream.end(buffer);
    });
}
