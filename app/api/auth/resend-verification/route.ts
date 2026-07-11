import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { generateToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/authEmails";
import { isMailConfigured } from "@/lib/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

/** POST /api/auth/resend-verification { email } — re-send the verify link. */
export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipLimit = await checkRateLimit(`resend-verification:${ip}`, 5, 60 * 60 * 1000);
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

  const emailLimit = await checkRateLimit(`resend-verification:email:${email}`, 3, 60 * 60 * 1000);

  // Always return a generic success message, whether or not the account
  // exists or is already verified — avoids leaking which emails are registered.
  const genericOk = NextResponse.json({
    ok: true,
    message: "If that account needs verifying, we've sent a new link.",
  });

  if (!emailLimit.allowed) return genericOk;
  if (!isMailConfigured()) return genericOk;

  await dbConnect();
  const user = await User.findOne({ email });
  if (!user || user.emailVerified) return genericOk;

  const { token, hash } = generateToken();
  user.emailVerificationTokenHash = hash;
  user.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS);
  await user.save();

  try {
    await sendVerificationEmail(user.email, token);
  } catch (err) {
    console.error("Resend verification email error:", err);
  }

  return genericOk;
}
