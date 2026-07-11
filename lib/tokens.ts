import crypto from "crypto";

/**
 * Generates a random token to email to the user, plus the sha256 hash of it
 * to store in Mongo. Only the hash is persisted so a database leak alone
 * can't be used to verify emails or reset passwords.
 */
export function generateToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
