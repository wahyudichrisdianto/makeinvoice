# Task for delegate

## Agent D — Slash Command Menu

Baca `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` bagian **Agent D** dan **Keputusan Arsitektur** poin 1–6.

### Files yang boleh disentuh
- NEW: `src/components/app/SlashMenu.tsx`
- `src/components/app/app.css` — tambah CSS SlashMenu

### Task — SlashMenu Component

Buat `src/components/app/SlashMenu.tsx` dengan konten persis berikut:

```tsx
import { useEffect, useRef, useState } from 'react'

type SlashMenuItem = {
  id: string
  label: string
  description: string
  blockType: string
  getDefaultConfig: () => Record<string, unknown>
}

function getSlashItems(): SlashMenuItem[] {
  return [
    { id: 'brand', label: 'Brand / Logo', description: 'Logo atau teks identitas', blockType: 'brand_logo', getDefaultConfig: () => ({ type: 'brand_logo', alignment: 'left', maxWidth: 112 }) },
    { id: 'metadata', label: 'Metadata invoice', description: 'Nomor, tanggal, jatuh tempo', blockType: 'invoice_metadata', getDefaultConfig: () => ({ type: 'invoice_metadata', showNumber: true, showIssueDate: true, showDueDate: true, alignment: 'right' }) },
    { id: 'parties', label: 'Pihak', description: 'Dari dan tagih ke', blockType: 'parties', getDefaultConfig: () => ({ type: 'parties', showSeller: true, showBuyer: true, sellerLabel: 'From', buyerLabel: 'Bill to', emphasis: 'buyer' }) },
    { id: 'item-table', label: 'Tabel item', description: 'Item invoice dengan kalkulasi', blockType: 'item_table', getDefaultConfig: () => ({ type: 'item_table', showUnitCost: true, showQuantity: true, showTax: true, showAmount: true, headerStyle: 'rule' }) },
    { id: 'totals', label: 'Total', description: 'Subtotal dan total', blockType: 'totals_summary', getDefaultConfig: () => ({ type: 'totals_summary', showSubtotal: true, showTax: true, totalLabel: 'Total', alignment: 'right' }) },
    { id: 'bank', label: 'Pembayaran', description: 'Informasi rekening', blockType: 'bank_detail', getDefaultConfig: () => ({ type: 'bank_detail', label: 'Informasi pembayaran', alignment: 'left' }) },
    { id: 'notes', label: 'Catatan', description: 'Catatan atau terms', blockType: 'notes_terms', getDefaultConfig: () => ({ type: 'notes_terms', label: 'Catatan', style: 'rule' }) },
    { id: 'signature', label: 'Tanda tangan', description: 'Nama, jabatan, gambar', blockType: 'signature', getDefaultConfig: () => ({ type: 'signature' }) },
    { id: 'divider', label: 'Pemisah', description: 'Garis horizontal', blockType: 'divider', getDefaultConfig: () => ({ type: 'divider', style: 'solid', weight: 'thin' }) },
    { id: 'spacer', label: 'Spasi', description: 'Jarak vertikal', blockType: 'spacer', getDefaultConfig: () => ({ type: 'spacer', size: 'md' }) },
    { id: 'free-text', label: 'Teks bebas', description: 'Paragraf dengan formatting', blockType: 'free_text', getDefaultConfig: () => ({ type: 'free_text', content: { nodes: [{ kind: 'paragraph', runs: [{ text: '' }] }] }, alignment: 'left' }) },
    { id: 'image', label: 'Gambar', description: 'Upload gambar', blockType: 'image', getDefaultConfig: () => ({ type: 'image', alignment: 'left', maxWidth: 160 }) },
    { id: 'contact', label: 'Kontak', description: 'Informasi kontak', blockType: 'contact', getDefaultConfig: () => ({ type: 'contact', alignment: 'left' }) },
    { id: 'content-table', label: 'Tabel konten', description: 'Tabel generik non-finansial', blockType: 'content_table', getDefaultConfig: () => ({ type: 'content_table', rows: [['']] }) },
  ]
}

type SlashMenuProps = {
  position?: { x: number; y: number }
  onSelect: (blockType: string, config: Record<string, unknown>) => void
  onClose: () => void
}

export function SlashMenu({ position, onSelect, onClose }: SlashMenuProps) {
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const items = getSlashItems().filter((item) => item.label.toLowerCase().includes(search.toLowerCase()) || item.description.toLowerCase().includes(search.toLowerCase()))

  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => { setSelectedIndex(0) }, [search])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex((prev) => Math.max(prev - 1, 0)) }
      if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault()
        const item = items[selectedIndex]
        onSelect(item.blockType, item.getDefaultConfig())
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [items, selectedIndex, onSelect, onClose])

  return (
    <div className="slash-menu" role="dialog" aria-label="Sisip blok" style={position ? { position: 'fixed', left: position.x, top: position.y, zIndex: 100 } : undefined}>
      <input ref={inputRef} className="slash-menu__search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari blok…" autoFocus />
      <ul className="slash-menu__list" role="listbox" aria-label="Blok tersedia">
        {items.map((item, i) => (
          <li
            key={item.id}
            role="option"
            aria-selected={i === selectedIndex}
            data-selected={i === selectedIndex || undefined}
            onClick={() => { onSelect(item.blockType, item.getDefaultConfig()); onClose() }}
            onMouseEnter={() => setSelectedIndex(i)}
          >
            <strong>{item.label}</strong>
            <span>{item.description}</span>
          </li>
        ))}
        {!items.length && <li className="slash-menu__empty" role="option" aria-disabled>Blok tidak ditemukan</li>}
      </ul>
    </div>
  )
}

export function allSlashBlockTypes(): string[] {
  return getSlashItems().map((item) => item.blockType)
}
```

### CSS — tambah di akhir `src/components/app/app.css`:

```css
.slash-menu { display: grid; min-width: 260px; border: 1px solid var(--pill-line); border-radius: 14px; background: var(--paper); box-shadow: 0 12px 24px rgb(63 57 46 / .16); overflow: hidden; }
.slash-menu__search { border: 0; padding: 12px 14px; font: inherit; font-size: 12px; outline: 0; border-bottom: 1px solid var(--soft-line); }
.slash-menu__list { display: grid; gap: 2px; margin: 0; padding: 6px; list-style: none; max-height: 300px; overflow-y: auto; }
.slash-menu__list li { display: grid; gap: 2px; padding: 8px 10px; border-radius: 8px; cursor: pointer; }
.slash-menu__list li strong { font-size: 12px; font-weight: 600; }
.slash-menu__list li span { font-size: 10px; color: var(--muted); }
.slash-menu__list li[data-selected] { background: var(--sand); }
.slash-menu__empty { color: var(--muted); font-size: 11px; padding: 14px; text-align: center; }
```

### Invariant
- Daftar menu hardcoded di atas — PASTIKAN nama dan default config sinkron dengan `allBlockDefinitions()` di registry. Default config harus punya `type` yang cocok.
- Keyboard-only flow: `/` trigger, ketik filter, arrow nav, Enter select, Esc close — WAJIB lengkap.

### Verify
```bash
cd /Users/yu/Spaces/p/makers/invoices && pnpm check && pnpm check:composition && pnpm build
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