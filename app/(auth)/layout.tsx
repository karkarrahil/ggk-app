import type { ReactNode } from "react";

/**
 * Auth split-screen shell (design: navy brand panel + white form pane).
 * On small screens the brand panel is hidden; the form pages render their
 * own compact GGK lockup.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-ggk-navy p-10 lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-32 h-[340px] w-[340px] rounded-full bg-white/5" />
          <div className="absolute -bottom-20 -left-16 h-[220px] w-[220px] rounded-full bg-white/[0.04]" />
        </div>

        <div className="relative z-10 flex h-full flex-col">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white text-sm font-extrabold text-ggk-blue">
              GGK
            </div>
            <div className="text-[15px] font-bold leading-tight text-white">
              GGK Facility
              <br />
              Services
            </div>
          </div>

          <div className="flex max-w-[360px] flex-1 flex-col justify-center">
            <h2 className="text-[32px] font-extrabold leading-[1.12] tracking-[-0.5px] text-white">
              Log every shift.
              <br />
              Get paid right.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-white/70">
              Replace the spreadsheet. Enter your hours in seconds, and we&apos;ll
              build the invoice your company needs — exactly to format.
            </p>
          </div>

          <div className="flex gap-6 text-white/85">
            <div>
              <div className="font-mono text-[22px] font-extrabold">15-day</div>
              <div className="text-xs text-white/60">pay cycles, auto-tracked</div>
            </div>
            <div>
              <div className="font-mono text-[22px] font-extrabold">1 tap</div>
              <div className="text-xs text-white/60">to export your invoice</div>
            </div>
          </div>
        </div>
      </div>

      {/* Form pane */}
      <div className="flex items-center justify-center bg-ggk-card p-6 sm:p-10">
        <div className="w-full max-w-[380px]">{children}</div>
      </div>
    </div>
  );
}
