# PROMPT.md — BuatInvoice: Markdown Editor + Full Editable + Dogfood Demo

> Sumber: FUSIO.md. Dokumen ini adalah rencana eksekusi untuk agentic coding harness
> (Claude Code / Cursor) dengan orkestrasi subagent paralel via **pi-subagents**.
> Baca dulu `FUSIO.md` di root repo sebelum mulai — dokumen ini mengasumsikan konteks
> arsitektur di sana (stitch design system, localStorage workspace, block composition model).

## Keputusan Arsitektur (sudah dikonfirmasi pengguna — JANGAN diubah tanpa tanya ulang)

1. **Markdown = canvas ala Notion, bukan parser markdown baru.**
   Editor dokumen adalah satu urutan block per Section (ordered list of blocks), sama seperti
   model komposisi yang sudah ada. Yang berubah adalah *cara mengisinya*:
   - **Block teks** (`free_text`, `notes_terms`, `invoice_title`, baris nama/label pada
     `parties`, caption `signature` bila ada) memakai shortcut markdown ringan yang reuse
     `freeTextContentSchema` yang sudah ada (paragraph/list, bold/italic runs) —
     `#`/`##` di awal baris → heading style, `**teks**` → bold, `*teks*` → italic,
     `- ` di awal baris → list. **Tidak perlu parser markdown generik** — cukup deteksi
     shortcut di keydown/input handler yang menulis ke `freeTextContentSchema` (mungkin
     perlu extend dengan node `heading` level 1–2, cek skema saat ini dulu sebelum menambah).
   - **Block terstruktur** (`item_table`, `totals_summary`, `payment_method`, `bank_detail`,
     `invoice_metadata`, `brand_logo`, `image`, `contact`, `divider`, `spacer`) TETAP
     form-driven, TIDAK pernah diparsing dari teks bebas. Masuk ke dokumen hanya lewat
     slash command dan dirender sebagai block registry yang sudah ada (goal 5 di FUSIO.md).
   - Import file `.md` mentah (map `#` → `invoice_title`, paragraf → `free_text`, dst) adalah
     **stretch goal opsional (Phase G)**, bukan bagian dari MVP fase ini.

2. **Dual input mode: slash command ATAU ketik syntax markdown langsung.**
   Selain `/`, canvas juga live-render syntax markdown mentah jadi block yang sesuai —
   contoh: baris `|a|b|c|` (pipe table syntax) langsung jadi block tabel begitu pengguna
   selesai mengetik baris tabel tsb. Ini dijalankan lewat **pattern-matcher registry**
   (lihat poin 5), bukan hardcode per kasus.

3. **Aturan keamanan kalkulasi: `item_table` TIDAK PERNAH lahir dari markdown mentah.**
   Ketik `|a|b|c|` selalu menghasilkan block baru **`content_table`** (generic, tanpa
   kalkulasi, tanpa qty/harga/pajak semantik) — bukan `item_table`. `item_table` yang
   terhubung ke `calculateInvoice` HANYA bisa disisipkan lewat `/tabel item` dengan form
   qty/harga/pajak yang tervalidasi. Ini menjaga invariant FUSIO.md issue #5 (angka/tagihan
   tidak boleh diparsing dari teks bebas) sambil tetap kasih pengalaman "ketik pipe, jadi
   tabel" untuk konten non-finansial (mis. tabel spesifikasi, breakdown non-invoice, dst).

4. **`content_table` punya style panel ala Figma** (border-radius, border width/color,
   padding, background) yang reusable — didesain sebagai `style` object generik di block
   schema, bukan cuma field khusus `content_table`, supaya block lain bisa ikut pakai
   panel yang sama di masa depan tanpa desain ulang.

5. **Pattern-matcher registry dibangun data-driven mulai fase ini, TANPA plugin
   loading/community system.** Registry berisi map `{ pattern (detector) → builder
   (blockType + defaultConfig prefill) }`. Fase ini hanya diisi pattern untuk block yang
   sudah ada + `content_table` baru (`#`/`##` → heading, `**`/`*` → bold/italic,
   `- ` → list, `|a|b|` → `content_table`). Arsitekturnya harus siap di-extend (tinggal
   tambah entry) untuk fase SaaS berikutnya, tapi **build sistem plugin/registrasi dinamis
   pihak ketiga TIDAK termasuk scope fase ini**.

6. **Slash insertion menyisip di posisi kursor** pada section/kolom yang sedang aktif (bukan
   selalu append ke akhir, bukan submenu pilih kolom kecuali kolom benar-benar ambigu di luar
   fokus kursor).

7. **Storage version key untuk migrasi John Doe: `buatinvoice:seedVersion`**
   (key baru, terpisah dari versi schema komposisi yang sudah dikelola `migrate.ts`).
   Aturan: saat load, jika invoice demo cocok dengan seed lama (belum diedit — bandingkan
   snapshot komposisi seed lama vs komposisi tersimpan) DAN `seedVersion` tersimpan < versi
   kode saat ini → ganti dengan seed baru. Invoice yang sudah diedit pengguna (komposisi
   berbeda dari seed asal) tidak pernah disentuh, terlepas dari `seedVersion`.

8. **Eksekusi paralel per fitur/goal**, satu penulis per area file (lihat pembagian task di
   bawah). Tidak ada dua subagent menyentuh file yang sama di fase yang sama.

---

## Pembagian Task (dependency-ordered, subagent = pi-subagents chain/parallel)

### Phase 0 — Kontrak Schema & Migrasi (sequential, single owner, WAJIB selesai duluan)

**Owner: Agent-Schema**

Files: `src/lib/blocks/types.ts`, `src/lib/blocks/migrate.ts`, `scripts/verify-composition.ts`,
`src/lib/invoice/types.ts` (jika ada, cek dulu).

- Tambah field config yang saat ini hardcoded jadi Zod schema dengan `.default()` bahasa
  Indonesia saat ini:
  - `invoice_metadata`: label baris (`Inv No.`, `Tanggal`, `Jatuh tempo`) jadi field editable.
  - `item_table`: label kolom (`Deskripsi`, `Unit cost`, `Qty / rate`, `Pajak`, `Jumlah`) via
    `itemColumns` yang sudah ada — pastikan semua kolom masuk config, bukan cuma sebagian.
  - `totals_summary`: label `Subtotal`/`Total`.
  - `bank_detail`: label baris (`Bank`, `No rekening`, `Pemilik`).
- Tambah field data yang belum ada tempatnya: email/website/alamat pengirim & penerima
  (perluas `parties` config), `bankDetails`, `contactOverride` — sesuaikan ke block/data
  model yang paling relevan (cek dulu apakah ini milik composition config atau invoice data).
- Jika shortcut markdown butuh heading, extend `freeTextContentSchema` dengan node
  `heading` (level 1–2) — jaga backward compatible (default tanpa heading = paragraph biasa).
- Tambah tipe block baru **`content_table`** ke `types.ts` (Zod schema): rows/cols generic
  (array of array of string, tanpa semantik qty/harga/pajak), tanpa hook ke
  `calculateInvoice`. Tegaskan lewat komentar/nama field bahwa block ini TIDAK BOLEH pernah
  disambungkan ke kalkulasi finansial.
- Tambah field **`style`** generik (opsional, `.default()` aman) yang bisa dipasang ke block
  mana pun: `borderRadius`, `borderWidth`, `borderColor`, `padding`, `background` — dipakai
  duluan oleh `content_table`, tapi schema-nya reusable, bukan field khusus milik satu block.
- Definisikan kontrak tipe untuk **pattern-matcher registry** (dipakai Agent C):
  `{ id, detect: (line: string) => boolean, build: (line: string) => { blockType, config } }`
  — taruh tipe ini di `types.ts` atau file kontrak terpisah, biar Agent C & Agent A yang isi
  implementasinya tidak salah bentuk.
- Bump versi komposisi di `migrate.ts`, tambah migrator baru yang mengisi default untuk semua
  field baru di atas. Tambah/kunci `buatinvoice:seedVersion` sebagai konstanta yang diekspor
  supaya Agent-Demo bisa reuse.
- Jalankan `pnpm check:composition` sampai hijau sebelum handoff ke phase berikutnya.

**Gate:** Phase 1 (Agent A–D) tidak boleh mulai sebelum Phase 0 merge & `pnpm check:composition` lolos.

---

### Phase 1 — Paralel penuh, 4 subagent, tidak saling sentuh file

**Agent A — Label & Field Editable + Content Table + Style Panel (Goal 1 + fitur baru)**
Files: `src/lib/blocks/registry.tsx`, `src/lib/blocks/inspectors.tsx`, komponen baru
`src/components/app/StylePanel.tsx` (atau lokasi setara).
- Ganti semua label hardcoded yang disebut di Phase 0 jadi baca dari config, di KEDUA
  `renderHtml` dan `renderPdf` (harus lockstep, jangan biarkan salah satu ketinggalan).
- Tambah field inspector (`composer-field(s)`) untuk config/data baru dari Phase 0.
- Implement block registry entry baru **`content_table`**: `renderHtml`, `renderPdf`,
  `Inspector`, `defaultConfig` — generic table rows/cols, tanpa kalkulasi apa pun. Pastikan
  tidak ada jalur kode yang membaca `content_table` ke `calculateInvoice`.
- Bangun **`StylePanel`** (ala Figma: border-radius, border width/color, padding,
  background) yang membaca/menulis field `style` generik dari Phase 0. Mulai dipasang untuk
  `content_table`, tapi komponennya harus block-agnostic supaya block lain gampang
  mengadopsi (terima `blockId` + `style config` sebagai props, bukan hardcode ke satu block).
- Tidak menyentuh `InvoiceComposer.tsx` atau file markdown/slash (itu Agent C/D/E).

**Agent B — Demo Data Netral + Dogfood + Migrasi Seed (Goal 2 & 3)**
Files: `src/lib/invoice/fixtures.ts`, `src/lib/data/*` atau `WorkspaceContext.tsx` khusus
bagian seeding (koordinasi dengan Agent E kalau ada overlap di `WorkspaceContext.tsx` —
kalau bentrok, Agent B pegang bagian seed-check saja, Agent E pegang sisanya).
- `demoInvoice` → identitas netral John Doe (nama, email `john.doe@example.com`, dst) untuk
  SEMUA field termasuk `bankDetails`.
- Buat invoice dogfood baru: "BuatInvoice Pro — bulan pertama", dari BuatInvoice ke pengguna
  baru, total Rp 0 / trial, dipakai sebagai seed default (ganti/gabung dengan `demoInvoice`
  sesuai kebutuhan route dashboard "Mulai baru").
- Implement pengecekan `buatinvoice:seedVersion` di titik load workspace: seed lama yang belum
  diedit → replace; yang sudah diedit → biarkan. Ikuti kontrak dari Phase 0.
- `invoiceTemplates` (3 preset) tidak perlu nama pribadi — audit juga, ganti kalau ada.

**Agent C — Markdown/Notion Canvas Engine + Pattern-Matcher Registry (Goal 4, bagian mesin)**
Files baru: `src/lib/markdown/` (mis. `shortcuts.ts`, `blockSequence.ts` — bridging
urutan block per Section ke representasi yang dipakai canvas, `patterns.ts` — pattern-matcher
registry), extend `freeTextContentSchema` sudah dikerjakan Agent 0, di sini tinggal dipakai.
- Implement detection shortcut markdown (`#`, `**`, `*`, `- `) di block teks, tulis ke
  `freeTextContentSchema` yang sudah diperluas.
- Implement **pattern-matcher registry** (`patterns.ts`) sesuai kontrak tipe dari Phase 0:
  daftar `{ id, detect, build }` data-driven. Isi minimal: heading/bold/italic/list (reuse
  logic shortcut di atas kalau relevan) + entry `content_table` (`detect`: baris cocok
  pipe-table syntax `|a|b|c|`, `build`: hasilkan `blockType: "content_table"` + config rows
  dari parsing sel-sel pipe). Registry ini yang dipanggil canvas saat user mengetik markdown
  mentah (bukan slash) — desain harus gampang ditambah entry baru tanpa mengubah canvas core.
- Buat komponen canvas (mis. `NotionCanvas.tsx` / `SectionCanvas.tsx`) yang me-render urutan
  block dalam satu Section sebagai continuous editable surface — reuse `allBlockDefinitions()`
  dari registry untuk block terstruktur, JANGAN duplikasi render logic (panggil
  `renderHtml`/preview yang sudah ada untuk block terstruktur, canvas ini hanya menambah
  pengalaman ketik-di-tempat untuk block teks + titik sisip untuk slash command + deteksi
  pattern-matcher).
- Ekspos interface/hook jelas (mis. `useSectionCanvas(sectionId)`, event `onSlashTrigger`)
  supaya Agent D bisa integrasi tanpa menyentuh file Agent C.
- TIDAK menyentuh `registry.tsx` (renderer, termasuk `content_table`, tetap milik Agent A) —
  Agent C hanya mengimpor & memanggil block registry yang sudah ada, tidak mendefinisikannya.

**Agent D — Slash Command Menu (Goal 5)**
Files baru: `src/components/app/SlashMenu.tsx` (atau lokasi setara), hook insersi.
- Menu keyboard-first: `/brand`, `/metadata`, `/pihak`, `/tabel item`, `/total`, `/bank`,
  `/catatan`, `/tanda tangan`, `/divider`, `/spacer`, `/teks`, `/gambar` — mapping ke
  `allBlockDefinitions()` yang ada di registry (jangan hardcode daftar terpisah yang bisa
  drift dari registry asli).
- Insersi di posisi kursor pada section/kolom aktif (sesuai keputusan #6 di atas). Kalau
  section punya >1 kolom dan kursor tidak dalam salah satu kolom (mis. di title area),
  fallback ke kolom pertama section tsb — jangan block user dengan modal kecuali benar-benar
  perlu.
- Depends on: interface dari Agent C (`onSlashTrigger` dkk). Kalau Phase 0/C belum selesai,
  boleh mulai dengan stub interface yang disepakati di awal, integrasi penuh menyusul.
- Aksesibilitas: arrow-key nav, Enter select, Esc close, screen-reader label.

---

### Phase 2 — Integrasi Composer (sequential setelah A, C, D selesai)

**Agent E — Composer Integration & Panel Data Removal**
Files: `src/components/app/InvoiceComposer.tsx`, (koordinasi dengan Agent B kalau ada overlap
di `WorkspaceContext.tsx`).
- Hapus mode/tab `01 Data` (`DataPanel`), pastikan semua data yang tadinya diisi lewat form
  Data kini bisa diisi lewat canvas markdown + slash (dari input pihak, catatan, s/d field
  baru dari Phase 0 yang relevan sebagai teks).
- Pertahankan tab `Layout` (ukuran halaman, font, section) dan `Blocks` (palette + outline +
  inspector) — ini tetap terpisah dari canvas markdown, untuk kontrol struktur non-teks.
- Pasang `NotionCanvas`/`SectionCanvas` dari Agent C sebagai permukaan utama pengisian per
  Section, dengan trigger slash dari Agent D terpasang di titik yang tepat.
- Preview live tetap akurat untuk A5/A4/Letter — regresi-cek manual di sini krusial.

### Phase 3 — Polish (opsional, sequential kecil setelah Phase 2 hijau)

**Agent F — CSS/Responsif**
Files: `composition.css` dan CSS terkait canvas/slash-menu baru.
- Ikuti `DESIGN.md` (tanpa gradasi, tanpa pure black, pastel semantik, mono untuk metadata).
- Cek responsif mobile untuk canvas + slash menu (posisi menu, touch target).

### Phase G — Stretch (opsional, hanya kalau waktu/scope mengizinkan)

- Import file `.md` mentah → mapping otomatis ke urutan block (heading → `invoice_title`,
  paragraf → `free_text`, dst). Jangan mulai sebelum Phase 0–2 stabil.

---

## Invariant yang WAJIB dijaga di semua phase

- Perhitungan finansial hanya lewat `calculateInvoice` — block/canvas tidak pernah
  menghitung ulang subtotal/total sendiri.
- `content_table` TIDAK PERNAH terhubung ke `calculateInvoice` atau logic finansial apa pun,
  di semua layer (schema, registry, pattern-matcher). Mengetik pipe-table syntax mentah TIDAK
  PERNAH menghasilkan `item_table` — hanya `/tabel item` (slash, form tervalidasi) yang boleh.
- Invoice tersimpan sebagai snapshot komposisi — perubahan template/registry tidak boleh
  mengubah dokumen lama yang sudah tersimpan.
- Semua copy UI Bahasa Indonesia, tanpa emoji.
- `renderHtml` dan `renderPdf` di `registry.tsx` harus tetap lockstep untuk setiap label baru.
- Tidak ada `supabase.from(` di luar `src/lib/data/` (project sudah localStorage-only, tapi
  boundary check tetap harus lolos kalau masih ada sisa referensi).
- Migrasi (`migrate.ts`) harus backward compatible — invoice lama tanpa field baru harus tetap
  bisa dibuka tanpa crash, terisi default dari `.default()`.

## Checklist Verifikasi (jalankan sebelum tiap merge/handoff antar phase)

- [ ] `pnpm check` (astro check)
- [ ] `pnpm build`
- [ ] `pnpm check:composition`
- [ ] `pnpm check:data-boundary`
- [ ] QA visual browser (pakai skill `web-browser`) untuk A5/A4/Letter — preview & cetak &
      export PDF konsisten dengan label baru
- [ ] Slash menu: keyboard-only flow lengkap (buka, filter, navigasi, pilih, Esc)
- [ ] Round-trip: ketik markdown shortcut di canvas → cek hasil di block teks → cek preview →
      cek tidak ada data hilang saat reload (localStorage)
- [ ] Ketik `|a|b|c|` di canvas → hasil block adalah `content_table`, BUKAN `item_table` —
      pastikan tidak ada jalur yang membawa nilainya ke `calculateInvoice`
- [ ] `content_table` StylePanel: ubah border-radius/border/padding/background → berubah di
      preview HTML dan tetap konsisten di export PDF
- [ ] Pattern-matcher registry: tambah satu entry dummy baru (mis. detect `> `) tanpa
      mengubah `NotionCanvas.tsx` core — pastikan arsitekturnya memang gampang di-extend
- [ ] Migrasi data lama: buat komposisi v-lama secara manual (sebelum Phase 0), pastikan
      terbuka tanpa error setelah semua phase selesai
- [ ] Migrasi seed John Doe: skenario (a) invoice demo belum diedit → ter-replace,
      (b) invoice demo sudah diedit user → tidak tersentuh
- [ ] Responsif mobile untuk canvas + slash menu

## Catatan Orkestrasi untuk pi-subagents

- Jalankan Phase 0 sebagai single-agent sequential run dulu (bukan paralel) — ini kontrak
  yang jadi fondasi semua agent lain, kesalahan di sini menular ke semua phase.
- Phase 1 (Agent A–D): jalankan sebagai parallel/async chain, masing-masing dengan scope file
  di atas sebagai *hard boundary* — kalau ada kebutuhan menyentuh file di luar scope-nya,
  agent harus stop dan lapor ke orkestrator, bukan langsung edit.
- Orkestrator review tiap output subagent terhadap invariant di atas sebelum merge, khususnya
  cek `renderHtml`/`renderPdf` lockstep (kesalahan paling gampang lolos review model kecil).
- Phase 2 (Agent E) baru mulai setelah A, C, D lolos review orkestrator — bukan setelah
  masing-masing agent "selesai ngetik", tapi setelah verified.
