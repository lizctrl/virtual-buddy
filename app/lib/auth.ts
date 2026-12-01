import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { User } from "../types/types";
import { prisma } from "./db";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is not set");
}
export async function hashPassword(password: string) {
    return await bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string) {
    return await bcrypt.compare(password, hash);
}

export async function generateToken(userId: number) {
    const token = jwt.sign({ userId }, JWT_SECRET as string, {
        expiresIn: "1h",
    });
    return token;
}

export async function verifyToken(token: string): Promise<{ userId: number; }> {
    const decoded = jwt.verify(token, JWT_SECRET as string) as { userId: number };
    return decoded;
}

export async function getCurrentUser(): Promise<User | null> {
    const token = (await cookies()).get("token")?.value;
    if (!token) return null;
    let decoded: { userId: number };
    try { decoded = await verifyToken(token); }
    catch { return null; }
    if (!Number.isInteger(decoded?.userId) || decoded.userId < 1 || decoded.userId > 2_147_483_647) return null;
    // Database outages must reach the API boundary instead of becoming a false 401.
    const user = await prisma.user.findUnique({
        where: { id: decoded.userId, state: true },
        select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
    });
    return user;
}
