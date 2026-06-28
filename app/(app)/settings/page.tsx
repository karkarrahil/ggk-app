import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import { SettingsForm } from "@/components/settings/settings-form";
import type { ProfileInput } from "@/types";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  await dbConnect();
  const profile = await Profile.findOne({ userId: session.user.id }).lean<ProfileInput>();
  if (!profile) redirect("/onboarding");

  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <h1 className="text-[23px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Settings
      </h1>
      <p className="mb-5 mt-1.5 text-sm text-ggk-muted">
        Edit your invoice details and preferences.
      </p>
      <SettingsForm
        initialValues={{
          fullName: profile.fullName,
          contactNumber: profile.contactNumber,
          address: profile.address,
          postcode: profile.postcode,
          bankBSB: profile.bankBSB,
          accountNumber: profile.accountNumber,
          abn: profile.abn,
          billTo: profile.billTo,
          hourlyRate: profile.hourlyRate ?? "",
        }}
      />
    </div>
  );
}
