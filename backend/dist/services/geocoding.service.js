"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reverseGeocode = reverseGeocode;
const axios_1 = __importDefault(require("axios"));
async function reverseGeocode(latitude, longitude) {
    try {
        const response = await axios_1.default.get("https://nominatim.openstreetmap.org/reverse", {
            params: {
                lat: latitude,
                lon: longitude,
                format: "json",
            },
            headers: {
                "User-Agent": "Spot2Solve/1.0",
            },
        });
        return response.data.display_name ?? null;
    }
    catch (error) {
        console.error("Reverse geocoding failed:", error);
        return null;
    }
}
