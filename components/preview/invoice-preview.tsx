"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IconMail, IconDownload } from "@/components/app/icons";
import { formatTime12, formatHours } from "@/lib/format";
import type { Shift, ProfileInput } from "@/types";

interface ShiftsResponse {
  period: { startDate: string; endDate: string; invoiceNo: number; index: number };
  shifts: Shift[];
}

async function jsonFetch(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dCell(dateStr: string) {
  const [, m, d] = dateStr.split("-").map(Number);
  return `${d}-${MONTHS[m - 1]}`;
}
function periodSheet(start: string, end: string) {
  const f = (s: string) => {
    const [, m, d] = s.split("-").map(Number);
    return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]}`;
  };
  return `${f(start)} to ${f(end)}`;
}

export function InvoicePreview({
  currentIndex,
  profile,
}: {
  currentIndex: number;
  profile: ProfileInput;
}) {
  const [index, setIndex] = useState(currentIndex);
  const [emailing, setEmailing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { data, isLoading } = useQuery<ShiftsResponse>({
    queryKey: ["shifts", "period", index],
    queryFn: () => jsonFetch(`/api/shifts?index=${index}`),
  });

  const shifts = data?.shifts ?? [];
  const period = data?.period;
  const totalHours = shifts.reduce((s, x) => s + (x.totalHours || 0), 0);

  // Rows grouped by date; the date cell is shown only on the first row of a day.
  const rows = useMemo(() => {
    let last = "";
    return shifts.map((s) => {
      const showDate = s.date !== last;
      last = s.date;
      return { ...s, dateCell: showDate ? dCell(s.date) : "" };
    });
  }, [shifts]);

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
            Matches your company&apos;s spreadsheet format exactly.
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
            disabled={emailing || shifts.length === 0}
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

      {/* Spreadsheet-styled preview */}
      <div className="mt-4 overflow-auto rounded-[14px] border border-ggk-line bg-white p-[18px]">
        <div className="min-w-[680px] border border-[#C4CEDF] font-sans">
          <div className="border-b border-[#C4CEDF] bg-[#EAF0FA] p-2.5 text-center text-lg font-extrabold tracking-[3px] text-[#1B2B44]">
            TAX INVOICE
          </div>
          <div className="grid grid-cols-[1.3fr_1fr] border-b border-[#C4CEDF]">
            <div className="border-r border-[#C4CEDF] px-3.5 py-3 text-[12.5px] leading-[1.9] text-[#22324D]">
              <div><b>name</b> {profile.fullName}</div>
              <div>Contact details: {profile.contactNumber}</div>
              <div>Address: {profile.address}</div>
              <div>post code: {profile.postcode}</div>
              <div>Bank details: BSB: {profile.bankBSB}</div>
              <div>Account number: {profile.accountNumber}</div>
              <div>ABN: {profile.abn}</div>
            </div>
            <div className="px-3.5 py-3 text-[12.5px] leading-[1.9] text-[#22324D]">
              <div>DATE:</div>
              <div>Pay Period - {period ? periodSheet(period.startDate, period.endDate) : "…"}</div>
              <div>
                INVOICE No :{" "}
                <b className="font-mono">{period?.invoiceNo ?? ""}</b>
              </div>
              <div>BILL TO: <b>{profile.billTo}</b></div>
            </div>
          </div>

          {/* Table header */}
          <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_2.2fr] bg-[#DCE6F5] text-xs font-extrabold text-[#1B2B44]">
            <div className="border-r border-[#C4CEDF] px-2.5 py-2">Site/Date</div>
            <div className="border-r border-[#C4CEDF] px-2.5 py-2">Start Time</div>
            <div className="border-r border-[#C4CEDF] px-2.5 py-2">End Time</div>
            <div className="border-r border-[#C4CEDF] px-2.5 py-2">Total Hrs</div>
            <div className="px-2.5 py-2">Description</div>
          </div>

          {/* Data rows */}
          {isLoading && (
            <div className="px-2.5 py-6 text-center text-xs text-[#6B7890]">Loading…</div>
          )}
          {!isLoading && rows.length === 0 && (
            <div className="px-2.5 py-6 text-center text-xs text-[#6B7890]">
              No shifts in this period.
            </div>
          )}
          {rows.map((r) => (
            <div
              key={r._id}
              className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_2.2fr] border-t border-[#DDE4EF] text-xs text-[#22324D]"
            >
              <div className="border-r border-[#DDE4EF] px-2.5 py-1.5 font-mono">{r.dateCell}</div>
              <div className="border-r border-[#DDE4EF] px-2.5 py-1.5 font-mono">{formatTime12(r.startTime)}</div>
              <div className="border-r border-[#DDE4EF] px-2.5 py-1.5 font-mono">{formatTime12(r.endTime)}</div>
              <div className="border-r border-[#DDE4EF] px-2.5 py-1.5 font-mono">{r.totalHours.toFixed(2)}</div>
              <div className="px-2.5 py-1.5">{r.description}</div>
            </div>
          ))}

          {/* Total row */}
          <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_2.2fr] border-t-2 border-[#C4CEDF] bg-[#F2F6FC] text-[12.5px] font-extrabold text-[#1B2B44]">
            <div className="border-r border-[#DDE4EF] px-2.5 py-2">Total Hours</div>
            <div className="border-r border-[#DDE4EF] px-2.5 py-2" />
            <div className="border-r border-[#DDE4EF] px-2.5 py-2" />
            <div className="border-r border-[#DDE4EF] px-2.5 py-2 font-mono">
              {formatHours(totalHours)} hr
            </div>
            <div className="px-2.5 py-2" />
          </div>

          {/* Purchases section (static, matches template) */}
          <div className="grid grid-cols-[2fr_0.8fr_0.8fr_1.6fr] border-t border-[#C4CEDF] bg-[#EEF2F8] text-[11.5px] font-bold text-[#3A4D6B]">
            <div className="border-r border-[#DDE4EF] px-2.5 py-2">
              Purchase if any - Purpose or type of receipt
            </div>
            <div className="border-r border-[#DDE4EF] px-2.5 py-2">Date</div>
            <div className="border-r border-[#DDE4EF] px-2.5 py-2">Amount</div>
            <div className="px-2.5 py-2">Description if any</div>
          </div>
        </div>
      </div>

      {/* Email confirm dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-[14px] bg-white p-5 shadow-xl">
            <h2 className="text-base font-extrabold text-ggk-ink">
              Email invoice to company?
            </h2>
            <p className="mt-2 text-sm text-ggk-muted">
              Invoice #{period?.invoiceNo} ({shifts.length} shift
              {shifts.length === 1 ? "" : "s"}, {formatHours(totalHours)}h) will be
              sent to your company&apos;s inbox as an Excel attachment.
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
