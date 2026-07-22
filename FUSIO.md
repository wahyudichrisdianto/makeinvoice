# FUSIO.md — Project Handover (Fase: Markdown Editor + Full Editable + Dogfood Demo)

## Project Overview

**BuatInvoice** adalah aplikasi pembuatan invoice berbahasa Indonesia (Astro 5 + React 19 +
TanStack Router + Zod, CSS kustom). Editor memakai model komposisi
`Halaman → Section → Kolom → Block` dengan preview live, ukuran A5/A4/Letter, cetak browser,
dan ekspor PDF (`@react-pdf/renderer`).

State terkini (baru saja selesai dikerjakan):

- **Satu design system "stitch"** (planner cream `#f8f2df`, rail charcoal `#1b1b19`, pastel
  semantik) untuk semua route `/app*`. Frame bersama di `AppShell.tsx`: rail kiri berisi
  nav `01 Ringkasan / 02 Buat invoice / 03 Template` yang bisa di-toggle dengan animasi GSAP
  "liquid" (pill 120×54px memantul jadi kolom 148px via CSS var `--rail-w` yang di-tween).
- **Storage 100% localStorage** (Supabase dilepas dari workspace): koleksi multi-invoice di
  key `buatinvoice:invoices`, template di `buatinvoice:templates`. `WorkspaceContext.tsx`
  memegang CRUD + `createdAt`/`updatedAt` + save-state debounce.
- **Dashboard = start page ala Docs/Canva**: baris "Mulai baru" (kartu `+ Invoice kosong` +
  kartu template) dan grid "Terakhir dibuka" (recent invoices, hapus, urut `updatedAt`).
- **Routing per dokumen**: `/app/invoices/new` membuat draf lalu redirect ke
  `/app/invoices/$invoiceId`; `src/pages/404.astro` me-render AppRouter agar hard reload URL
  dinamis tetap membuka editor (pola SPA di Astro static).
- Sidebar editor punya tab mode `01 Data / 02 Layout / 03 Blocks` di bagian atas
  (`aside.workspace-sidebar`); preview dokumen di kanan.

## Current State

### Arsitektur yang relevan dengan goals

- `src/lib/blocks/types.ts` — Zod schema untuk 15 tipe block: `brand_logo`, `invoice_title`,
  `invoice_metadata`, `parties`, `payment_method`, `item_table`, `totals_summary`,
  `notes_terms`, `bank_detail`, `contact`, `signature`, `divider`, `spacer`, `free_text`,
  `image`. Beberapa config sudah punya label editable: `invoice_title.label`,
  `parties.sellerLabel/buyerLabel`, `payment_method.label`, `notes_terms.label`,
  `bank_detail.label`. `free_text` memakai model rich-text sendiri
  (`freeTextContentSchema`: nodes paragraph/list, runs bold/italic).
- `src/lib/blocks/registry.tsx` — `BlockDefinition` per tipe: `renderHtml`, `renderPdf`
  (duplikasi manual HTML vs PDF), `Inspector`, `defaultConfig`. **Label berikut masih
  hardcoded di renderer**: metadata rows (`Inv No.`, `Tanggal`, `Jatuh tempo`), kolom tabel
  (`Deskripsi`, `Unit cost`, `Qty / rate`, `Pajak`, `Jumlah` via `itemColumns`), label
  `Subtotal`/`Total`, baris bank (`Bank`, `No rekening`, `Pemilik`).
- `src/lib/blocks/inspectors.tsx` — inspector per block memakai kelas `composer-field(s)`.
- `src/lib/blocks/migrate.ts` + `scripts/verify-composition.ts` — migrator v1→v2 dan guard
  schema; setiap perubahan schema config WAJIB menjaga kompatibilitas + menambah verifikasi.
- `src/components/app/InvoiceComposer.tsx` — mode `data` (`DataPanel`: nomor, tanggal, nama
  pihak, metode pembayaran, pajak default, item, catatan, tanda tangan), `layout`
  (ukuran halaman, font, section), `blocks` (palette + outline + inspector).
- `src/lib/invoice/fixtures.ts` — `demoInvoice` masih bernama **Wahyudi Chrisdianto**
  (tidak cocok untuk SaaS) dan `invoiceTemplates` (3 preset: nomads-classic, kanvas-mini,
  blank).
- `src/lib/invoice/calculate.ts` — `calculateInvoice` (satu-satunya sumber angka; block
  tidak boleh menghitung ulang).
- PDF renderer (`renderCompositionPdf.tsx`) menduplikasi render per block; perubahan label
  harus sinkron di dua renderer.

### Kebiasaan/konvensi yang harus dijaga

- Verifikasi wajib setelah perubahan: `pnpm check` (astro check), `pnpm build`,
  `pnpm check:composition`, `pnpm check:data-boundary`.
- Tidak ada `supabase.from(` di luar `src/lib/data/` (boundary check).
- Copy UI dalam Bahasa Indonesia; tidak ada emoji di UI; mengikuti `DESIGN.md`
  (tanpa gradasi, tanpa pure black, pastel semantik, mono untuk metadata).
- Perhitungan finansial hanya lewat `calculateInvoice`; invoice menyimpan snapshot komposisi
  sehingga perubahan template tidak menyentuh dokumen lama.

## Issues Identified

1. **Tidak semua teks dokumen editable.** Label metadata, kolom tabel, label subtotal/total,
   dan baris bank masih hardcoded di `registry.tsx` (HTML + PDF). Sebagian data invoice
   (email/website/alamat pengirim & penerima, `bankDetails`, `contactOverride`) tidak punya
   field di `DataPanel`.
2. **Demo data memakai nama pribadi pengguna.** `demoInvoice.seller` dan `bankDetails`
   memakai "Wahyudi Chrisdianto". Untuk SaaS, seed harus netral (John Doe), dan localStorage
   lama yang masih berisi seed demo yang belum diedit perlu dimigrasi.
3. **UX editing terasa terlalu kompleks.** Tiga mode (Data/Layout/Blocks) + form panjang +
   component picker membuat pengisian invoice lambat. Keputusan produk: **markdown menjadi
   editor utama** (pengalaman Notion/Obsidian), dengan **slash command `/`** untuk menyisipkan
   blok dokumen. Panel Data hilang; Layout/Blocks tetap untuk struktur.
4. **Belum ada parser/bridge markdown ↔ composition.** Perlu arsitektur baru: representasi
   teks yang deterministik untuk blok teks, parser subset markdown (heading, bold/italic,
   list), sinkronisasi dua arah dengan model `TemplateComposition`, dan slash menu yang
   memakai `allBlockDefinitions()` yang sudah ada.
5. **Item table tetap blok khusus.** Angka/tagihan tidak boleh diparsing dari teks bebas;
   `/tabel item` menyisipkan blok `item_table` dan nilai item tetap data terstruktur.
6. **Migrasi komposisi lama.** Semua invoice/template tersimpan (localStorage pengguna)
   memakai schema v2; penambahan field config label harus default-aman via
   `migrateComposition` (Zod `.default()`), tanpa memecah dokumen lama.

## Available Skills

- **pi-subagents** — delegasi ke subagent (single/chain/parallel/async); dipakai untuk
  eksekusi paralel model kecil. **Dipilih pengguna sebagai model eksekusi fase ini.**
- **pwk-writing-plans / pwk-executing-tasks / pwk-verify / pwk-finalizing** — workflow
  rencana → eksekusi TDD → verifikasi 3-pass → ship.
- **pwk-brainstorming / brainstorming** — eksplorasi intent sebelum implementasi.
- **clean-code** — keterbacaan, SRP, disiplin komentar.
- **system-design** — trade-off arsitektur parser/state.
- **frontend-design / impeccable / design-taste-frontend** — kualitas UI sesuai DESIGN.md.
- **source-research** — riset library markdown/editor dengan bukti kode.
- **context7-mcp** — dokumentasi library terkini bila diperlukan.
- **web-browser** — QA visual/interaksi via CDP untuk verifikasi.
- **supabase / supabase-postgres-best-practices** — hanya jika fase SaaS lanjutan dibuka
  (fase ini tidak).

## Goals

1. **Semua teks dokumen editable.** Jadikan label yang hardcoded sebagai config block
   (metadata rows, kolom tabel, subtotal/total, baris bank) dengan default Bahasa Indonesia
   saat ini; tambahkan field data yang hilang (kontak pengirim/penerima, `bankDetails`)
   pada permukaan editing yang sesuai dengan paradigma baru. Sinkronkan renderer HTML + PDF
   dan jaga migrasi komposisi lama.
2. **Demo data netral (John Doe) + reset lokal.** Ganti `fixtures.ts` ke identitas netral
   (John Doe, john.doe@example.com, dsb) dan naikkan versi storage: invoice demo yang belum
   diedit pengguna diganti seed baru; invoice yang sudah diedit dibiarkan utuh.
3. **Dogfood demo invoice.** Invoice demo default adalah invoice DARI BuatInvoice KE pengguna
   baru (mis. "BuatInvoice Pro — bulan pertama" Rp 0 / trial) sehingga pengalaman pertama
   langsung memamerkan produk lewat produk itu sendiri.
4. **Markdown = editor utama.** Satu canvas teks ala Notion untuk mengisi invoice: judul,
   pihak, catatan, terms, dan teks bebas diketik langsung; tabel item disisipkan sebagai blok
   khusus via `/`; panel Data dihapus; Layout/Blocks tetap untuk struktur. Editing harus
   sinkron dua arah dengan komposisi dan preview live tetap akurat untuk A5/A4/Letter.
5. **Slash command `/` untuk sisip blok.** Menu perintah memakai registry blok yang ada
   (`/brand`, `/metadata`, `/pihak`, `/tabel item`, `/total`, `/bank`, `/catatan`,
   `/tanda tangan`, `/divider`, `/spacer`, `/teks`, `/gambar`), keyboard-first, aksesibel.
6. **Eksekusi terorkestrasi.** Implementasi dipecah menjadi task paralel yang dikerjakan
   subagent model kecil (mis. deepseek); orkestrator mereview dan mengintegrasikan.

---

## Instructions for the AI Model

You are receiving this FUSIO.md from a user who wants you to generate a PROMPT.md for an
agentic coding harness (Claude Code, Cursor, etc.). Follow these steps:

1. **Read FUSIO.md carefully.** Understand the current stitch design system, the localStorage
   multi-invoice workspace, the block composition model, and the six goals.
2. **Ask clarifying questions before generating PROMPT.md.** Do not assume details that
   affect scope or architecture. At minimum clarify: the markdown ↔ composition mapping
   (which block types map to text, which stay structured), whether the markdown canvas edits
   a single document text or per-section text, how slash insertion chooses the target
   section/column, the storage-version key name for the John Doe migration, and how
   subagents should split the work without two writers touching the same files.
3. **Generate PROMPT.md.** Each task must be clearly scoped and actionable, ordered by
   dependency, reference concrete files (`src/lib/blocks/types.ts`, `registry.tsx`,
   `inspectors.tsx`, `InvoiceComposer.tsx`, `WorkspaceContext.tsx`, `fixtures.ts`,
   `composition.css`), separate concerns into reviewable phases (schema labels → demo data →
   markdown engine → slash menu → composer integration → polish), and be assignable to
   parallel small-model subagents with exactly one writer per file area.
4. **Preserve invariants.** Financial values only via `calculateInvoice`; invoice keeps a
   composition snapshot; all UI copy in Bahasa Indonesia; design follows `DESIGN.md`;
   keep `renderHtml` and `renderPdf` in lockstep; keep migrations backward compatible.
5. **Include a verification checklist**: `pnpm check`, `pnpm build`, `pnpm check:composition`,
   `pnpm check:data-boundary`, browser QA untuk A5/A4/Letter, slash menu keyboard flow,
   round-trip markdown → dokumen → markdown, migrasi data lama, dan responsif mobile.
