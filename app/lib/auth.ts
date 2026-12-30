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

/** Seconds until the session cookie expires, for the shell to leave on time. Never proves identity. */
export function sessionSecondsLeft(token: string | undefined) {
    const claims = token ? jwt.decode(token) : null;
    const expires = claims && typeof claims === "object" ? claims.exp : undefined;
    return typeof expires === "number" ? Math.max(0, Math.ceil(expires - Date.now() / 1000)) : null;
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

const resetOptions = { audience: "password-reset" } as const;
// The current hash is part of the key: changing the password invalidates every earlier link without storing them.
const resetSecret = (passwordHash: string) => `${JWT_SECRET}:password-reset:${passwordHash}`;

export function passwordResetToken(user: { id: number; password: string }) {
    return jwt.sign({ userId: user.id }, resetSecret(user.password), { ...resetOptions, algorithm: "HS256", expiresIn: "30m" });
}

/** The account a valid, unused and unexpired link belongs to. */
export async function passwordResetUser(token: unknown) {
    if (typeof token !== "string") return null;
    const claimed = jwt.decode(token);
    const id: unknown = claimed && typeof claimed === "object" ? claimed.userId : null;
    if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
    const user = await prisma.user.findUnique({ where: { id, state: true }, select: { id: true, email: true, password: true } });
    if (!user) return null;
    try { jwt.verify(token, resetSecret(user.password), { ...resetOptions, algorithms: ["HS256"] }); }
    catch { return null; }
    return user;
}
