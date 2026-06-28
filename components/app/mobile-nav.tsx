"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGrid, IconPlus, IconDoc, IconGear } from "@/components/app/icons";

const NAV = [
  { href: "/dashboard", label: "Home", Icon: IconGrid },
  { href: "/shifts", label: "Shift", Icon: IconPlus },
  { href: "/preview", label: "Invoice", Icon: IconDoc },
  { href: "/settings", label: "Settings", Icon: IconGear },
];

export function MobileTopBar() {
  return (
    <div className="sticky top-0 z-40 flex items-center gap-2.5 border-b border-ggk-line bg-ggk-card/90 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ggk-blue text-[11px] font-extrabold text-white">
        GGK
      </div>
      <div className="text-sm font-bold text-ggk-ink">Shift Tracker</div>
    </div>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav className="sticky bottom-0 z-40 grid grid-cols-4 border-t border-ggk-line bg-ggk-card lg:hidden">
      {NAV.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={[
              "flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold",
              active ? "text-ggk-blue" : "text-ggk-faint",
            ].join(" ")}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
