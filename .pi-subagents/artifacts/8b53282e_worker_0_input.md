# Task for worker

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
## Phase 0 — Kontrak Schema & Migrasi

Baca dulu `/Users/yu/Spaces/p/makers/invoices/FUSIO.md` dan `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` untuk konteks. Ini Phase 0 — fondasi schema yang WAJIB selesai sebelum agent lain bisa mulai.

### Task A — Editable label fields di `src/lib/blocks/types.ts`

Tambah field label baru di Zod schema berikut, SEMUA dengan `.default()` bahasa Indonesia yang sama dengan hardcoded saat ini:

1. **`invoiceMetadataConfigSchema`**: tambah `invNoLabel: z.string().min(1).max(40).default('Inv No.')`, `issueDateLabel: z.string().min(1).max(40).default('Tanggal')`, `dueDateLabel: z.string().min(1).max(40).default('Jatuh tempo')`, ditambah `alignment` sudah ada.

2. **`itemTableConfigSchema`**: tambah `descriptionLabel: z.string().min(1).max(40).default('Deskripsi')`, `unitCostLabel: z.string().min(1).max(40).default('Unit cost')`, `quantityLabel: z.string().min(1).max(40).default('Qty / rate')`, `taxLabel: z.string().min(1).max(40).default('Pajak')`, `amountLabel: z.string().min(1).max(40).default('Jumlah')`. Plus showUnitCost/showQuantity/showTax/showAmount + headerStyle yang sudah ada.

3. **`totalsSummaryConfigSchema`** (cari nama persisnya di file — mungkin `totals_summary_config`): tambah `subtotalLabel: z.string().min(1).max(40).default('Subtotal')`, `totalLabel: z.string().min(1).max(40).default('Total')`.

4. **`bankDetailConfigSchema`**: tambah `bankLabel: z.string().min(1).max(40).default('Bank')`, `accountNumberLabel: z.string().min(1).max(40).default('No rekening')`, `accountHolderLabel: z.string().min(1).max(40).default('Pemilik')`.

### Task B — Extend parties config

Di `partiesConfigSchema`, tambah `showContact: z.boolean().default(true)` (mengatur tampilan email/website/address di bawah nama).

### Task C — Extend `freeTextContentSchema` dengan heading node

Di `freeTextNodeSchema` (discriminated union), tambah:
```ts
z.object({ kind: z.literal('heading'), level: z.union([z.literal(1), z.literal(2)]), runs: z.array(textRunSchema).max(100) })
```

### Task D — New block type `content_table`

1. Di `blockTypeSchema` enum, tambah `'content_table'`.
2. Buat schema baru di `types.ts`:
```ts
export const styleConfigSchema = z.object({
  borderRadius: z.number().min(0).max(24).default(0).optional(),
  borderWidth: z.number().min(0).max(10).default(0).optional(),
  borderColor: z.string().optional(),
  padding: z.number().min(0).max(48).default(0).optional(),
  background: z.string().optional(),
}).optional()

export const contentTableConfigSchema = z.object({
  type: z.literal('content_table'),
  rows: z.array(z.array(z.string())).default([]),
  style: styleConfigSchema,
})
```
3. Tambah `contentTableConfigSchema` ke `blockConfigSchema` union.

### Task E — Pattern-matcher contract types

Buat file baru `src/lib/markdown/types.ts`:
```ts
export type PatternMatcherResult = { blockType: string; config: Record<string, unknown> }
export type PatternMatcher = { id: string; detect: (line: string) => boolean; build: (line: string) => PatternMatcherResult }
```

### Task F — Migrate + SeedVersion

Di `src/lib/blocks/migrate.ts`:
1. Cari `COMPOSITION_SCHEMA_VERSION` — bump ke 3 (kalau sekarang 2).
2. Tambah migrator v2→v3 yang mengisi default field baru (Zod `.default()` sudah handle, jadi mungkin kosong saja). Setidaknya pastikan ada case untuk v3 di `migrateComposition()`.
3. Ekspor `export const SEED_VERSION = 1`.

### Files yang boleh disentuh
- `src/lib/blocks/types.ts` — schema
- `src/lib/blocks/migrate.ts` — version + migrator
- NEW `src/lib/markdown/types.ts` — pattern types

### Invariant yang WAJIB
- `content_table` boleh divalidasi oleh Zod, tapi TIDAK BOLEH memiliki hook ke `calculateInvoice` atau fungsi finansial apa pun. Schema-nya hanya `rows: string[][]` + style.
- Jangan ubah `blockType` name atau index — hanya tambah ke union.
- Jangan hapus field yang sudah ada di schema.
- Semua default label HARUS bahasa Indonesia sesuai hardcoded saat ini.

### Verify
```bash
cd /Users/yu/Spaces/p/makers/invoices && pnpm check && pnpm check:composition && pnpm build
```
Pastikan lolos.

## Acceptance Contract
Acceptance level: reviewed
Completion is not accepted from prose alone. End with a structured acceptance report.

Criteria:
- criterion-1: Implement the requested change without widening scope
- criterion-2: Return evidence sufficient for an independent acceptance review

Required evidence: changed-files, tests-added, commands-run, validation-output, residual-risks, no-staged-files

Review gate: required by reviewer.

Finish with a fenced JSON block tagged `acceptance-report` in this shape:
Use empty arrays when no items apply; array fields contain strings unless object entries are shown.
`criteriaSatisfied[].status` must be exactly one of: satisfied, not-satisfied, not-applicable.
`commandsRun[].result` must be exactly one of: passed, failed, not-run.
`manualNotes` and `notes` are optional strings; an empty string means no note and does not satisfy `manual-notes` evidence.
```acceptance-report
{
  "criteriaSatisfied": [
    {
      "id": "criterion-1",
      "status": "satisfied",
      "evidence": "specific proof"
    },
    {
      "id": "criterion-2",
      "status": "satisfied",
      "evidence": "specific proof"
    }
  ],
  "changedFiles": [
    "src/file.ts"
  ],
  "testsAddedOrUpdated": [
    "test/file.test.ts"
  ],
  "commandsRun": [
    {
      "command": "command",
      "result": "passed",
      "summary": "short result"
    }
  ],
  "validationOutput": [
    "validation output or concise summary"
  ],
  "residualRisks": [
    "none"
  ],
  "noStagedFiles": true,
  "diffSummary": "short description of the diff",
  "reviewFindings": [
    "blocker: file.ts:12 - issue found, or no blockers"
  ],
  "manualNotes": "anything else the parent should know"
}
```