import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ProfileForm } from "@/components/forms/profile-form";
import { SignOutButton } from "@/components/sign-out-button";

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  // Gate on the session token (same signal the middleware uses) to avoid a
  // token-vs-DB mismatch causing a redirect loop with /dashboard.
  if (session.user.profileComplete) redirect("/dashboard");

  return (
    <div className="min-h-svh bg-ggk-bg">
      <header className="flex items-center justify-between border-b border-ggk-line bg-ggk-card/90 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-ggk-blue text-xs font-extrabold text-white">
            GGK
          </div>
          <div className="text-sm font-bold text-ggk-ink">
            Shift Tracker{" "}
            <span className="font-semibold text-ggk-faint">· Setup</span>
          </div>
        </div>
        <SignOutButton />
      </header>

      <main className="mx-auto w-full max-w-[600px] px-5 py-10">
        <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
          Your invoice details
        </h1>
        <p className="mt-1.5 text-sm text-ggk-muted">
          These appear at the top of every invoice. You can edit them later in
          Settings.
        </p>

        <div className="mt-5 mb-6 flex items-center gap-2 rounded-[9px] bg-ggk-soft px-3 py-2.5 text-xs text-[#3A4D74]">
          <span className="h-1.5 w-1.5 rounded-full bg-ggk-blue" />
          Matches your company&apos;s required spreadsheet header.
        </div>

        <div className="rounded-[14px] border border-ggk-line bg-ggk-card p-5 sm:p-6">
          <ProfileForm submitLabel="Save & continue" redirectTo="/dashboard" />
        </div>
      </main>
    </div>
  );
}
