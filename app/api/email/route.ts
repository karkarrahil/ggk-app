import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { getInvoiceData } from "@/lib/invoiceData";
import { buildInvoiceWorkbook, invoiceFileName } from "@/lib/excelTemplate";
import { isMailConfigured, getTransport } from "@/lib/mailer";
import { formatPeriodSheet } from "@/lib/payPeriod";

export const runtime = "nodejs";

/** POST /api/email { index } — email the invoice to the company inbox. */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyEmail = process.env.COMPANY_EMAIL;
  if (!companyEmail) {
    return NextResponse.json(
      { error: "Company email is not configured (COMPANY_EMAIL)." },
      { status: 503 }
    );
  }
  if (!isMailConfigured()) {
    return NextResponse.json(
      { error: "Email sending isn't configured. Add SMTP settings to .env.local." },
      { status: 503 }
    );
  }

  let index: number | undefined;
  try {
    const body = await req.json();
    index = body?.index !== undefined ? Number(body.index) : undefined;
  } catch {
    index = undefined;
  }

  const { data, error } = await getInvoiceData(userId, index);
  if (!data) return NextResponse.json({ error }, { status: 400 });

  if (data.shifts.length === 0) {
    return NextResponse.json(
      { error: "No shifts in this period to send." },
      { status: 400 }
    );
  }

  const wb = await buildInvoiceWorkbook(data.profile, data.period, data.shifts);
  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  const fileName = invoiceFileName(data.profile, data.period);
  const periodLabel = formatPeriodSheet(data.period);

  try {
    const transport = getTransport();
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: companyEmail,
      subject: `Invoice #${data.period.invoiceNo} — ${data.profile.fullName} (${periodLabel})`,
      text:
        `Hi,\n\nPlease find attached invoice #${data.period.invoiceNo} for the pay period ${periodLabel}.\n\n` +
        `Total shifts: ${data.shifts.length}\n\nRegards,\n${data.profile.fullName}`,
      attachments: [
        {
          filename: fileName,
          content: buffer,
          contentType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      ],
    });
    return NextResponse.json({ ok: true, to: companyEmail });
  } catch (err) {
    console.error("Email send error:", err);
    return NextResponse.json(
      { error: "Failed to send email. Check SMTP settings." },
      { status: 500 }
    );
  }
}
