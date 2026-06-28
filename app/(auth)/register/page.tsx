import { RegisterForm } from "@/components/forms/register-form";
import { AuthMobileLockup } from "@/components/forms/auth-mobile-lockup";

export default function RegisterPage() {
  return (
    <div>
      <AuthMobileLockup />
      <h1 className="text-[25px] font-extrabold tracking-[-0.3px] text-ggk-ink">
        Create your account
      </h1>
      <p className="mb-6 mt-1.5 text-[14.5px] text-ggk-muted">
        Takes a minute. You&apos;ll set up your invoice details next.
      </p>
      <RegisterForm />
    </div>
  );
}
