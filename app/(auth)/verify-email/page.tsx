import { Suspense } from "react";
import { VerifyEmailStatus } from "@/components/forms/verify-email-status";
import { AuthMobileLockup } from "@/components/forms/auth-mobile-lockup";

export default function VerifyEmailPage() {
  return (
    <div>
      <AuthMobileLockup />
      <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Email verification
      </h1>
      <div className="mb-2 mt-4">
        <Suspense fallback={<p className="text-sm text-ggk-muted">Verifying your email...</p>}>
          <VerifyEmailStatus />
        </Suspense>
      </div>
    </div>
  );
}
