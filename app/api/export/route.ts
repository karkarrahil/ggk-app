import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { getInvoiceData } from "@/lib/invoiceData";
import { buildInvoiceWorkbook, invoiceFileName } from "@/lib/excelTemplate";

export const runtime = "nodejs";

/** GET /api/export?index=N — download the period's invoice as .xlsx */
export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const indexParam = url.searchParams.get("index");
  const index = indexParam !== null ? Number(indexParam) : undefined;

  const { data, error } = await getInvoiceData(userId, index);
  if (!data) return NextResponse.json({ error }, { status: 400 });

  const wb = await buildInvoiceWorkbook(data.profile, data.period, data.shifts);
  const buffer = await wb.xlsx.writeBuffer();

  return new NextResponse(buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${invoiceFileName(data.profile, data.period)}"`,
      "Cache-Control": "no-store",
    },
  });
}
