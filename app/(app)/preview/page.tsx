import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import { getCurrentPayPeriod } from "@/lib/payPeriod";
import { InvoicePreview } from "@/components/preview/invoice-preview";
import type { ProfileInput } from "@/types";

export default async function PreviewPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  await dbConnect();
  const profile = await Profile.findOne({ userId: session.user.id }).lean<ProfileInput>();
  if (!profile) redirect("/onboarding");

  return (
    <InvoicePreview
      currentIndex={getCurrentPayPeriod().index}
      profile={{
        fullName: profile.fullName,
        contactNumber: profile.contactNumber,
        address: profile.address,
        postcode: profile.postcode,
        bankBSB: profile.bankBSB,
        accountNumber: profile.accountNumber,
        abn: profile.abn,
        billTo: profile.billTo,
        hourlyRate: profile.hourlyRate ?? null,
      }}
    />
  );
}
