# Task for delegate

## Agent A — Label & Field Editable + Content Table + Style Panel

Baca `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` bagian **Agent A** dan **Phase 0** (schema yang sudah jadi).

### Files yang boleh disentuh
- `src/lib/blocks/registry.tsx`
- `src/lib/blocks/inspectors.tsx`
- NEW: `src/components/app/StylePanel.tsx`

### Task 1 — Ganti label hardcoded jadi baca dari config

Di `registry.tsx`, cari fungsi `render*Html` dan `render*Pdf` untuk block berikut, lalu ganti string hardcoded dengan membaca dari `config`:

1. **Invoice Metadata** (`renderMetadataHtml`, `renderMetadataPdf`): label `'Inv No.'`, `'Tanggal'`, `'Jatuh tempo'` → baca dari `config.invNoLabel`, `config.issueDateLabel`, `config.dueDateLabel` (dengan fallback default ke string hardcoded saat ini).

2. **Item Table** (`renderItemTableHtml`, `renderItemTablePdf` → fungsi `itemColumns`): label `'Deskripsi'`, `'Unit cost'`, `'Qty / rate'`, `'Pajak'`, `'Jumlah'` → baca dari `config.descriptionLabel`, `config.unitCostLabel`, `config.quantityLabel`, `config.taxLabel`, `config.amountLabel`.

3. **Totals Summary** (`renderTotalsHtml`, `renderTotalsPdf`): label `'Subtotal'`, `'Total'` → baca dari `config.subtotalLabel`, `config.totalLabel`.

4. **Bank Detail** (`renderBankHtml`, `renderBankPdf`): label `'Bank'`, `'No rekening'`, `'Pemilik'` → baca dari `config.bankLabel`, `config.accountNumberLabel`, `config.accountHolderLabel`.

**WAJIB**: lakukan di KEDUA renderer (Html dan Pdf) — jangan biarkan salah satu ketinggalan.

### Task 2 — Content Table block registry entry

Di `registry.tsx`, tambah definition untuk `content_table`:
- `type: 'content_table'`, `label: 'Tabel konten'`, `icon: '⊟'`, `group: 'konten'`
- `configSchema` & `defaultConfig`: import dari `./types`
- `renderHtml`: render HTML table sederhana dari `config.rows` (array of array of string). Pake tabel HTML, tiap baris = `<tr><td>cell</td></tr>`. Apply style config jika ada.
- `renderPdf`: render PDF table analog pakai `@react-pdf/renderer` (`View`, `Text`, `StyleSheet`).
- `Inspector`: `ContentTableInspector` dari `./inspectors`
- `pageBreakHint: 'avoid'`

### Task 3 — StylePanel component

Buat `src/components/app/StylePanel.tsx`:

```tsx
type StylePanelProps = {
  config: Record<string, unknown>
  onChange: (style: Record<string, unknown>) => void
}
// Renders Figma-like controls: border radius slider, border width/color, padding, background
// All controls optional, don't crash if config is empty
```

Ini komponen generic yang bisa dipasang ke block mana pun (terima `blockId` + `style config` sebagai props).

### Task 4 — ContentTable inspector

Di `inspectors.tsx`, tambah `ContentTableInspector`:
- Show rows as editable mini-grid (rows input, per-row cells)
- Include StylePanel integration

### Invariant
- `content_table` TIDAK BOLEH memiliki hook ke `calculateInvoice` atau fungsi finansial apa pun.
- KEDUA renderer (Html + Pdf) harus sinkron untuk setiap label.
- Jangan hapus atau ubah block type lain.

### Verify
```bash
cd /Users/yu/Spaces/p/makers/invoices && pnpm check:composition && pnpm check
```

## Acceptance Contract
Acceptance level: attested
Completion is not accepted from prose alone. End with a structured acceptance report.

Criteria:
- criterion-1: Return a concise result and residual risks when applicable

Required evidence: manual-notes, residual-risks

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