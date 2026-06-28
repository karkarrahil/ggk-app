"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { IconGrid, IconPlus, IconDoc, IconGear } from "@/components/app/icons";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: IconGrid },
  { href: "/shifts", label: "Add shift", Icon: IconPlus },
  { href: "/preview", label: "Invoice", Icon: IconDoc },
  { href: "/settings", label: "Settings", Icon: IconGear },
];

export function Sidebar({
  name,
  periodLabel,
  periodProgress,
  daysLabel,
}: {
  name: string;
  periodLabel: string;
  periodProgress: number; // 0..100
  daysLabel: string;
}) {
  const pathname = usePathname();
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "U";

  return (
    <aside className="hidden w-[244px] shrink-0 flex-col border-r border-ggk-line bg-[#FBFCFE] p-[18px_14px] lg:flex">
      <div className="flex items-center gap-2.5 px-2 pb-[18px] pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-ggk-blue text-xs font-extrabold text-white">
          GGK
        </div>
        <div className="text-[13.5px] font-bold leading-tight text-ggk-ink">
          GGK Facility
          <br />
          <span className="text-[11.5px] font-semibold text-ggk-faint">
            Services
          </span>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={[
                "flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13.5px] font-semibold transition-colors",
                active
                  ? "bg-ggk-soft text-ggk-blue"
                  : "text-ggk-muted hover:bg-ggk-soft/60 hover:text-ggk-ink",
              ].join(" ")}
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      <div className="mb-2.5 rounded-xl bg-ggk-soft p-3.5">
        <div className="text-[11.5px] font-semibold text-ggk-muted">
          Current period
        </div>
        <div className="mt-0.5 text-sm font-extrabold text-ggk-ink">
          {periodLabel}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded bg-[#D6E0F7]">
          <div
            className="h-full rounded bg-ggk-blue"
            style={{ width: `${periodProgress}%` }}
          />
        </div>
        <div className="mt-1.5 text-[11px] text-ggk-muted">{daysLabel}</div>
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="flex items-center gap-2.5 border-t border-ggk-line p-2 text-left"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ggk-navy text-[13px] font-bold text-white">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-bold text-ggk-ink">
            {name}
          </div>
          <div className="text-[11px] text-ggk-faint">Sign out</div>
        </div>
      </button>
    </aside>
  );
}
