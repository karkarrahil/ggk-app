import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getUserId } from "@/lib/session";
import Shift from "@/models/Shift";
import { calculateTotalHours } from "@/lib/calculations";
import { ensurePayPeriod } from "@/lib/shiftService";
import { getPayPeriodForDate, getPayPeriodByIndex } from "@/lib/payPeriod";

function serializeShift(s: Record<string, unknown>) {
  return {
    _id: String(s._id),
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    totalHours: s.totalHours,
    description: s.description ?? "",
    payPeriodId: s.payPeriodId ? String(s.payPeriodId) : null,
    createdAt: s.createdAt,
  };
}

/**
 * GET /api/shifts            -> shifts in the CURRENT pay period
 * GET /api/shifts?index=N    -> shifts in the period at index N
 * GET /api/shifts?all=1      -> all shifts (used for site autocomplete)
 */
export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const url = new URL(req.url);

  if (url.searchParams.get("all") === "1") {
    const shifts = await Shift.find({ userId }).sort({ date: -1 }).lean();
    return NextResponse.json({ shifts: shifts.map(serializeShift) });
  }

  const indexParam = url.searchParams.get("index");
  const period =
    indexParam !== null
      ? getPayPeriodByIndex(Number(indexParam))
      : getPayPeriodForDate(new Date().toISOString().slice(0, 10));

  const shifts = await Shift.find({
    userId,
    date: { $gte: period.startDate, $lte: period.endDate },
  })
    .sort({ date: 1, startTime: 1 })
    .lean();

  return NextResponse.json({
    period,
    shifts: shifts.map(serializeShift),
  });
}

/** POST /api/shifts — create a shift (single object or { shifts: [...] } for bulk). */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const items = Array.isArray((body as { shifts?: unknown[] })?.shifts)
    ? (body as { shifts: unknown[] }).shifts
    : [body];

  const toInsert: Record<string, unknown>[] = [];
  for (const raw of items) {
    const item = raw as Record<string, unknown>;
    const date = String(item?.date ?? "").trim();
    const startTime = String(item?.startTime ?? "").trim();
    const endTime = String(item?.endTime ?? "").trim();
    const description = String(item?.description ?? "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: `Invalid date "${date}". Expected yyyy-mm-dd.` },
        { status: 400 }
      );
    }
    const totalHours = calculateTotalHours(startTime, endTime);
    if (totalHours === null) {
      return NextResponse.json(
        { error: `Invalid start/end time for ${date}.` },
        { status: 400 }
      );
    }

    const { id: payPeriodId } = await ensurePayPeriod(userId, date);
    toInsert.push({
      userId,
      date,
      startTime,
      endTime,
      totalHours,
      description,
      payPeriodId,
    });
  }

  await dbConnect();
  const created = await Shift.insertMany(toInsert);
  return NextResponse.json(
    { ok: true, count: created.length },
    { status: 201 }
  );
}
