"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { IconCopy, IconTrash } from "@/components/app/icons";
import { calculateTotalHours } from "@/lib/calculations";
import { describeDate, formatTime12, formatHours } from "@/lib/format";
import { sydneyTodayISO, formatPeriodLabel } from "@/lib/payPeriod";
import type { Shift } from "@/types";

type Draft = {
  date: string;
  startTime: string;
  endTime: string;
  description: string;
};

interface ShiftsResponse {
  period: { startDate: string; endDate: string; invoiceNo: number; index: number };
  shifts: Shift[];
}

async function jsonFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Request failed");
  return data;
}

export function ShiftManager({ currentIndex }: { currentIndex: number }) {
  const qc = useQueryClient();
  const [index, setIndex] = useState(currentIndex);
  const [draft, setDraft] = useState<Draft>({
    date: sydneyTodayISO(),
    startTime: "",
    endTime: "",
    description: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showSug, setShowSug] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery<ShiftsResponse>({
    queryKey: ["shifts", "period", index],
    queryFn: () => jsonFetch(`/api/shifts?index=${index}`),
  });

  const { data: allSites } = useQuery<{ shifts: Shift[] }>({
    queryKey: ["sites"],
    queryFn: () => jsonFetch("/api/shifts?all=1"),
  });

  const siteSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const s of allSites?.shifts ?? []) {
      if (s.description) set.add(s.description);
    }
    const q = draft.description.toLowerCase().trim();
    return Array.from(set)
      .filter((n) => (q ? n.toLowerCase().includes(q) : true))
      .slice(0, 6);
  }, [allSites, draft.description]);

  const liveHours = calculateTotalHours(draft.startTime, draft.endTime);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["shifts"] });
    qc.invalidateQueries({ queryKey: ["sites"] });
  };

  const createMut = useMutation({
    mutationFn: (body: Draft) =>
      jsonFetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      toast.success("Shift added");
      invalidate();
      resetDraft();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Draft }) =>
      jsonFetch(`/api/shifts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      toast.success("Shift updated");
      invalidate();
      resetDraft();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      jsonFetch(`/api/shifts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Shift deleted");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function resetDraft() {
    setDraft({ date: sydneyTodayISO(), startTime: "", endTime: "", description: "" });
    setEditingId(null);
  }

  function submit() {
    if (!draft.date) return toast.error("Pick a date");
    if (liveHours === null) return toast.error("Enter valid start and end times");
    if (editingId) updateMut.mutate({ id: editingId, body: draft });
    else createMut.mutate(draft);
  }

  function editShift(s: Shift) {
    setEditingId(s._id);
    setDraft({
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      description: s.description ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function duplicateShift(s: Shift) {
    setEditingId(null);
    setDraft({
      date: sydneyTodayISO(),
      startTime: s.startTime,
      endTime: s.endTime,
      description: s.description ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.info("Copied — pick a date and add");
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : parsed?.shifts;
      if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error("JSON must be an array of shifts");
      }
      // Validate shape client-side before sending.
      for (const [i, s] of arr.entries()) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s?.date))) {
          throw new Error(`Row ${i + 1}: missing/invalid "date" (yyyy-mm-dd)`);
        }
        if (calculateTotalHours(String(s?.startTime), String(s?.endTime)) === null) {
          throw new Error(`Row ${i + 1}: invalid startTime/endTime`);
        }
      }
      const res = await jsonFetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shifts: arr }),
      });
      toast.success(`Imported ${res.count} shift${res.count === 1 ? "" : "s"}`);
      invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid JSON file");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const shifts = data?.shifts ?? [];
  const groups = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const s of shifts) {
      if (!map.has(s.date)) map.set(s.date, []);
      map.get(s.date)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [shifts]);

  const totalHours = shifts.reduce((sum, s) => sum + (s.totalHours || 0), 0);

  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-extrabold tracking-[-0.3px] text-ggk-ink">
            Add a shift
          </h1>
          <p className="mt-1.5 text-sm text-ggk-muted">
            Hours are calculated automatically. Multiple shifts on one day are
            grouped.
          </p>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onUpload}
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            Import JSON
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,360px)_1fr]">
        {/* Draft form */}
        <div className="rounded-[14px] border border-ggk-line bg-ggk-card p-5">
          <div className="space-y-1.5">
            <Label htmlFor="date" className="text-ggk-muted">Date</Label>
            <Input
              id="date"
              type="date"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </div>
          <div className="mt-3.5 flex gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="start" className="text-ggk-muted">Start time</Label>
              <Input
                id="start"
                type="time"
                value={draft.startTime}
                onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
              />
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="end" className="text-ggk-muted">End time</Label>
              <Input
                id="end"
                type="time"
                value={draft.endTime}
                onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-ggk-soft px-3.5 py-3">
            <span className="text-[13px] font-semibold text-[#3A4D74]">
              Total hours
            </span>
            <span className="font-mono text-xl font-extrabold text-ggk-blue">
              {liveHours === null ? "—" : `${formatHours(liveHours)}h`}
            </span>
          </div>

          <div className="relative mt-3.5">
            <Label htmlFor="desc" className="text-ggk-muted">
              Description / site worked
            </Label>
            <Input
              id="desc"
              autoComplete="off"
              placeholder="e.g. 92, Menzies, loading dock…"
              value={draft.description}
              onChange={(e) => {
                setDraft({ ...draft, description: e.target.value });
                setShowSug(true);
              }}
              onFocus={() => setShowSug(true)}
              onBlur={() => setTimeout(() => setShowSug(false), 150)}
              className="mt-1.5"
            />
            {showSug && siteSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-[10px] border border-ggk-line bg-white shadow-[0_12px_30px_-10px_rgba(20,40,80,0.25)]">
                <div className="px-3 pb-1 pt-2 text-[10.5px] font-bold uppercase tracking-wide text-ggk-faint">
                  Saved sites
                </div>
                {siteSuggestions.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onMouseDown={() => {
                      setDraft((d) => ({ ...d, description: name }));
                      setShowSug(false);
                    }}
                    className="block w-full border-t border-[#F0F3F8] px-3 py-2 text-left text-[13.5px] text-ggk-ink hover:bg-ggk-soft"
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <Button
              className="flex-1"
              onClick={submit}
              disabled={createMut.isPending || updateMut.isPending}
            >
              {editingId ? "Save changes" : "Add shift"}
            </Button>
            {editingId && (
              <Button variant="outline" onClick={resetDraft}>
                Cancel
              </Button>
            )}
          </div>
        </div>

        {/* Period list */}
        <div className="min-w-0 overflow-hidden rounded-[14px] border border-ggk-line bg-ggk-card">
          <div className="flex items-center justify-between gap-2 border-b border-ggk-line px-[18px] py-[15px]">
            <div className="min-w-0">
              {isLoading ? (
                <>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="mt-1.5 h-3 w-20" />
                </>
              ) : (
                <>
                  <div className="text-[14.5px] font-extrabold text-ggk-ink">
                    {data?.period ? formatPeriodLabel(data.period) : "…"}
                    {index === currentIndex && (
                      <span className="ml-1.5 font-mono text-[10.5px] font-bold text-ggk-blue">
                        CURRENT
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[12px] text-ggk-muted">
                    {shifts.length} shift{shifts.length === 1 ? "" : "s"} ·{" "}
                    <span className="font-mono font-bold text-ggk-ink">
                      {formatHours(totalHours)}h
                    </span>
                  </div>
                </>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                title="Previous period"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted hover:border-ggk-blue hover:text-ggk-blue"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(currentIndex, i + 1))}
                disabled={index === currentIndex}
                title="Next period"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-ggk-line bg-white text-ggk-muted enabled:hover:border-ggk-blue enabled:hover:text-ggk-blue disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>

          <div className="max-h-[460px] overflow-auto">
            {isLoading && <ShiftListSkeleton />}
            {!isLoading && groups.length === 0 && (
              <div className="p-10 text-center text-sm text-ggk-muted">
                No shifts in this period. Add one on the left.
              </div>
            )}
            {groups.map(([date, rows]) => {
              const d = describeDate(date);
              const dayHours = rows.reduce((s, r) => s + r.totalHours, 0);
              return (
                <div key={date}>
                  <div className="flex items-center gap-2 border-b border-ggk-line bg-[#F7F9FC] px-[18px] py-[9px]">
                    <span className="text-xs font-extrabold text-ggk-ink">
                      {d.label}
                    </span>
                    <span className="font-mono text-[11px] text-ggk-faint">
                      {formatHours(dayHours)}h
                    </span>
                  </div>
                  {rows.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center gap-2.5 border-b border-[#F0F3F8] px-[18px] py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => editShift(r)}
                          className="block max-w-full truncate text-left text-[13.5px] font-semibold text-ggk-ink hover:text-ggk-blue"
                          title="Edit shift"
                        >
                          {r.description || "—"}
                        </button>
                        <div className="mt-0.5 font-mono text-[11.5px] text-ggk-muted">
                          {formatTime12(r.startTime)} – {formatTime12(r.endTime)}
                        </div>
                      </div>
                      <div className="font-mono text-[13.5px] font-extrabold text-ggk-ink">
                        {formatHours(r.totalHours)}h
                      </div>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() => duplicateShift(r)}
                        className="flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-ggk-line bg-white text-ggk-muted hover:border-ggk-blue hover:text-ggk-blue"
                      >
                        <IconCopy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => {
                          if (confirm("Delete this shift?")) deleteMut.mutate(r._id);
                        }}
                        className="flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-ggk-line bg-white text-ggk-muted hover:border-destructive hover:text-destructive"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Mimics the date-grouped shift list while /api/shifts is loading. */
function ShiftListSkeleton() {
  return (
    <div>
      {[3, 2].map((rowCount, g) => (
        <div key={g}>
          <div className="flex items-center gap-2 border-b border-ggk-line bg-[#F7F9FC] px-[18px] py-[9px]">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-8" />
          </div>
          {Array.from({ length: rowCount }).map((_, r) => (
            <div
              key={r}
              className="flex items-center gap-2.5 border-b border-[#F0F3F8] px-[18px] py-2.5"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-9" />
              <Skeleton className="h-[30px] w-[30px] rounded-lg" />
              <Skeleton className="h-[30px] w-[30px] rounded-lg" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
