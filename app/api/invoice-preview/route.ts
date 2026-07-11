import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { getInvoiceData } from "@/lib/invoiceData";
import { buildInvoicePreviewGrid } from "@/lib/excelPreview";

export const runtime = "nodejs";

/** GET /api/invoice-preview?index=N — the invoice as a read-only spreadsheet grid. */
export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const indexParam = url.searchParams.get("index");
  const index = indexParam !== null ? Number(indexParam) : undefined;

  const { data, error } = await getInvoiceData(userId, index);
  if (!data) return NextResponse.json({ error }, { status: 400 });

  const grid = await buildInvoicePreviewGrid(data.profile, data.period, data.shifts);
  const totalHours = data.shifts.reduce((sum, s) => sum + s.totalHours, 0);

  return NextResponse.json({
    period: data.period,
    shiftsCount: data.shifts.length,
    totalHours,
    grid,
  });
}
