"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Formik, Form } from "formik";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { registerSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const router = useRouter();
  const [awaitingVerification, setAwaitingVerification] = useState<string | null>(null);

  if (awaitingVerification) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-ggk-muted">
          We&apos;ve sent a verification link to{" "}
          <span className="font-medium text-ggk-ink">{awaitingVerification}</span>.
          Verify your email, then sign in.
        </p>
        <Link
          href="/login"
          className="font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <Formik
      initialValues={{ email: "", password: "", confirmPassword: "" }}
      validationSchema={registerSchema}
      onSubmit={async (values, { setSubmitting }) => {
        try {
          const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: values.email,
              password: values.password,
            }),
          });
          const data = await res.json();

          if (!res.ok) {
            toast.error(data?.error ?? "Registration failed.");
            setSubmitting(false);
            return;
          }

          if (data.verificationRequired) {
            setSubmitting(false);
            setAwaitingVerification(values.email);
            return;
          }

          // No SMTP configured — accounts are auto-verified, so keep the
          // original auto sign-in -> onboarding flow.
          const signInRes = await signIn("credentials", {
            email: values.email,
            password: values.password,
            redirect: false,
          });
          setSubmitting(false);

          if (signInRes?.error) {
            toast.error("Account created. Please sign in.");
            router.push("/login");
            return;
          }
          toast.success("Account created!");
          router.push("/onboarding");
          router.refresh();
        } catch {
          toast.error("Something went wrong. Please try again.");
          setSubmitting(false);
        }
      }}
    >
      {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
        <Form className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            {touched.email && errors.email && (
              <p className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            {touched.password && errors.password && (
              <p className="text-sm text-destructive">{errors.password}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            {touched.confirmPassword && errors.confirmPassword && (
              <p className="text-sm text-destructive">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create account"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </Form>
      )}
    </Formik>
  );
}
