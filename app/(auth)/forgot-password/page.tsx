import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";
import { AuthMobileLockup } from "@/components/forms/auth-mobile-lockup";

export default function ForgotPasswordPage() {
  return (
    <div>
      <AuthMobileLockup />
      <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Reset your password
      </h1>
      <p className="mb-7 mt-1.5 text-[14.5px] text-ggk-muted">
        Enter your email and we&apos;ll send you a link to reset it.
      </p>
      <Suspense fallback={null}>
        <ForgotPasswordForm />
      </Suspense>
    </div>
  );
}
