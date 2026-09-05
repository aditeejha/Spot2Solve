"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../src/lib/prisma");
async function main() {
    const email = "admin@spot2solve.test";
    const password = "Admin@123";
    const passwordHash = await bcryptjs_1.default.hash(password, 12);
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: { email },
    });
    if (existingUser) {
        const user = await prisma_1.prisma.user.update({
            where: { email },
            data: {
                role: "ADMIN",
                passwordHash,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
            },
        });
        console.log("Admin account ready:");
        console.log(user);
        return;
    }
    const user = await prisma_1.prisma.user.create({
        data: {
            name: "Spot2Solve Admin",
            email,
            passwordHash,
            role: "ADMIN",
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });
    console.log("Admin account created:");
    console.log(user);
}
main()
    .catch((error) => {
    console.error("Failed to create admin:", error);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
