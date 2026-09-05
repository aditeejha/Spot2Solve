"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
let transporter = null;
function getTransporter() {
    if (transporter) {
        return transporter;
    }
    const host = process.env.EMAIL_HOST;
    const port = process.env.EMAIL_PORT;
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!host || !port || !user || !pass) {
        return null;
    }
    transporter = nodemailer_1.default.createTransport({
        host,
        port: Number(port),
        secure: Number(port) === 465,
        auth: {
            user,
            pass,
        },
    });
    return transporter;
}
async function sendEmail(to, subject, text) {
    const mailer = getTransporter();
    if (!mailer) {
        console.log(`Email skipped (EMAIL_* env not configured): to=${to} subject="${subject}"`);
        return;
    }
    try {
        await mailer.sendMail({
            from: process.env.EMAIL_FROM ??
                `Spot2Solve <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
        });
    }
    catch (error) {
        console.error("Email send failed:", error);
    }
}
