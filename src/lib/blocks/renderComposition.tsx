import type { CSSProperties } from 'react'
import type { Invoice } from '../data/types'
import { googleFontStack } from '../fonts/googleFonts'
import { migrateComposition } from './migrate'
import { getBlockDefinition, type BlockRenderContext } from './registry'
import type { Column, TemplateComposition } from './types'
import './composition.css'

type Props = {
  invoice: Invoice
  composition?: TemplateComposition
  compact?: boolean
  context?: BlockRenderContext
}

function columnGrid(columns: Column[]): string {
  const widths = { auto: '1fr', '1/3': '1fr', '1/2': '1fr', '2/3': '2fr', full: '1fr' }
  return columns.map((column) => widths[column.width]).join(' ')
}

function documentComposition(invoice: Invoice, composition?: TemplateComposition) {
  return migrateComposition(composition ?? invoice.compositionSnapshot ?? invoice.composition ?? invoice.design).composition
}

export function renderComposition(invoice: Invoice, composition?: TemplateComposition, context: BlockRenderContext = {}) {
  const resolved = documentComposition(invoice, composition)

  return resolved.sections.map((section) => (
    <section
      className={`invoice-composition__section invoice-composition__section--${section.role} layout-${section.layout ?? 'default'} page-break-${section.pageBreak}`}
      key={section.id}
      style={{ '--composition-columns': columnGrid(section.columns) } as CSSProperties}
    >
      {section.columns.map((column) => (
        <div className="invoice-composition__column" key={column.id}>
          {column.blocks.filter((block) => block.visible).map((block) => {
            const definition = getBlockDefinition(block.type)
            return <div className={`invoice-composition__block invoice-composition__block--${block.type}`} key={block.id}>{definition.renderHtml(block.config, invoice, context)}</div>
          })}
        </div>
      ))}
    </section>
  ))
}

export function CompositionDocument({ invoice, composition, compact = false, context }: Props) {
  const resolved = documentComposition(invoice, composition)
  return (
    <article
      className={`invoice-composition invoice-composition--${resolved.pageSize.toLowerCase()} ${compact ? 'invoice-composition--compact' : ''}`}
      aria-label={`Invoice ${invoice.invoiceNumber}`}
      style={{ '--composition-font-family': googleFontStack(invoice.design.fontFamily) } as CSSProperties}
    >
      {renderComposition(invoice, resolved, context)}
    </article>
  )
}

export function resolveInvoiceComposition(invoice: Invoice, composition?: TemplateComposition): TemplateComposition {
  return documentComposition(invoice, composition)
}
