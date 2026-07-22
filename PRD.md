# BuatInvoice

Fase 1 covers new invoice creation, preview/share, PDF/print, and template management.

## Resolved decisions

- The product workspace uses the selected **Ledger** direction: a focused builder next to a restrained printable document.
- **A5 portrait is the default** page size. A4 and US Letter remain selectable per invoice/template.
- `design_json` is validated by `TemplateDesign` in `src/lib/data/types.ts` and is copied onto the invoice as a snapshot.
- Browser print uses the exact `<InvoiceDocument>` preview. Client download uses `@react-pdf/renderer`, selected over `pdf-lib` because its declarative document model handles page wrapping and A5/A4 presets cleanly. Both use the same invoice/design source data and calculation module.
- Supabase access is isolated in `src/lib/data/`; no component imports a client directly.

## Pending external configuration

- Create a Supabase project, apply `supabase/migrations/202607200001_init.sql`, and set the public URL/key in `.env`.
- Select the deployment adapter before enabling SSR auth redirects. The current project is static/demo-ready so it can run without assuming Cloudflare Pages, Node, or another target.
