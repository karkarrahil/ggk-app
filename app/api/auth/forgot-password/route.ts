import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { generateToken } from "@/lib/tokens";
import { sendPasswordResetEmail } from "@/lib/authEmails";
import { isMailConfigured } from "@/lib/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const RESET_TTL_MS = 60 * 60 * 1000; // 1h

/** POST /api/auth/forgot-password { email } — email a password reset link. */
export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipLimit = await checkRateLimit(`forgot-password:${ip}`, 5, 60 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").toLowerCase().trim();
  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  const emailLimit = await checkRateLimit(`forgot-password:email:${email}`, 3, 60 * 60 * 1000);

  // Same response regardless of outcome — don't let this endpoint be used
  // to discover which emails have an account.
  const genericOk = NextResponse.json({
    ok: true,
    message: "If that email has an account, we've sent a reset link.",
  });

  if (!emailLimit.allowed) return genericOk;
  if (!isMailConfigured()) return genericOk;

  await dbConnect();
  const user = await User.findOne({ email });
  if (!user) return genericOk;

  const { token, hash } = generateToken();
  user.passwordResetTokenHash = hash;
  user.passwordResetExpires = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  try {
    await sendPasswordResetEmail(user.email, token);
  } catch (err) {
    console.error("Password reset email error:", err);
  }

  return genericOk;
}
