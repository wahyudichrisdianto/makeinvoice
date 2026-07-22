# BuatInvoice

An Astro + TanStack Router invoice workspace built around a print-ready Ledger document. The supplied Nomads invoice informed the intentionally spare document layout; the surrounding workspace is designed for fast drafting.

## Run locally

```sh
pnpm install
pnpm dev
```

Open `/app`. The app starts in demo mode and stores changes in browser local storage. `/i/preview-nomads` is the no-app-shell public preview example.

## Page sizes

Every document has an explicit size in its `TemplateDesign`: **A5 portrait** (the default), A4 portrait, or US Letter portrait. Preview, browser print, and the download action read that same setting.

## Connect Supabase

1. Create `.env` from `.env.example` using a Supabase publishable key (never a service-role/secret key).
2. Apply `supabase/migrations/202607200001_init.sql` in the Supabase SQL editor or with the Supabase CLI.
3. Configure an Astro deployment adapter before turning on SSR session redirects. A target was not supplied, so this repository intentionally does not assume Cloudflare Pages.

The repository boundary is enforced by `pnpm check:data-boundary`: `supabase.from(...)` may only appear under `src/lib/data/`.

## Checks

```sh
pnpm verify
```
