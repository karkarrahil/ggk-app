"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { IconPlus } from "@/components/app/icons";
import { describeDate, formatHours } from "@/lib/format";
import type { Shift } from "@/types";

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
function fmtShort(d: string) {
  const [, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[m - 1]}`;
}

function eachDay(start: string, end: string): string[] {
  const out: string[] = [];
  const s = new Date(start + "T00:00:00Z");
  const e = new Date(end + "T00:00:00Z");
  for (let t = s.getTime(); t <= e.getTime(); t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

export function DashboardView({
  currentIndex,
  greetName,
  hourlyRate,
}: {
  currentIndex: number;
  greetName: string;
  hourlyRate: number | null;
}) {
  const [index, setIndex] = useState(currentIndex);
  const viewingCurrent = index === currentIndex;

  const { data, isLoading } = useQuery<ShiftsResponse>({
    queryKey: ["shifts", "period", index],
    queryFn: () => jsonFetch(`/api/shifts?index=${index}`),
  });

  const shifts = data?.shifts ?? [];
  const period = data?.period;

  const totalHours = shifts.reduce((s, x) => s + (x.totalHours || 0), 0);
  const daysWorked = new Set(shifts.map((s) => s.date)).size;
  const avgShift = shifts.length ? totalHours / shifts.length : 0;
  const estPay = hourlyRate ? totalHours * hourlyRate : null;

  const chartData = useMemo(() => {
    if (!period) return [];
    const byDay = new Map<string, number>();
    for (const s of shifts) byDay.set(s.date, (byDay.get(s.date) ?? 0) + s.totalHours);
    return eachDay(period.startDate, period.endDate).map((d) => ({
      day: String(Number(d.split("-")[2])),
      date: d,
      hours: Math.round((byDay.get(d) ?? 0) * 100) / 100,
    }));
  }, [shifts, period]);

  const recent = useMemo(
    () =>
      [...shifts]
        .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))
        .slice(0, 5),
    [shifts]
  );

  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-extrabold tracking-[-0.3px] text-ggk-ink">
            Hi {greetName}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                title="Previous period"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted hover:border-ggk-blue hover:text-ggk-blue"
              >
                ‹
              </button>
              <div className="min-w-[140px] text-center">
                {period ? (
                  <div className="text-[13.5px] font-extrabold text-ggk-ink">
                    {fmtShort(period.startDate)} – {fmtShort(period.endDate)}
                  </div>
                ) : (
                  <Skeleton className="mx-auto h-4 w-24" />
                )}
              </div>
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(currentIndex, i + 1))}
                disabled={viewingCurrent}
                title="Next period"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted enabled:hover:border-ggk-blue enabled:hover:text-ggk-blue disabled:opacity-40"
              >
                ›
              </button>
            </div>
            {period && (
              <span className="rounded-md bg-[#EEF1F7] px-2 py-1 font-mono text-[11.5px] text-ggk-muted">
                INV #{period.invoiceNo}
              </span>
            )}
            {viewingCurrent ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EC] px-2.5 py-1 text-[11.5px] font-bold text-ggk-green">
                <span className="h-1.5 w-1.5 rounded-full bg-ggk-green" />
                Ready to submit
              </span>
            ) : (
              <span className="rounded-full bg-[#EEF1F7] px-2.5 py-1 text-[11.5px] font-bold text-[#6B7890]">
                Past period · read-only
              </span>
            )}
          </div>
        </div>
        <Link href="/shifts" className={cn(buttonVariants())}>
          <IconPlus className="h-4 w-4" /> Add shift
        </Link>
      </div>

      {/* Stat cards */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard loading={isLoading} label="Total hours" value={formatHours(totalHours)} hint="this period" />
        <StatCard loading={isLoading} label="Shifts" value={String(shifts.length)} hint={`${daysWorked} days worked`} />
        <StatCard loading={isLoading} label="Avg / shift" value={shifts.length ? avgShift.toFixed(1) : "0"} hint="hours" />
        {isLoading ? (
          <StatCard loading label="Est. earnings" value="" hint="" />
        ) : estPay !== null ? (
          <StatCard label="Est. earnings" value={`$${estPay.toFixed(2)}`} hint={`@ $${hourlyRate}/hr`} />
        ) : (
          <div className="rounded-[14px] border border-ggk-line bg-ggk-card p-4">
            <div className="text-[12.5px] font-semibold text-ggk-muted">Est. earnings</div>
            <Link href="/settings" className="mt-2 block text-[13px] font-bold text-ggk-blue">
              Set hourly rate →
            </Link>
            <div className="mt-1 text-[11.5px] text-ggk-faint">to see pay estimates</div>
          </div>
        )}
      </div>

      {/* Chart */}
      <div className="mt-4 rounded-[14px] border border-ggk-line bg-ggk-card p-5">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-extrabold text-ggk-ink">Daily hours</div>
          <div className="text-xs text-ggk-faint">
            {period ? `${fmtShort(period.startDate)} – ${fmtShort(period.endDate)}` : ""}
          </div>
        </div>
        <div className="mt-4 h-[180px]">
          {isLoading && <ChartSkeleton />}
          {!isLoading && chartData.length > 0 && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#8C99B2" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#8C99B2" }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "#EAF0FE" }}
                  contentStyle={{ borderRadius: 10, border: "1px solid #E5EAF3", fontSize: 12 }}
                  formatter={(value) => [`${value}h`, "Hours"]}
                  labelFormatter={(l) => `Day ${l}`}
                />
                <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                  {chartData.map((d) => (
                    <Cell key={d.date} fill={d.hours > 0 ? "#2F5BD7" : "#E5EAF3"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent shifts */}
      <div className="mt-4 rounded-[14px] border border-ggk-line bg-ggk-card">
        <div className="flex items-center justify-between px-4 py-3.5">
          <div className="text-[15px] font-extrabold text-ggk-ink">Recent shifts</div>
          <Link href="/shifts" className="text-[13px] font-bold text-ggk-blue">View all</Link>
        </div>
        {isLoading && <RecentShiftsSkeleton />}
        {!isLoading && recent.length === 0 && (
          <div className="px-4 pb-6 text-sm text-ggk-muted">No shifts in this period.</div>
        )}
        {recent.map((s) => {
          const d = describeDate(s.date);
          return (
            <div key={s._id} className="flex items-center gap-3 border-t border-ggk-line px-4 py-2.5">
              <div className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-ggk-soft">
                <div className="text-[9px] font-bold uppercase text-ggk-blue">{d.dow}</div>
                <div className="font-mono text-base font-extrabold text-ggk-blue">{d.dnum}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold text-ggk-ink">{s.description || "—"}</div>
                <div className="font-mono text-[11.5px] text-ggk-muted">{s.startTime} – {s.endTime}</div>
              </div>
              <div className="font-mono text-[13.5px] font-extrabold text-ggk-ink">{formatHours(s.totalHours)}h</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: string;
  hint: string;
  loading?: boolean;
}) {
  return (
    <div className="rounded-[14px] border border-ggk-line bg-ggk-card p-4">
      <div className="text-[12.5px] font-semibold text-ggk-muted">{label}</div>
      {loading ? (
        <>
          <Skeleton className="mt-1.5 h-7 w-16" />
          <Skeleton className="mt-1.5 h-3 w-20" />
        </>
      ) : (
        <>
          <div className="mt-1 font-mono text-[28px] font-extrabold text-ggk-ink">{value}</div>
          <div className="mt-0.5 text-[11.5px] text-ggk-faint">{hint}</div>
        </>
      )}
    </div>
  );
}

/** Suggests a bar chart's shape without implying real proportions. */
function ChartSkeleton() {
  const heights = [45, 70, 55, 90, 60, 30, 75, 50, 85, 45, 65, 35, 95, 55];
  return (
    <div className="flex h-full items-end gap-1.5">
      {heights.map((h, i) => (
        <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

function RecentShiftsSkeleton() {
  return (
    <div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 border-t border-ggk-line px-4 py-2.5">
          <Skeleton className="h-11 w-11 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-4 w-9" />
        </div>
      ))}
    </div>
  );
}
