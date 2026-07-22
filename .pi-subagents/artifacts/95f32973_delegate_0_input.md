# Task for delegate

## Agent B — Demo Data Netral + Dogfood Seed + SeedVersion Check

Baca `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` bagian **Agent B** dan **Phase 0**.
Juga baca `/Users/yu/Spaces/p/makers/invoices/src/lib/blocks/migrate.ts` — `SEED_VERSION = 1` sudah ada.

### Files yang boleh disentuh
- `src/lib/invoice/fixtures.ts`
- `src/components/app/WorkspaceContext.tsx`

### Task 1 — Edit `src/lib/invoice/fixtures.ts`

Ubah `demoInvoice`:
- `seller.name`: `'John Doe'`
- `seller.email`: `'john.doe@example.com'`
- `seller.website`: `'acme.co'`
- `buyer.name`: `'PT Acme Corp'`
- `bankDetails.accountHolder`: `'John Doe'`

Tambah export baru `dogfoodInvoice`:
```ts
export const dogfoodInvoice: Invoice = {
  ...clone(demoInvoice),
  id: 'invoice-dogfood',
  invoiceNumber: 'TRIAL/001',
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  seller: { name: 'BuatInvoice', email: 'hello@buatinvoice.id', website: 'buatinvoice.id' },
  buyer: { name: 'Pengguna Baru' },
  items: [{ id: 'trial-item', description: 'BuatInvoice Pro — bulan pertama', unitCost: 0, quantity: 1 }],
  defaultTaxRate: 0,
  notes: 'Selamat datang! Invoice ini adalah contoh yang dibuat otomatis oleh BuatInvoice.',
  bankDetails: { bank: 'BCA', accountNumber: '123 456 7890', accountHolder: 'BuatInvoice' },
  status: 'draft',
  design: invoiceTemplates[0],
}
```
Import `Invoice` dari `'../data/types'` dan `resolveInvoiceComposition` dari `'../../lib/blocks/renderComposition'`. Set `composition` hasil resolve.

**Semua field yang tidak disebut TETAP dari clone demoInvoice** (jangan lost field).

### Task 2 — SeedVersion check di WorkspaceContext

Di `src/components/app/WorkspaceContext.tsx`:

1. Import `SEED_VERSION` dari `'../../lib/blocks/migrate'`.
2. Import `dogfoodInvoice` dari `'../../lib/invoice/fixtures'`.
3. Di dalam `seedInvoices()`, setelah mendeteksi bahwa localStorage BARU (tidak ada legacy), gunakan `dogfoodInvoice` sebagai seed instead of demoInvoice:
   ```ts
   if (!stored && !legacy) {
     // Fresh install
     const demo = withComposition(clone(dogfoodInvoice))
     return [{ ...demo, createdAt: now, updatedAt: now }]
   }
   ```
4. Tambah useEffect terpisah untuk seed version check:
   ```ts
   useEffect(() => {
     const storedVersion = parseInt(localStorage.getItem('buatinvoice:seedVersion') ?? '0')
     if (storedVersion < SEED_VERSION) {
       // Find old unedited demo (invoice with seller name 'Wahyudi')
       setInvoices((current) => current.map((inv) => {
         if (inv.seller.name === 'Wahyudi Chrisdianto' || inv.id === 'invoice-nomads') {
           // Replace with dogfood invoice — user hasn't customized yet
           const dogfood = withComposition(clone(dogfoodInvoice))
           return { ...dogfood, updatedAt: new Date().toISOString() }
         }
         return inv
       }))
       localStorage.setItem('buatinvoice:seedVersion', String(SEED_VERSION))
     }
   }, [])
   ```

5. Export `seedVersion` di context value? Tidak perlu — cukup simpan ke localStorage.

### Invariant
- Pastikan `withComposition` dipanggil untuk dogfoodInvoice (import dari `../../lib/blocks/renderComposition`).
- Jangan ubah logika CRUD atau file lain di WorkspaceContext.

### Verify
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