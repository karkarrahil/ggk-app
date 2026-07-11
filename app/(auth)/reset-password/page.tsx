import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import { AuthMobileLockup } from "@/components/forms/auth-mobile-lockup";

export default function ResetPasswordPage() {
  return (
    <div>
      <AuthMobileLockup />
      <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Choose a new password
      </h1>
      <p className="mb-7 mt-1.5 text-[14.5px] text-ggk-muted">
        Make it at least 8 characters.
      </p>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
