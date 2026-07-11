import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import { getCurrentPayPeriod } from "@/lib/payPeriod";
import { InvoicePreview } from "@/components/preview/invoice-preview";

export default async function PreviewPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  await dbConnect();
  const profile = await Profile.exists({ userId: session.user.id });
  if (!profile) redirect("/onboarding");

  return <InvoicePreview currentIndex={getCurrentPayPeriod().index} />;
}
