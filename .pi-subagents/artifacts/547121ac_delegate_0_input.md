# Task for delegate

## Phase 0 — Kontrak Schema & Migrasi

Baca `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` — bagian **Phase 0 — Kontrak Schema & Migrasi**. 
Baca juga `/Users/yu/Spaces/p/makers/invoices/FUSIO.md` untuk arsitektur.

Kerjakan task berikut di `/Users/yu/Spaces/p/makers/invoices/`:

### Task A — Editable label fields di `src/lib/blocks/types.ts`

Tambah field label baru di Zod schema, SEMUA dengan `.default()` bahasa Indonesia yang sama dengan hardcoded saat ini:

1. **`invoiceMetadataConfigSchema`**: tambah `invNoLabel`, `issueDateLabel`, `dueDateLabel` (default `'Inv No.'`, `'Tanggal'`, `'Jatuh tempo'`).

2. **`itemTableConfigSchema`**: tambah `descriptionLabel`, `unitCostLabel`, `quantityLabel`, `taxLabel`, `amountLabel` (default `'Deskripsi'`, `'Unit cost'`, `'Qty / rate'`, `'Pajak'`, `'Jumlah'`).

3. **`totalsSummaryConfigSchema`** (cari nama persis di file): tambah `subtotalLabel: z.string().min(1).max(40).default('Subtotal')`, `totalLabel: z.string().min(1).max(40).default('Total')`.

4. **`bankDetailConfigSchema`**: tambah `bankLabel`, `accountNumberLabel`, `accountHolderLabel` (default `'Bank'`, `'No rekening'`, `'Pemilik'`).

### Task B — Extend `partiesConfigSchema`
Tambah `showContact: z.boolean().default(true)`.

### Task C — Extend `freeTextContentSchema`
Di `freeTextNodeSchema` (discriminated union), tambah node heading:
```ts
z.object({ kind: z.literal('heading'), level: z.union([z.literal(1), z.literal(2)]), runs: z.array(z.object({ text: z.string().max(2_000), bold: z.boolean().optional(), italic: z.boolean().optional() })).max(100) })
```

### Task D — New block type `content_table`
1. Tambah `'content_table'` ke `blockTypeSchema` enum.
2. Buat schema di `types.ts`:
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

### Task E — Pattern-matcher contract
Buat `src/lib/markdown/types.ts`:
```ts
export type PatternMatcherResult = { blockType: string; config: Record<string, unknown> }
export type PatternMatcher = { id: string; detect: (line: string) => boolean; build: (line: string) => PatternMatcherResult }
```

### Task F — Migrate
Di `src/lib/blocks/migrate.ts`:
1. Bump `COMPOSITION_SCHEMA_VERSION` ke 3 (kalau sekarang 2).
2. Tambah migrator v2→v3 di `migrateComposition()`.
3. Ekspor `export const SEED_VERSION = 1`.

### Invariant
- `content_table` tidak boleh ada hook ke `calculateInvoice` — hanya `rows: string[][]`.
- Semua default label = bahasa Indonesia yang sama dengan hardcoded sekarang.
- Jangan hapus field yang sudah ada.
- Zod `.default()` untuk field baru — invoice lama tanpa field baru tetap valid.

### Verify setelah semua selesai
```bash
cd /Users/yu/Spaces/p/makers/invoices && pnpm check && pnpm check:composition && pnpm build
```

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