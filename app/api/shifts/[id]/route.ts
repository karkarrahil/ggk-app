import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getUserId } from "@/lib/session";
import Shift from "@/models/Shift";
import { calculateTotalHours } from "@/lib/calculations";
import { ensurePayPeriod } from "@/lib/shiftService";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const date = String(body?.date ?? "").trim();
  const startTime = String(body?.startTime ?? "").trim();
  const endTime = String(body?.endTime ?? "").trim();
  const description = String(body?.description ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }
  const totalHours = calculateTotalHours(startTime, endTime);
  if (totalHours === null) {
    return NextResponse.json({ error: "Invalid start/end time." }, { status: 400 });
  }

  const { id: payPeriodId } = await ensurePayPeriod(userId, date);

  await dbConnect();
  const updated = await Shift.findOneAndUpdate(
    { _id: id, userId },
    { $set: { date, startTime, endTime, totalHours, description, payPeriodId } },
    { new: true }
  );
  if (!updated) {
    return NextResponse.json({ error: "Shift not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await dbConnect();
  const res = await Shift.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) {
    return NextResponse.json({ error: "Shift not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
