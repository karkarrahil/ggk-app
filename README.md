# GGK Shift Tracker

A responsive web app for GGK Facility Services contractors to log work shifts and
generate an invoice that is **visually and structurally identical** to the company's
existing Excel format. Replaces a manual spreadsheet workflow. Pay cycles run
fortnightly (14-day).

## Features

- **Auth** — email/password registration & login (NextAuth credentials, bcrypt-hashed).
- **One-time profile setup** — name, contact, address, bank BSB, account, ABN, bill-to
  company; reused on every invoice.
- **Shift entry** — date, start/end time with **auto-calculated total hours**
  (handles overnight shifts), description with saved-site autocomplete; add/edit/
  delete/duplicate, grouped-by-date list, and bulk **JSON import**.
- **Dashboard** — per-period stats, daily-hours bar chart (Recharts), recent shifts,
  pay-period switcher with auto-incrementing invoice numbers.
- **Invoice preview & export** — in-app spreadsheet preview plus a one-click
  **Excel (.xlsx) download** generated from the company template (styling, colors,
  merges and the totals formula are preserved — only data is written).
- **Email to company** — sends the generated invoice as an attachment (Nodemailer).
- **Settings** — edit profile details and hourly rate.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui · MongoDB + Mongoose ·
NextAuth v4 · Formik + Yup · TanStack Query · ExcelJS · Nodemailer · Recharts

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000.

### Environment variables (`.env.local`)

| Var | Purpose |
|-----|---------|
| `MONGODB_URI` | MongoDB connection string |
| `NEXTAUTH_SECRET` | random string (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | app base URL (e.g. `http://localhost:3000`) |
| `COMPANY_EMAIL` | inbox invoices are emailed to |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | SMTP for sending invoices (e.g. Gmail App Password) |

Email sending is disabled until `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are set;
download works regardless.

## Project structure

```
app/            routes (auth, onboarding, dashboard, shifts, preview, settings, api)
components/     UI, forms, dashboard, shifts, preview, settings
lib/            db, auth, calculations, payPeriod, excelTemplate, mailer
models/         User, Profile, Shift, PayPeriod
templates/      invoice-template.xlsx (read-only styling template)
design/         design-system reference (DESIGN.md)
```

## Invoice / pay-period notes

- Pay periods are contiguous **14-day** cycles; invoice numbers auto-increment per
  period (constants in `lib/payPeriod.ts`).
- The Excel export never rebuilds the template — it copies `templates/invoice-template.xlsx`
  and writes only the header values and shift rows, leaving all styling and the
  `=SUM(...)` total intact.
