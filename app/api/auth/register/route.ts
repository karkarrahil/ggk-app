import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { generateToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/authEmails";
import { isMailConfigured } from "@/lib/mailer";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { allowed, retryAfterSec } = await checkRateLimit(
      `register:${ip}`,
      5,
      60 * 60 * 1000 // 5 attempts / hour / IP
    );
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }

    const body = await req.json();
    const email = String(body?.email ?? "")
      .toLowerCase()
      .trim();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    await dbConnect();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const mailConfigured = isMailConfigured();
    const { token, hash } = generateToken();

    const user = await User.create({
      email,
      passwordHash,
      // Without SMTP configured there's no way to deliver a verification
      // link, so don't lock the account out of signing in.
      emailVerified: !mailConfigured,
      emailVerificationTokenHash: mailConfigured ? hash : null,
      emailVerificationExpires: mailConfigured
        ? new Date(Date.now() + VERIFICATION_TTL_MS)
        : null,
    });

    if (mailConfigured) {
      try {
        await sendVerificationEmail(user.email, token);
      } catch (err) {
        console.error("Verification email send error:", err);
      }
    }

    return NextResponse.json(
      { ok: true, verificationRequired: mailConfigured },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
