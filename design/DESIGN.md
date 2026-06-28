# GGK Shift Tracker — Design System Reference

Extracted from the Claude Design export (`GGK Shift Tracker (standalone).html`).
This is the source of truth for app UI. Follow it exactly.

> Note: the **app UI palette** (blue `#2F5BD7`, navy, Manrope) is separate from the
> **Excel invoice palette** (dark blue `#1F497D`, yellow `#FFC000`, light blue `#C6D9F0`).
> The invoice EXPORT file must match the Excel template colors; the in-app invoice
> PREVIEW uses a softened palette (see below). Don't mix them.

## Color tokens (app UI)
| Token            | Hex       | Use |
|------------------|-----------|-----|
| `--ggk-blue`     | `#2F5BD7` | primary action / links / focus |
| `--ggk-accent`   | `#F2994A` | orange accent |
| `--ggk-ink`      | `#17233D` | primary text |
| `--ggk-muted`    | `#5C6B86` | secondary text / labels |
| `--ggk-faint`    | `#8C99B2` | tertiary text |
| `--ggk-line`     | `#E5EAF3` | borders / dividers |
| `--ggk-bg`       | `#EDF1F8` | page background |
| `--ggk-card`     | `#FFFFFF` | cards / surfaces |
| `--ggk-soft`     | `#EAF0FE` | soft blue tint (focus ring, chips, total box) |
| `--ggk-green`    | `#2E9E6B` | success / "ready to submit" |
| `--ggk-navy`     | `#16294D` | auth brand panel, avatar |

## Invoice preview palette (on-screen only)
- Banner bg `#EAF0FA`, ink `#1B2B44`, table header bg `#DCE6F5`, total row bg `#F2F6FC`,
  borders `#C4CEDF` / `#DDE4EF`, purchases header bg `#EEF2F8`.

## Typography
- **Manrope** — all UI text. Weights 400/500/600/700/800. Headings 800, letter-spacing -.3px.
- **IBM Plex Mono** — numbers, hours, invoice no., BSB/account/ABN, time ranges, date cells.

## Shared component specs
- **Input**: `padding:11–12px 13px; border:1px solid line; border-radius:10px; font-size:14px; bg:#fff`.
  Focus: `border-color:blue; box-shadow:0 0 0 3px soft`. Labels: 12.5px/600/muted, 6px below.
- **Primary button**: `bg:blue; color:#fff; border-radius:10px; font-weight:700; padding:12–13px`.
  Hover `filter:brightness(.93)`.
- **Secondary button**: `bg:#fff; border:1px solid line; color:ink`. Hover `border/color:blue`.
- **Card**: `bg:card; border:1px solid line; border-radius:14px; padding:16–20px`.
- **Chip / pill**: radius 6–20px, soft/muted bg, 11.5–12px.
- Radius scale: inputs/buttons 10px, cards 14px, avatars/icon-buttons 8–11px.

## Screens
1. **Auth (login / register / profile setup)** — split screen: navy brand panel (left,
   "Log every shift. Get paid right.", GGK logo, 15-day / 1-tap stats) + white form pane (right).
   On mobile the brand panel collapses; a small GGK lockup shows above the form.
   - Login: "Welcome back" / "Sign in to log your shifts." email + password + Forgot password + Sign in.
   - Register: "Create your account" — full name, email, password → "Continue".
   - Profile setup: "Your invoice details" — 2-col grid: name, contact, address, postcode,
     bank BSB, account number, ABN, **Bill to (company)** → "Save & continue".
2. **App shell** — 244px sidebar (Dashboard / Add shift / Invoice / Settings), current-period
   progress card, user avatar (initials on navy). Mobile: top bar + bottom nav.
3. **Dashboard** — greeting, period switcher (‹ ›) + INV # chip + status pill, Add shift button;
   4 stat cards (Total hours, Shifts, Avg/shift, Est. earnings); daily-hours bar chart; recent shifts.
4. **Add shift** — left: form card (date, start/end time, auto Total-hours box in blue mono,
   description w/ saved-site autocomplete, Add shift). right: this-period list grouped by date
   with per-row duplicate + delete; date headers repeat once per day.
5. **Invoice preview** — header (Email to company / Download Excel), then a spreadsheet-styled
   table: TAX INVOICE banner, two-column header block (personal info | DATE/Pay Period/INV/BILL TO),
   data rows, Total Hours row, purchases section. Mirrors the Excel layout.
6. **Settings** — cards: Profile & invoice header, Bank & ABN, Pay cycle & rate (15 days fixed,
   hourly rate with `$` prefix).

## Icons
Inline SVG, sidebar: grid (dashboard), plus (add shift), doc (invoice), gear (settings);
row actions: copy (duplicate), trash (delete); buttons: mail, download.
