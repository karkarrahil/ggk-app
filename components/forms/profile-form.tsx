"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Formik, Form } from "formik";
import { toast } from "sonner";
import { profileSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileInput } from "@/types";

type Values = {
  fullName: string;
  contactNumber: string;
  address: string;
  postcode: string;
  bankBSB: string;
  accountNumber: string;
  abn: string;
  billTo: string;
};

const EMPTY: Values = {
  fullName: "",
  contactNumber: "",
  address: "",
  postcode: "",
  bankBSB: "",
  accountNumber: "",
  abn: "",
  billTo: "",
};

const FIELDS: {
  name: keyof Values;
  label: string;
  placeholder?: string;
  mono?: boolean;
}[] = [
  { name: "fullName", label: "Full name", placeholder: "Enter your full name" },
  { name: "contactNumber", label: "Contact number", placeholder: "Enter your contact number" },
  { name: "address", label: "Address", placeholder: "Enter your address" },
  { name: "postcode", label: "Post code", placeholder: "Enter your post code" },
  { name: "bankBSB", label: "Bank BSB", placeholder: "Enter your bank BSB", mono: true },
  { name: "accountNumber", label: "Account number", placeholder: "Enter your account number", mono: true },
  { name: "abn", label: "ABN", placeholder: "Enter your ABN", mono: true },
  { name: "billTo", label: "Bill to (company)", placeholder: "Enter the company name" },
];

export function ProfileForm({
  initialValues,
  submitLabel = "Save & continue",
  redirectTo = "/dashboard",
}: {
  initialValues?: Partial<ProfileInput>;
  submitLabel?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const { update } = useSession();

  return (
    <Formik
      initialValues={{ ...EMPTY, ...initialValues } as Values}
      validationSchema={profileSchema}
      enableReinitialize
      onSubmit={async (values, { setSubmitting }) => {
        try {
          const res = await fetch("/api/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
          });
          const data = await res.json();
          if (!res.ok) {
            toast.error(data?.error ?? "Could not save profile.");
            setSubmitting(false);
            return;
          }
          // Reflect onboarding completion in the session token.
          await update({ profileComplete: true });
          toast.success("Saved!");
          router.push(redirectTo);
          router.refresh();
        } catch {
          toast.error("Something went wrong. Please try again.");
          setSubmitting(false);
        }
      }}
    >
      {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
        <Form noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.name} className="space-y-1.5">
                <Label htmlFor={f.name} className="text-ggk-muted">
                  {f.label}
                </Label>
                <Input
                  id={f.name}
                  name={f.name}
                  placeholder={f.placeholder}
                  className={f.mono ? "font-mono" : undefined}
                  value={values[f.name]}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                {touched[f.name] && errors[f.name] && (
                  <p className="text-sm text-destructive">{errors[f.name]}</p>
                )}
              </div>
            ))}
          </div>

          <Button
            type="submit"
            className="mt-6 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : submitLabel}
          </Button>
        </Form>
      )}
    </Formik>
  );
}
