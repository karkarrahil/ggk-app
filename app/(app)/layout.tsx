import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import { Sidebar } from "@/components/app/sidebar";
import { MobileTopBar, MobileBottomNav } from "@/components/app/mobile-nav";
import {
  getCurrentPayPeriod,
  formatPeriodLabel,
  daysRemaining,
  PERIOD_DAYS,
} from "@/lib/payPeriod";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  await dbConnect();
  const profile = await Profile.findOne({ userId: session.user.id }).lean<{
    fullName?: string;
  }>();
  const name = profile?.fullName || session.user.email || "User";

  const period = getCurrentPayPeriod();
  const remaining = daysRemaining(period);
  const elapsed = PERIOD_DAYS - remaining;
  const progress = Math.min(100, Math.round((elapsed / PERIOD_DAYS) * 100));

  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <Sidebar
        name={name}
        periodLabel={formatPeriodLabel(period)}
        periodProgress={progress}
        daysLabel={`${remaining} day${remaining === 1 ? "" : "s"} left`}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="flex-1">{children}</main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
