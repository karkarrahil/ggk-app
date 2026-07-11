import ExcelJS from "exceljs";
import path from "node:path";
import { parseTimeToMinutes } from "@/lib/calculations";
import { formatPeriodSheet, type PayPeriodInfo } from "@/lib/payPeriod";
import type { ProfileInput } from "@/types";

const TEMPLATE_PATH = path.join(process.cwd(), "templates", "invoice-template.xlsx");

// Data region in the template. The header/personal block (rows 1-9), the
// Total Hours row (47, with =SUM(D11:D45)) and the purchases section are static
// and are never rebuilt — we only fill header VALUES and the data rows below.
export const FIRST_DATA_ROW = 11;
export const LAST_DATA_ROW = 45;
export const TOTAL_ROW = 47;

export interface ShiftRow {
  date: string; // yyyy-mm-dd
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  totalHours: number;
  description: string;
}

export interface AssignedRow {
  row: number;
  shift: ShiftRow;
  /** Date is only shown on the first row of each date (matches Excel grouping). */
  showDate: boolean;
}

/**
 * Sorts shifts and assigns each to a template data row, exactly as written
 * into the workbook by buildInvoiceWorkbook. Shared with lib/excelPreview.ts
 * so the on-screen preview and the downloaded file can never disagree about
 * which shift landed on which row.
 */
export function assignInvoiceRows(shifts: ShiftRow[]): AssignedRow[] {
  const sorted = [...shifts].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
  );

  const assigned: AssignedRow[] = [];
  let row = FIRST_DATA_ROW;
  let lastDate = "";
  for (const s of sorted) {
    if (row > LAST_DATA_ROW) break; // template data region is full
    const startMin = parseTimeToMinutes(s.startTime);
    const endMin = parseTimeToMinutes(s.endTime);
    if (startMin === null || endMin === null) continue;

    assigned.push({ row, shift: s, showDate: s.date !== lastDate });
    lastDate = s.date;
    row++;
  }
  return assigned;
}

/** minutes -> Excel day fraction */
function dayFraction(minutes: number): number {
  return minutes / (24 * 60);
}

/**
 * Build the invoice workbook by copying the company template and filling in
 * ONLY the personal-info values and the shift data rows. All fills, fonts,
 * number formats, merges, column widths and the totals formula come from the
 * template and are left untouched.
 */
export async function buildInvoiceWorkbook(
  profile: ProfileInput,
  period: PayPeriodInfo,
  shifts: ShiftRow[]
): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(TEMPLATE_PATH);
  const ws = wb.getWorksheet("Invoice") ?? wb.worksheets[0];

  // --- Header / personal info (preserve each cell's existing style) ---
  ws.getCell("A2").value = `name ${profile.fullName}`;
  ws.getCell("A3").value = `Contact details: ${profile.contactNumber}`;
  ws.getCell("A4").value = `Address: ${profile.address}`;
  ws.getCell("A5").value = `post code: ${profile.postcode}`;
  ws.getCell("A6").value = `Bank details: BSB: ${profile.bankBSB}`;
  ws.getCell("A7").value = `Account number: ${profile.accountNumber}`;
  ws.getCell("A8").value = `ABN: ${profile.abn}`;
  ws.getCell("E2").value = `Pay Period - ${formatPeriodSheet(period)}`;
  ws.getCell("E3").value = period.invoiceNo;
  ws.getCell("E4").value = profile.billTo;

  // Capture the template's data-row styling (row 11) so any rows beyond the
  // pre-styled range get the same look.
  const styleCols = ["A", "B", "C", "D", "E"] as const;
  const templateStyles: Record<string, Partial<ExcelJS.Style>> = {};
  for (const col of styleCols) {
    templateStyles[col] = JSON.parse(
      JSON.stringify(ws.getCell(`${col}${FIRST_DATA_ROW}`).style)
    );
  }

  // Clear the data region (values only; styling stays).
  for (let r = FIRST_DATA_ROW; r <= LAST_DATA_ROW; r++) {
    for (const col of styleCols) ws.getCell(`${col}${r}`).value = null;
  }

  // Write grouped by date (date shown once), sorted by date then start time.
  for (const { row, shift: s, showDate } of assignInvoiceRows(shifts)) {
    for (const col of styleCols) {
      ws.getCell(`${col}${row}`).style = JSON.parse(
        JSON.stringify(templateStyles[col])
      );
    }

    // A: date — only on the first shift of each date (matches Excel grouping).
    if (showDate) {
      const [y, m, d] = s.date.split("-").map(Number);
      ws.getCell(`A${row}`).value = new Date(y, m - 1, d, 12, 0, 0);
    } else {
      ws.getCell(`A${row}`).value = null;
    }

    const startMin = parseTimeToMinutes(s.startTime)!;
    const endMin = parseTimeToMinutes(s.endTime)!;
    ws.getCell(`B${row}`).value = dayFraction(startMin);
    ws.getCell(`C${row}`).value = dayFraction(endMin);

    // D: keep the template's formula for normal shifts; for overnight shifts
    // (end <= start) the formula would go negative, so write the literal.
    if (endMin > startMin) {
      ws.getCell(`D${row}`).value = { formula: `(C${row}-B${row})*24` } as ExcelJS.CellFormulaValue;
    } else {
      ws.getCell(`D${row}`).value = s.totalHours;
    }

    ws.getCell(`E${row}`).value = s.description;
  }

  return wb;
}

const FILE_MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];

/** "2026-06-02" -> "02_jun" */
function slugDate(dateStr: string): string {
  const [, m, d] = dateStr.split("-").map(Number);
  return `${String(d).padStart(2, "0")}_${FILE_MONTHS[m - 1]}`;
}

/**
 * "rahil's_pay_slip_02_jun_to_15_jun.xlsx" — matches the company's own
 * naming convention (first name + possessive + date range).
 */
export function invoiceFileName(profile: ProfileInput, period: PayPeriodInfo): string {
  const firstName = (profile.fullName || "shift").trim().split(/\s+/)[0].toLowerCase();
  const safeName = firstName.replace(/[^a-z0-9]/gi, "") || "shift";
  return `${safeName}'s_pay_slip_${slugDate(period.startDate)}_to_${slugDate(period.endDate)}.xlsx`;
}
