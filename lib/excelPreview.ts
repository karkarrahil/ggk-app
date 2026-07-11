import type ExcelJS from "exceljs";
import { formatTime12 } from "@/lib/format";
import {
  buildInvoiceWorkbook,
  assignInvoiceRows,
  FIRST_DATA_ROW,
  LAST_DATA_ROW,
  TOTAL_ROW,
  type ShiftRow,
} from "@/lib/excelTemplate";
import type { PayPeriodInfo } from "@/lib/payPeriod";
import type { ProfileInput } from "@/types";

/**
 * Renders the exact workbook built for download (same buildInvoiceWorkbook
 * call, same styles/merges/column widths from templates/invoice-template.xlsx)
 * into a plain grid of cells the UI can draw as a read-only HTML table — a
 * real preview of the spreadsheet rather than a hand-recreated mockup.
 *
 * ExcelJS never evaluates formulas, so the Total Hrs column (written as
 * formulas for non-overnight shifts, see excelTemplate.ts) and the Total
 * Hours SUM cell have no usable `.result` here — both are recomputed from
 * the same shift data instead of trusted from the cell.
 */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export interface PreviewCellStyle {
  bold: boolean;
  italic: boolean;
  fontFamily: string;
  fontSize: number;
  color: string;
  bg: string | null;
  align: "left" | "center" | "right";
  valign: "top" | "middle" | "bottom";
  wrap: boolean;
  borderTop: string | null;
  borderRight: string | null;
  borderBottom: string | null;
  borderLeft: string | null;
}

export interface PreviewCell {
  text: string;
  rowSpan: number;
  colSpan: number;
  style: PreviewCellStyle;
}

export interface PreviewGrid {
  columnWidthsPx: number[];
  rows: { heightPx: number; cells: (PreviewCell | null)[] }[];
}

// Default Office theme palette — this template only ever uses index 0
// (white) and 1 (black), the rest are filled in defensively in case a
// future template revision uses an accent color.
const THEME_FALLBACK: Record<number, string> = {
  0: "FFFFFFFF",
  1: "FF000000",
  2: "FFEEECE1",
  3: "FF1F497D",
  4: "FF4F81BD",
  5: "FFC0504D",
  6: "FF9BBB59",
  7: "FF8064A2",
  8: "FF4BACC6",
  9: "FFF79646",
  10: "FF0000FF",
  11: "FF800080",
};

function colorToCss(spec?: Partial<ExcelJS.Color>): string | null {
  if (!spec) return null;
  const argb = spec.argb ?? (spec.theme !== undefined ? THEME_FALLBACK[spec.theme] : undefined);
  if (!argb || argb.length < 8) return null;
  return `#${argb.slice(2)}`;
}

function toAlign(h?: string): PreviewCellStyle["align"] {
  if (h === "center" || h === "centerContinuous") return "center";
  if (h === "right") return "right";
  return "left";
}

function toValign(v?: string): PreviewCellStyle["valign"] {
  if (v === "top") return "top";
  if (v === "bottom") return "bottom";
  return "middle";
}

/** Excel column width is in "characters"; ~7px/char plus padding is the standard approximation. */
function widthToPx(charWidth: number): number {
  return Math.round(charWidth * 7 + 5);
}

/** Excel row height is in points; 96/72 converts to CSS px. */
function heightToPx(points: number): number {
  return Math.round(points * (96 / 72));
}

function cellStyle(cell: ExcelJS.Cell): PreviewCellStyle {
  const font = cell.font ?? {};
  const fill = cell.fill;
  const border = cell.border ?? {};
  const bg =
    fill && fill.type === "pattern" && fill.pattern === "solid"
      ? colorToCss(fill.fgColor)
      : null;

  return {
    bold: Boolean(font.bold),
    italic: Boolean(font.italic),
    fontFamily: font.name ?? "Arial",
    fontSize: font.size ?? 11,
    color: colorToCss(font.color) ?? "#000000",
    bg,
    align: toAlign(cell.alignment?.horizontal),
    valign: toValign(cell.alignment?.vertical),
    wrap: Boolean(cell.alignment?.wrapText),
    borderTop: border.top ? colorToCss(border.top.color) ?? "#000000" : null,
    borderRight: border.right ? colorToCss(border.right.color) ?? "#000000" : null,
    borderBottom: border.bottom ? colorToCss(border.bottom.color) ?? "#000000" : null,
    borderLeft: border.left ? colorToCss(border.left.color) ?? "#000000" : null,
  };
}

function parseAddr(addr: string): { row: number; col: number } {
  const m = addr.match(/^([A-Z]+)(\d+)$/);
  if (!m) return { row: 1, col: 1 };
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { row: Number(m[2]), col };
}

const key = (r: number, c: number) => `${r},${c}`;

export async function buildInvoicePreviewGrid(
  profile: ProfileInput,
  period: PayPeriodInfo,
  shifts: ShiftRow[]
): Promise<PreviewGrid> {
  const wb = await buildInvoiceWorkbook(profile, period, shifts);
  const ws = wb.getWorksheet("Invoice") ?? wb.worksheets[0];

  const rowInfo = new Map(assignInvoiceRows(shifts).map((a) => [a.row, a]));
  const grandTotal = shifts.reduce((sum, s) => sum + s.totalHours, 0);

  const dims = ws.dimensions;
  const top = dims.top || 1;
  const left = dims.left || 1;
  const bottom = dims.bottom || TOTAL_ROW;
  const right = dims.right || 5;

  const mergeSpan = new Map<string, { rowSpan: number; colSpan: number }>();
  const mergedAway = new Set<string>();
  for (const range of ws.model.merges ?? []) {
    const [a, b] = range.split(":");
    const start = parseAddr(a);
    const end = parseAddr(b);
    mergeSpan.set(key(start.row, start.col), {
      rowSpan: end.row - start.row + 1,
      colSpan: end.col - start.col + 1,
    });
    for (let r = start.row; r <= end.row; r++) {
      for (let c = start.col; c <= end.col; c++) {
        if (r === start.row && c === start.col) continue;
        mergedAway.add(key(r, c));
      }
    }
  }

  const columnWidthsPx: number[] = [];
  for (let c = left; c <= right; c++) {
    columnWidthsPx.push(widthToPx(ws.getColumn(c).width ?? 8.43));
  }

  function cellText(cell: ExcelJS.Cell, r: number, c: number): string {
    if (r >= FIRST_DATA_ROW && r <= LAST_DATA_ROW && rowInfo.has(r)) {
      const { shift, showDate } = rowInfo.get(r)!;
      if (c === 1) {
        if (!showDate) return "";
        const [, m, d] = shift.date.split("-").map(Number);
        return `${d}-${MONTHS[m - 1]}`;
      }
      if (c === 2) return formatTime12(shift.startTime);
      if (c === 3) return formatTime12(shift.endTime);
      if (c === 4) return shift.totalHours.toFixed(2);
    }
    if (r === TOTAL_ROW && c === 4) return `${grandTotal.toFixed(2)} hr`;

    const v = cell.value;
    if (v === null || v === undefined) return "";
    if (typeof v === "object" && "formula" in v) return ""; // no other formula cells expected
    return cell.text ?? "";
  }

  const rows: PreviewGrid["rows"] = [];
  for (let r = top; r <= bottom; r++) {
    const row = ws.getRow(r);
    const cells: (PreviewCell | null)[] = [];
    for (let c = left; c <= right; c++) {
      if (mergedAway.has(key(r, c))) {
        cells.push(null);
        continue;
      }
      const cell = row.getCell(c);
      const span = mergeSpan.get(key(r, c)) ?? { rowSpan: 1, colSpan: 1 };
      cells.push({
        text: cellText(cell, r, c),
        rowSpan: span.rowSpan,
        colSpan: span.colSpan,
        style: cellStyle(cell),
      });
    }
    rows.push({
      heightPx: heightToPx(row.height ?? ws.properties.defaultRowHeight ?? 15),
      cells,
    });
  }

  return { columnWidthsPx, rows };
}
