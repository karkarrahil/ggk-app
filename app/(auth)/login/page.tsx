import { Suspense } from "react";
import { LoginForm } from "@/components/forms/login-form";
import { AuthMobileLockup } from "@/components/forms/auth-mobile-lockup";

export default function LoginPage() {
  return (
    <div>
      <AuthMobileLockup />
      <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Welcome back
      </h1>
      <p className="mb-7 mt-1.5 text-[14.5px] text-ggk-muted">
        Sign in to log your shifts.
      </p>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
