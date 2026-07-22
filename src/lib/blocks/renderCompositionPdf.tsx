import { Document, Page, StyleSheet, View } from '@react-pdf/renderer'
import type { Invoice } from '../data/types'
import { getBlockDefinition, type BlockRenderContext } from './registry'
import { pdfFontFamily } from '../fonts/pdfGoogleFonts'
import { resolveInvoiceComposition } from './renderComposition'
import type { Column, PageSize, TemplateComposition } from './types'

type Props = {
  invoice: Invoice
  composition?: TemplateComposition
  context?: BlockRenderContext
}

const pageDimensions: Record<PageSize, [number, number]> = {
  A5: [420, 595],
  A4: [595, 842],
  LETTER: [612, 792],
}

const styles = StyleSheet.create({
  page: { paddingTop: 34, paddingRight: 34, paddingBottom: 34, paddingLeft: 34, color: '#11202e', fontFamily: 'Helvetica', fontSize: 8 },
  section: { flexDirection: 'row', gap: 14, marginBottom: 16 },
  column: { gap: 8 },
})

function columnFlex(column: Column) {
  return { auto: 1, '1/3': 1, '1/2': 1, '2/3': 2, full: 1 }[column.width]
}

export function renderCompositionPdf(invoice: Invoice, composition?: TemplateComposition, context: BlockRenderContext = {}) {
  const resolved = resolveInvoiceComposition(invoice, composition)
  return (
    <Document title={invoice.invoiceNumber} author={invoice.seller.name}>
      <Page size={pageDimensions[resolved.pageSize]} style={[styles.page, { fontFamily: pdfFontFamily(invoice.design.fontFamily) }]} wrap>
        {resolved.sections.map((section) => (
          <View key={section.id} style={styles.section} wrap={section.pageBreak !== 'avoid'} minPresenceAhead={section.pageBreak === 'avoid' ? 48 : undefined}>
            {section.columns.map((column) => (
              <View key={column.id} style={[styles.column, { flex: columnFlex(column) }]}>
                {column.blocks.filter((block) => block.visible).map((block) => {
                  const definition = getBlockDefinition(block.type)
                  return <View key={block.id} wrap={definition.pageBreakHint !== 'avoid'}>{definition.renderPdf(block.config, invoice, context)}</View>
                })}
              </View>
            ))}
          </View>
        ))}
      </Page>
    </Document>
  )
}

export function PdfCompositionDocument({ invoice, composition, context }: Props) {
  return renderCompositionPdf(invoice, composition, context)
}
