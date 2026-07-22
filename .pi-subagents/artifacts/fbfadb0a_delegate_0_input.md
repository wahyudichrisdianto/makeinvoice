# Task for delegate

## Agent C — Markdown Canvas Engine + Pattern-Matcher Registry

Baca `/Users/yu/Spaces/p/makers/invoices/PROMPT.md` bagian **Agent C** dan **Keputusan Arsitektur** poin 1–6.
Juga baca `src/lib/blocks/types.ts` untuk tipe free text, dan `src/lib/blocks/registry.tsx` untuk `allBlockDefinitions` dan `getBlockDefinition`.

### Files yang boleh disentuh
- NEW: `src/lib/markdown/patterns.ts`
- NEW: `src/lib/markdown/shortcuts.ts`
- NEW: `src/lib/markdown/blockSequence.ts`
- NEW: `src/components/app/SectionCanvas.tsx`
- Baca DO NOT WRITE: `src/lib/blocks/types.ts`, `src/lib/blocks/registry.tsx`
- Baca DO NOT WRITE: `src/lib/markdown/types.ts` (PatternMatcher tipe sudah ada dari Phase 0)

### Task 1 — `src/lib/markdown/patterns.ts`

```ts
import type { PatternMatcher } from './types'

export const defaultPatterns: PatternMatcher[] = [
  {
    id: 'heading-1',
    detect: (line) => line.startsWith('# '),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'heading', level: 1, runs: [{ text: line.slice(2).trim() }] }] } }),
  },
  {
    id: 'heading-2',
    detect: (line) => line.startsWith('## '),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'heading', level: 2, runs: [{ text: line.slice(3).trim() }] }] } }),
  },
  {
    id: 'unordered-list',
    detect: (line) => /^[-*]\s/.test(line),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'list', ordered: false, items: [[{ text: line.replace(/^[-*]\s/, '') }]] }] } }),
  },
  {
    id: 'pipe-table',
    detect: (line) => /^\|.+\|$/.test(line) && line.split('|').filter(Boolean).length >= 2,
    build: (line) => {
      const cells = line.split('|').filter((c) => c.trim()).map((c) => c.trim())
      return { blockType: 'content_table', config: { type: 'content_table', rows: [cells] } }
    },
  },
]

export function matchPattern(line: string): PatternMatcher | undefined {
  return defaultPatterns.find((p) => p.detect(line))
}

export function canBuildBlock(line: string): boolean {
  return defaultPatterns.some((p) => p.detect(line))
}
```

### Task 2 — `src/lib/markdown/shortcuts.ts`

```ts
import type { textRunSchema } from '../blocks/types'

type Run = { text: string; bold?: boolean; italic?: boolean }

export function parseInlineFormatting(text: string): Run[] {
  const runs: Run[] = []
  let i = 0
  let current: Run = { text: '' }
  while (i < text.length) {
    // Bold **text**
    if (text.slice(i, i + 2) === '**') {
      if (current.text) { runs.push(current); current = { text: '' } }
      const end = text.indexOf('**', i + 2)
      if (end === -1) { current.text += text.slice(i); break }
      runs.push({ text: text.slice(i + 2, end), bold: true })
      i = end + 2
      continue
    }
    // Italic *text*
    if (text[i] === '*' && text[i + 1] !== '*') {
      if (current.text) { runs.push(current); current = { text: '' } }
      const end = text.indexOf('*', i + 1)
      if (end === -1) { current.text += text[i]; i++; continue }
      runs.push({ text: text.slice(i + 1, end), italic: true })
      i = end + 1
      continue
    }
    current.text += text[i]
    i++
  }
  if (current.text) runs.push(current)
  return runs
}
```

### Task 3 — `src/lib/markdown/blockSequence.ts`

```ts
import type { BlockInstance } from '../blocks/types'

export function blocksToEditableSequence(blocks: BlockInstance[]): BlockInstance[] {
  // For future: map block config to editable text
  return blocks
}

export function editableSequenceToBlocks(sequence: BlockInstance[]): BlockInstance[] {
  return sequence
}
```

### Task 4 — `src/components/app/SectionCanvas.tsx`

Ini komponen utama. Render urutan block dalam satu Section sebagai surface yang bisa diedit:

```tsx
import { useCallback, useState } from 'react'
import type { Invoice } from '../../lib/data/types'
import type { BlockInstance } from '../../lib/blocks/types'
import { getBlockDefinition } from '../../lib/blocks/registry'
import { matchPattern } from '../../lib/markdown/patterns'

type SectionCanvasProps = {
  sectionId: string
  columnId: string
  blocks: BlockInstance[]
  invoice: Invoice
  onUpdateBlocks: (blocks: BlockInstance[]) => void
  onSlashTrigger?: (sectionId: string, columnId: string, blockIndex: number) => void
}

export function SectionCanvas({ sectionId, columnId, blocks, invoice, onUpdateBlocks, onSlashTrigger }: SectionCanvasProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === '/') {
      e.preventDefault()
      onSlashTrigger?.(sectionId, columnId, index)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      // Simple enter → new block after current
      e.preventDefault()
      const newBlock: BlockInstance = { id: `free-text-${Date.now()}`, type: 'free_text', visible: true, config: { type: 'free_text', nodes: [{ kind: 'paragraph', runs: [{ text: '' }] }] } }
      const updated = [...blocks]
      updated.splice(index + 1, 0, newBlock)
      onUpdateBlocks(updated)
      setTimeout(() => setEditingIndex(index + 1), 0)
      return
    }
    if (e.key === 'Backspace' && e.currentTarget.textContent === '' && blocks.length > 1) {
      // Empty block → delete it
      e.preventDefault()
      const updated = blocks.filter((_, i) => i !== index)
      onUpdateBlocks(updated)
      return
    }
  }, [blocks, onUpdateBlocks, onSlashTrigger, sectionId, columnId])

  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>, index: number) => {
    const text = (e.target as HTMLDivElement).textContent || ''
    // Check if this line should be a pattern (convert on blur/enter)
    const line = text.trim()
    if (line && index === editingIndex) {
      const pattern = matchPattern(line)
      if (pattern) {
        const result = pattern.build(line)
        const updated = [...blocks]
        updated[index] = { id: `block-${Date.now()}`, type: result.blockType as any, visible: true, config: result.config }
        onUpdateBlocks(updated)
      }
    }
  }, [blocks, editingIndex, onUpdateBlocks])

  return (
    <div className="section-canvas" role="list" aria-label="Urutan blok">
      {blocks.map((block, index) => {
        const def = getBlockDefinition(block.type)
        if (!def) return null
        return (
          <div key={block.id} className="section-canvas__block" role="listitem" data-type={block.type}>
            <div
              className={`section-canvas__content ${isBlockTextEditable(block.type) ? 'section-canvas__content--editable' : ''}`}
              contentEditable={isBlockTextEditable(block.type)}
              suppressContentEditableWarning
              onInput={(e) => handleInput(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              onFocus={() => setEditingIndex(index)}
              onBlur={() => setEditingIndex(null)}
            >
              {isBlockTextEditable(block.type)
                ? renderTextContent(block)
                : def.renderHtml(block.config, invoice, {})}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function isBlockTextEditable(type: string): boolean {
  return ['free_text', 'notes_terms', 'invoice_title'].includes(type)
}

function renderTextContent(block: BlockInstance): string {
  if (block.type === 'free_text' && block.config) {
    const fc = block.config as any
    if (fc.nodes?.[0]?.kind === 'paragraph') {
      return fc.nodes[0].runs.map((r: any) => r.text).join('')
    }
  }
  if (block.type === 'invoice_title') {
    return (block.config as any)?.label || 'Invoice'
  }
  return ''
}
```

WAJIB: import `Invoice` dari `../../lib/data/types`.

### Invariant
- Jangan duplikasi render logic untuk block terstruktur — panggil `definition.renderHtml()` dari registry (lihat baris where `def.renderHtml(block.config, invoice, {})` dipanggil untuk block non-editable).
- `content_table` hanya lahir dari `|a|b|c|` pattern, bukan dari `/tabel item` (slash).

### Verify
```bash
cd /Users/yu/Spaces/p/makers/invoices && pnpm check && pnpm check:composition
```

## Acceptance Contract
Acceptance level: attested
Completion is not accepted from prose alone. End with a structured acceptance report.

Criteria:
- criterion-1: Return concrete findings with file paths and severity when applicable

Required evidence: review-findings, residual-risks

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