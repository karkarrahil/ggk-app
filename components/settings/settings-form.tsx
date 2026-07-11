"use client";

import { Formik, Form } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileSchema } from "@/lib/validation";
import type { ProfileInput } from "@/types";

const settingsSchema = profileSchema.shape({
  hourlyRate: Yup.number()
    .typeError("Enter a number")
    .min(0, "Must be positive")
    .nullable(),
});

type Values = Omit<ProfileInput, "hourlyRate"> & {
  hourlyRate: number | string | null;
};

function Field({
  name,
  label,
  values,
  errors,
  touched,
  handleChange,
  handleBlur,
  mono,
  prefix,
  placeholder,
}: {
  name: keyof Values;
  label: string;
  values: Record<string, unknown>;
  errors: Record<string, unknown>;
  touched: Record<string, unknown>;
  handleChange: React.ChangeEventHandler;
  handleBlur: React.FocusEventHandler;
  mono?: boolean;
  prefix?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={String(name)} className="text-ggk-muted">
        {label}
      </Label>
      <div className="relative">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ggk-faint">
            {prefix}
          </span>
        )}
        <Input
          id={String(name)}
          name={String(name)}
          placeholder={placeholder}
          className={`${mono ? "font-mono" : ""} ${prefix ? "pl-6" : ""}`}
          value={(values[String(name)] as string) ?? ""}
          onChange={handleChange}
          onBlur={handleBlur}
        />
      </div>
      {touched[String(name)] && errors[String(name)] ? (
        <p className="text-sm text-destructive">{String(errors[String(name)])}</p>
      ) : null}
    </div>
  );
}

export function SettingsForm({ initialValues }: { initialValues: Values }) {
  const router = useRouter();

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={settingsSchema}
      enableReinitialize
      onSubmit={async (values, { setSubmitting }) => {
        try {
          const res = await fetch("/api/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...values,
              hourlyRate:
                values.hourlyRate === "" || values.hourlyRate === null
                  ? null
                  : Number(values.hourlyRate),
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            toast.error(data?.error ?? "Could not save");
            setSubmitting(false);
            return;
          }
          toast.success("Settings saved");
          router.refresh();
        } catch {
          toast.error("Something went wrong");
        } finally {
          setSubmitting(false);
        }
      }}
    >
      {(fp) => {
        const common = {
          values: fp.values as unknown as Record<string, unknown>,
          errors: fp.errors as unknown as Record<string, unknown>,
          touched: fp.touched as unknown as Record<string, unknown>,
          handleChange: fp.handleChange,
          handleBlur: fp.handleBlur,
        };
        return (
          <Form className="flex max-w-3xl flex-col gap-4">
            <Card title="Profile & invoice header">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="fullName" label="Full name" {...common} />
                <Field name="contactNumber" label="Contact number" {...common} />
                <Field name="address" label="Address" {...common} />
                <Field name="postcode" label="Post code" {...common} />
              </div>
            </Card>

            <Card title="Bank & ABN">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="bankBSB" label="Bank BSB" mono {...common} />
                <Field name="accountNumber" label="Account number" mono {...common} />
                <Field name="abn" label="ABN" mono {...common} />
                <Field name="billTo" label="Bill to (company)" {...common} />
              </div>
            </Card>

            <Card title="Pay cycle & rate">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-ggk-muted">Pay cycle length</Label>
                  <div className="flex items-center gap-2 rounded-[10px] border border-ggk-line bg-[#F7F9FC] px-3.5 py-2 text-sm text-ggk-ink">
                    14 days{" "}
                    <span className="text-[11px] text-ggk-faint">
                      · fortnightly, auto-rollover
                    </span>
                  </div>
                </div>
                <Field
                  name="hourlyRate"
                  label="Hourly rate (optional)"
                  prefix="$"
                  mono
                  placeholder="e.g. 32.50"
                  {...common}
                />
              </div>
            </Card>

            <div>
              <Button type="submit" disabled={fp.isSubmitting}>
                {fp.isSubmitting ? "Saving..." : "Save changes"}
              </Button>
            </div>

            {/* Desktop already has sign out in the sidebar footer. */}
            <Card title="Account" className="lg:hidden">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                Sign out
              </Button>
            </Card>
          </Form>
        );
      }}
    </Formik>
  );
}

function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-[14px] border border-ggk-line bg-ggk-card p-5 ${className ?? ""}`}>
      <div className="mb-3.5 text-[15px] font-extrabold text-ggk-ink">{title}</div>
      {children}
    </div>
  );
}
