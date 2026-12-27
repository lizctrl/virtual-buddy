import { createHash, randomBytes } from "node:crypto";

/** The link is the only credential a calendar app can send, so it must be unguessable. */
export const newFeedToken = () => randomBytes(32).toString("base64url");
export const validFeedToken = (token: string) => /^[\w-]{43}$/.test(token);
/** Only the hash is stored: reading the database does not reveal working links. */
export const feedTokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
