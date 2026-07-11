import { isMailConfigured, getTransport } from "@/lib/mailer";

/** Base URL used to build links inside emails (verify/reset). */
function getBaseUrl(): string {
  return (
    process.env.NEXTAUTH_URL || process.env.APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
}

export async function sendVerificationEmail(email: string, token: string) {
  if (!isMailConfigured()) return;
  const url = `${getBaseUrl()}/verify-email?token=${token}`;
  const transport = getTransport();
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Verify your email — GGK Facility Services",
    text:
      `Welcome to GGK Shift Tracker.\n\n` +
      `Please verify your email address by visiting the link below:\n${url}\n\n` +
      `This link expires in 24 hours. If you didn't create this account, you can ignore this email.`,
    html:
      `<p>Welcome to GGK Shift Tracker.</p>` +
      `<p>Please verify your email address by clicking the link below:</p>` +
      `<p><a href="${url}">${url}</a></p>` +
      `<p>This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  if (!isMailConfigured()) return;
  const url = `${getBaseUrl()}/reset-password?token=${token}`;
  const transport = getTransport();
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Reset your password — GGK Facility Services",
    text:
      `We received a request to reset your password.\n\n` +
      `Reset it by visiting the link below:\n${url}\n\n` +
      `This link expires in 1 hour. If you didn't request this, you can ignore this email — your password won't change.`,
    html:
      `<p>We received a request to reset your password.</p>` +
      `<p>Reset it by clicking the link below:</p>` +
      `<p><a href="${url}">${url}</a></p>` +
      `<p>This link expires in 1 hour. If you didn't request this, you can ignore this email — your password won't change.</p>`,
  });
}
