import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import { getCurrentPayPeriod } from "@/lib/payPeriod";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  await dbConnect();
  const profile = await Profile.findOne({ userId: session!.user.id }).lean<{
    fullName?: string;
    hourlyRate?: number | null;
  }>();

  const firstName = (profile?.fullName || session?.user?.email || "there").split(/\s+/)[0];
  const currentIndex = getCurrentPayPeriod().index;

  return (
    <DashboardView
      currentIndex={currentIndex}
      greetName={firstName}
      hourlyRate={profile?.hourlyRate ?? null}
    />
  );
}
