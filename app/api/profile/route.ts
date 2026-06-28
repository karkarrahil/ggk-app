import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";

const REQUIRED_FIELDS = [
  "fullName",
  "contactNumber",
  "address",
  "postcode",
  "bankBSB",
  "accountNumber",
  "abn",
  "billTo",
] as const;

function serialize(doc: Record<string, unknown> | null) {
  if (!doc) return null;
  return {
    fullName: doc.fullName ?? "",
    contactNumber: doc.contactNumber ?? "",
    address: doc.address ?? "",
    postcode: doc.postcode ?? "",
    bankBSB: doc.bankBSB ?? "",
    accountNumber: doc.accountNumber ?? "",
    abn: doc.abn ?? "",
    billTo: doc.billTo ?? "",
    hourlyRate: doc.hourlyRate ?? null,
  };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const profile = await Profile.findOne({ userId: session.user.id }).lean();
  return NextResponse.json({ profile: serialize(profile as never) });
}

/** Create or update the signed-in user's profile (onboarding + settings). */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const data: Record<string, string> = {};
  for (const field of REQUIRED_FIELDS) {
    const value = String(body?.[field] ?? "").trim();
    if (!value) {
      return NextResponse.json(
        { error: `${field} is required.` },
        { status: 400 }
      );
    }
    data[field] = value;
  }

  // hourlyRate is optional; coerce to number or null.
  let hourlyRate: number | null = null;
  if (body?.hourlyRate !== undefined && body?.hourlyRate !== null && String(body.hourlyRate).trim() !== "") {
    const n = Number(body.hourlyRate);
    if (Number.isNaN(n) || n < 0) {
      return NextResponse.json(
        { error: "Hourly rate must be a positive number." },
        { status: 400 }
      );
    }
    hourlyRate = n;
  }

  try {
    await dbConnect();
    await Profile.findOneAndUpdate(
      { userId: session.user.id },
      { $set: { ...data, hourlyRate, userId: session.user.id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Profile save error:", err);
    return NextResponse.json(
      { error: "Could not save profile. Please try again." },
      { status: 500 }
    );
  }
}
