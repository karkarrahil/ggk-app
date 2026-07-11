import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { hashToken } from "@/lib/tokens";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

/** POST /api/auth/verify-email { token } — confirm a registration email. */
export async function POST(req: Request) {
  const ip = getClientIp(req);
  const { allowed, retryAfterSec } = await checkRateLimit(
    `verify-email:${ip}`,
    20,
    60 * 60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }

  let token: string;
  try {
    const body = await req.json();
    token = String(body?.token ?? "").trim();
  } catch {
    token = "";
  }
  if (!token) {
    return NextResponse.json({ error: "Missing token." }, { status: 400 });
  }

  await dbConnect();

  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  });

  if (!user) {
    return NextResponse.json(
      { error: "This verification link is invalid or has expired." },
      { status: 400 }
    );
  }

  user.emailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();

  return NextResponse.json({ ok: true });
}
