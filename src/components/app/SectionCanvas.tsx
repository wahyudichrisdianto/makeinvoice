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
      const newBlock: BlockInstance = { id: `free-text-${Date.now()}`, type: 'free_text', visible: true, config: { type: 'free_text' as const, content: { nodes: [{ kind: 'paragraph', runs: [{ text: '' }] }] }, alignment: 'left' as const } }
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
        updated[index] = { id: `block-${Date.now()}`, type: result.blockType as any, visible: true, config: result.config as any }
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
