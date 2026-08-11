"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { IconMail, IconDownload } from "@/components/app/icons";
import { formatHours } from "@/lib/format";
import type { PreviewGrid } from "@/lib/excelPreview";

interface PreviewResponse {
  period: { startDate: string; endDate: string; invoiceNo: number; index: number };
  shiftsCount: number;
  totalHours: number;
  grid: PreviewGrid;
}

async function jsonFetch(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

/** Read-only render of the real invoice spreadsheet — same cells, styles,
 * merges and column widths as the .xlsx the "Download Excel" button
 * produces, so this is a genuine preview rather than a hand-built mockup. */
function SheetTable({ grid }: { grid: PreviewGrid }) {
  const totalWidth = grid.columnWidthsPx.reduce((a, b) => a + b, 0);
  return (
    <table
      className="select-text border-collapse"
      style={{ width: totalWidth, tableLayout: "fixed" }}
    >
      <colgroup>
        {grid.columnWidthsPx.map((w, i) => (
          <col key={i} style={{ width: w }} />
        ))}
      </colgroup>
      <tbody>
        {grid.rows.map((row, ri) => (
          <tr key={ri} style={{ height: row.heightPx }}>
            {row.cells.map((cell, ci) => {
              if (cell === null) return null;
              const s = cell.style;
              return (
                <td
                  key={ci}
                  rowSpan={cell.rowSpan}
                  colSpan={cell.colSpan}
                  className="overflow-hidden px-1.5 py-0.5 text-[11px] leading-tight"
                  style={{
                    backgroundColor: s.bg ?? undefined,
                    color: s.color,
                    fontWeight: s.bold ? 700 : 400,
                    fontStyle: s.italic ? "italic" : "normal",
                    fontFamily: `"${s.fontFamily}", Arial, sans-serif`,
                    fontSize: `${s.fontSize}pt`,
                    textAlign: s.align,
                    verticalAlign: s.valign,
                    borderTop: s.borderTop ? `1px solid ${s.borderTop}` : undefined,
                    borderRight: s.borderRight ? `1px solid ${s.borderRight}` : undefined,
                    borderBottom: s.borderBottom ? `1px solid ${s.borderBottom}` : undefined,
                    borderLeft: s.borderLeft ? `1px solid ${s.borderLeft}` : undefined,
                    whiteSpace: s.wrap ? "pre-wrap" : "nowrap",
                    textOverflow: s.wrap ? undefined : "ellipsis",
                  }}
                >
                  {cell.text}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Mimics the spreadsheet grid's column rhythm while /api/invoice-preview loads. */
function SheetSkeleton() {
  const cols = [180, 90, 90, 90, 420];
  return (
    <div className="min-w-[870px] space-y-1">
      <Skeleton className="h-9 w-full" />
      <div className="flex gap-1">
        {cols.map((w, i) => (
          <Skeleton key={i} className="h-7" style={{ width: w }} />
        ))}
      </div>
      {Array.from({ length: 10 }).map((_, r) => (
        <div key={r} className="flex gap-1">
          {cols.map((w, i) => (
            <Skeleton key={i} className="h-5" style={{ width: w }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function InvoicePreview({ currentIndex }: { currentIndex: number }) {
  const [index, setIndex] = useState(currentIndex);
  const [emailing, setEmailing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { data, isLoading } = useQuery<PreviewResponse>({
    queryKey: ["invoice-preview", index],
    queryFn: () => jsonFetch(`/api/invoice-preview?index=${index}`),
  });

  async function sendEmail() {
    setShowConfirm(false);
    setEmailing(true);
    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ index }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to send");
      toast.success(`Invoice emailed to ${json.to}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setEmailing(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-extrabold tracking-[-0.3px] text-ggk-ink">
            Invoice preview
          </h1>
          <p className="mt-1.5 text-sm text-ggk-muted">
            The exact spreadsheet you&apos;d download — read only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIndex((i) => i - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted hover:border-ggk-blue hover:text-ggk-blue"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => Math.min(currentIndex, i + 1))}
              disabled={index === currentIndex}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted enabled:hover:border-ggk-blue enabled:hover:text-ggk-blue disabled:opacity-40"
            >
              ›
            </button>
          </div>
          <Button
            variant="outline"
            onClick={() => setShowConfirm(true)}
            disabled={emailing || !data || data.shiftsCount === 0}
          >
            <IconMail className="h-4 w-4" /> Email to company
          </Button>
          <a
            href={`/api/export?index=${index}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ggk-blue px-3 text-sm font-medium text-white hover:bg-ggk-blue/90"
          >
            <IconDownload className="h-4 w-4" /> Download Excel
          </a>
        </div>
      </div>

      {/* Real spreadsheet, read only */}
      <div className="mt-4 overflow-auto rounded-[14px] border border-ggk-line bg-[#f3f3f3] p-[18px]">
        {isLoading && <SheetSkeleton />}
        {!isLoading && data && <SheetTable grid={data.grid} />}
      </div>

      {/* Email confirm dialog */}
      {showConfirm && data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-[14px] bg-white p-5 shadow-xl">
            <h2 className="text-base font-extrabold text-ggk-ink">
              Email invoice to company?
            </h2>
            <p className="mt-2 text-sm text-ggk-muted">
              Invoice #{data.period.invoiceNo} ({data.shiftsCount} shift
              {data.shiftsCount === 1 ? "" : "s"}, {formatHours(data.totalHours)}h)
              will be sent to your company&apos;s inbox as an Excel attachment.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowConfirm(false)}>
                Cancel
              </Button>
              <Button onClick={sendEmail}>Send invoice</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
