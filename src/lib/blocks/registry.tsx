import { Image as PdfImage, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { calculateInvoice, formatCurrency, formatDate } from '../invoice/calculate'
import type { Invoice } from '../data/types'
import {
  BankDetailInspector,
  BrandLogoInspector,
  ContactInspector,
  ContentTableInspector,
  DividerInspector,
  FreeTextInspector,
  ImageInspector,
  InvoiceMetadataInspector,
  InvoiceTitleInspector,
  ItemTableInspector,
  NotesTermsInspector,
  PartiesInspector,
  PaymentMethodInspector,
  SignatureInspector,
  SpacerInspector,
  TotalsSummaryInspector,
} from './inspectors'
import {
  bankDetailConfigSchema,
  brandLogoConfigSchema,
  contactConfigSchema,
  contentTableConfigSchema,
  dividerConfigSchema,
  freeTextConfigSchema,
  imageConfigSchema,
  invoiceMetadataConfigSchema,
  invoiceTitleConfigSchema,
  itemTableConfigSchema,
  notesTermsConfigSchema,
  partiesConfigSchema,
  paymentMethodConfigSchema,
  signatureConfigSchema,
  spacerConfigSchema,
  totalsSummaryConfigSchema,
  type BlockConfig,
  type BlockInstance,
  type BlockType,
} from './types'

export type BlockPaletteGroup = 'identitas' | 'konten' | 'pihak-pembayaran' | 'tanda-tangan-catatan' | 'layout'
export type PageBreakHint = 'avoid' | 'auto'

export type BlockRenderContext = {
  resolveAsset?: (assetId: string) => string | undefined
}

export type BlockInspectorProps = {
  block: BlockInstance
  onChange: (config: BlockConfig) => void
  uploadAsset?: (kind: 'logo' | 'image', file: File) => Promise<import('./types').AssetRef>
}

export type BlockDefinition = {
  type: BlockType
  label: string
  icon: string
  group: BlockPaletteGroup
  configSchema: { parse: (value: unknown) => BlockConfig }
  defaultConfig: BlockConfig
  renderHtml: (config: BlockConfig, invoice: Invoice, context: BlockRenderContext) => ReactNode
  renderPdf: (config: BlockConfig, invoice: Invoice, context: BlockRenderContext) => ReactNode
  Inspector: (props: BlockInspectorProps) => ReactNode
  pageBreakHint: PageBreakHint
}

const pdf = StyleSheet.create({
  label: { color: '#647177', fontSize: 7, letterSpacing: .5, textTransform: 'uppercase' },
  muted: { color: '#647177', fontSize: 8 },
  titleLarge: { color: '#11202e', fontSize: 25, fontWeight: 700, textTransform: 'uppercase' },
  titleMedium: { color: '#11202e', fontSize: 18, fontWeight: 700, textTransform: 'uppercase' },
  titleSmall: { color: '#11202e', fontSize: 12, fontWeight: 700, textTransform: 'uppercase' },
  metadata: { gap: 3 },
  metadataLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  partyTitle: { color: '#11202e', fontSize: 11, fontWeight: 700, marginTop: 4 },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#94a19d', paddingBottom: 5, marginTop: 5 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#d5dcda', paddingTop: 6, paddingBottom: 6 },
  cell: { color: '#11202e', fontSize: 8 },
  value: { color: '#11202e', fontSize: 8, textAlign: 'right' },
  totals: { gap: 3, alignSelf: 'flex-end', minWidth: 150 },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  grandTotal: { borderTopWidth: 1.5, borderTopColor: '#11202e', marginTop: 4, paddingTop: 6, fontSize: 12, fontWeight: 700 },
  rule: { borderTopWidth: 1, borderTopColor: '#b8c0c2', marginTop: 4 },
  signatureImage: { objectFit: 'contain' },
})

function assetUrl(config: { asset?: { id: string; url?: string } }, context: BlockRenderContext) {
  return config.asset?.url ?? (config.asset ? context.resolveAsset?.(config.asset.id) : undefined)
}

function renderTextContent(config: Extract<BlockConfig, { type: 'free_text' }>) {
  return config.content.nodes.map((node, index) => {
    if (node.kind === 'list') {
      const Tag = node.ordered ? 'ol' : 'ul'
      return <Tag key={index} className="invoice-composition__list">{node.items.map((item, itemIndex) => <li key={itemIndex}>{item.map((run, runIndex) => <span key={runIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined }}>{run.text}</span>)}</li>)}</Tag>
    }
    if (node.kind === 'heading') {
      const Tag = node.level === 1 ? 'h2' : 'h3'
      return <Tag key={index} className="invoice-composition__heading">{node.runs.map((run, runIndex) => <span key={runIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined }}>{run.text}</span>)}</Tag>
    }
    return <p key={index}>{node.runs.map((run, runIndex) => <span key={runIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined }}>{run.text}</span>)}</p>
  })
}

function renderBrandHtml(config: BlockConfig, _invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'brand_logo') return null
  const src = assetUrl(config, context)
  return <div className={`invoice-block invoice-block--brand align-${config.alignment}`}>{src ? <img src={src} alt={config.asset?.alt ?? config.textFallback ?? 'Logo'} style={{ maxWidth: config.maxWidth }} /> : config.textFallback && <p>{config.textFallback}</p>}</div>
}

function renderBrandPdf(config: BlockConfig, _invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'brand_logo') return null
  const src = assetUrl(config, context)
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }}>{src ? <PdfImage src={src} style={{ width: config.maxWidth, maxHeight: 56, objectFit: 'contain' }} /> : config.textFallback && <Text style={[pdf.label, { color: '#11202e' }]}>{config.textFallback}</Text>}</View>
}

function renderTitleHtml(config: BlockConfig) {
  if (config.type !== 'invoice_title') return null
  return <h1 className={`invoice-block invoice-block--title align-${config.alignment} size-${config.size} tone-${config.tone}`}>{config.label}</h1>
}

function renderTitlePdf(config: BlockConfig) {
  if (config.type !== 'invoice_title') return null
  const style = config.size === 'large' ? pdf.titleLarge : config.size === 'medium' ? pdf.titleMedium : pdf.titleSmall
  return <Text style={[style, { textAlign: config.alignment }]}>{config.label}</Text>
}

function renderMetadataHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'invoice_metadata') return null
  const rows = [
    config.showNumber && [config.invNoLabel || 'Inv No.', invoice.invoiceNumber],
    config.showIssueDate && [config.issueDateLabel || 'Tanggal', formatDate(invoice.issueDate)],
    config.showDueDate && invoice.dueDate && [config.dueDateLabel || 'Jatuh tempo', formatDate(invoice.dueDate)],
  ].filter(Boolean) as [string, string][]
  return <dl className={`invoice-block invoice-block--metadata align-${config.alignment}`}>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

function renderMetadataPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'invoice_metadata') return null
  const rows = [
    config.showNumber && [config.invNoLabel || 'Inv No.', invoice.invoiceNumber],
    config.showIssueDate && [config.issueDateLabel || 'Tanggal', formatDate(invoice.issueDate)],
    config.showDueDate && invoice.dueDate && [config.dueDateLabel || 'Jatuh tempo', formatDate(invoice.dueDate)],
  ].filter(Boolean) as [string, string][]
  return <View style={[pdf.metadata, { alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }]}>{rows.map(([label, value]) => <View key={label} style={pdf.metadataLine}><Text style={pdf.label}>{label}</Text><Text style={pdf.cell}>{value}</Text></View>)}</View>
}

function renderPartiesHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'parties') return null
  const party = (label: string, value: Invoice['seller'], className: string) => <div className={className}><span>{label}</span><strong>{value.name}</strong>{value.email && <p>{value.email}</p>}{value.website && <p>{value.website}</p>}{value.address && <p>{value.address}</p>}</div>
  return <div className={`invoice-block invoice-block--parties emphasis-${config.emphasis}`}>{config.showSeller && party(config.sellerLabel, invoice.seller, 'invoice-parties__seller')}{config.showBuyer && party(config.buyerLabel, invoice.buyer, 'invoice-parties__buyer')}</div>
}

function renderPartiesPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'parties') return null
  const party = (label: string, value: Invoice['seller']) => <View style={{ flex: 1 }}><Text style={pdf.label}>{label}</Text><Text style={pdf.partyTitle}>{value.name}</Text>{value.email && <Text style={pdf.muted}>{value.email}</Text>}{value.website && <Text style={pdf.muted}>{value.website}</Text>}{value.address && <Text style={pdf.muted}>{value.address}</Text>}</View>
  return <View style={{ flexDirection: 'row', gap: 18 }}>{config.showSeller && party(config.sellerLabel, invoice.seller)}{config.showBuyer && party(config.buyerLabel, invoice.buyer)}</View>
}

function renderPaymentHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'payment_method') return null
  return <div className={`invoice-block invoice-block--detail align-${config.alignment}`}><span>{config.label}</span><strong>{invoice.paymentMethod ?? '-'}</strong></div>
}

function renderPaymentPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'payment_method') return null
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }}><Text style={pdf.label}>{config.label}</Text><Text style={pdf.partyTitle}>{invoice.paymentMethod ?? '-'}</Text></View>
}

function itemColumns(config: Extract<BlockConfig, { type: 'item_table' }>) {
  return [
    ['description', config.descriptionLabel || 'Deskripsi', true],
    ['unitCost', config.unitCostLabel || 'Unit cost', config.showUnitCost],
    ['quantity', config.quantityLabel || 'Qty / rate', config.showQuantity],
    ['tax', config.taxLabel || 'Pajak', config.showTax],
    ['amount', config.amountLabel || 'Jumlah', config.showAmount],
  ] as const
}

function renderItemTableHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'item_table') return null
  const totals = calculateInvoice(invoice.items, invoice.defaultTaxRate)
  const columns = itemColumns(config).filter(([, , visible]) => visible)
  return <div className={`invoice-block invoice-block--table header-${config.headerStyle}`}><table><thead><tr>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead><tbody>{invoice.items.map((item) => {
    const result = totals.itemTotals[item.id]
    const values: Record<string, string> = { description: item.description || 'Item tanpa nama', unitCost: formatCurrency(item.unitCost), quantity: String(item.quantity), tax: `${result.rate}%`, amount: formatCurrency(result.gross) }
    return <tr key={item.id}>{columns.map(([key]) => <td key={key}>{values[key]}</td>)}</tr>
  })}</tbody></table></div>
}

function renderItemTablePdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'item_table') return null
  const totals = calculateInvoice(invoice.items, invoice.defaultTaxRate)
  const columns = itemColumns(config).filter(([, , visible]) => visible)
  const width = `${100 / columns.length}%`
  return <View><View style={pdf.tableHeader} fixed>{columns.map(([key, label]) => <Text key={key} style={[pdf.label, { width, textAlign: key === 'description' ? 'left' : 'right' }]}>{label}</Text>)}</View>{invoice.items.map((item) => {
    const result = totals.itemTotals[item.id]
    const values: Record<string, string> = { description: item.description || 'Item tanpa nama', unitCost: formatCurrency(item.unitCost), quantity: String(item.quantity), tax: `${result.rate}%`, amount: formatCurrency(result.gross) }
    return <View key={item.id} style={pdf.tableRow} wrap={false}>{columns.map(([key]) => <Text key={key} style={[key === 'description' ? pdf.cell : pdf.value, { width }]}>{values[key]}</Text>)}</View>
  })}</View>
}

function renderTotalsHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'totals_summary') return null
  const totals = calculateInvoice(invoice.items, invoice.defaultTaxRate)
  return <dl className={`invoice-block invoice-block--totals align-${config.alignment}`}>{config.showSubtotal && <div><dt>{config.subtotalLabel || 'Subtotal'}</dt><dd>{formatCurrency(totals.subtotal)}</dd></div>}{config.showTax && totals.tax > 0 && <div><dt>Total pajak</dt><dd>{formatCurrency(totals.tax)}</dd></div>}<div className="invoice-totals__grand"><dt>{config.totalLabel}</dt><dd>{formatCurrency(totals.total)}</dd></div></dl>
}

function renderTotalsPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'totals_summary') return null
  const totals = calculateInvoice(invoice.items, invoice.defaultTaxRate)
  const line = (label: string, value: string, grand = false) => <View style={grand ? [pdf.totalLine, pdf.grandTotal] : pdf.totalLine}><Text>{label}</Text><Text>{value}</Text></View>
  return <View style={[pdf.totals, { alignSelf: config.alignment === 'left' ? 'flex-start' : 'flex-end' }]}>{config.showSubtotal && line(config.subtotalLabel || 'Subtotal', formatCurrency(totals.subtotal))}{config.showTax && totals.tax > 0 && line('Total pajak', formatCurrency(totals.tax))}{line(config.totalLabel, formatCurrency(totals.total), true)}</View>
}

function renderNotesHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'notes_terms' || !invoice.notes) return null
  return <div className={`invoice-block invoice-block--notes style-${config.style}`}><span>{config.label}</span><p>{invoice.notes}</p></div>
}

function renderNotesPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'notes_terms' || !invoice.notes) return null
  return <View style={config.style === 'rule' ? pdf.rule : undefined}><Text style={pdf.label}>{config.label}</Text><Text style={[pdf.cell, { marginTop: 5, fontStyle: 'italic' }]}>{invoice.notes}</Text></View>
}

function renderBankHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'bank_detail') return null
  return <div className={`invoice-block invoice-block--bank align-${config.alignment}`}><span>{config.label}</span><p><b>{config.bankLabel || 'Bank'}</b><i>{invoice.bankDetails.bank}</i></p><p><b>{config.accountNumberLabel || 'No rekening'}</b><i>{invoice.bankDetails.accountNumber}</i></p><p><b>{config.accountHolderLabel || 'Pemilik'}</b><i>{invoice.bankDetails.accountHolder}</i></p></div>
}

function renderBankPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'bank_detail') return null
  const line = (label: string, value: string) => <View style={{ flexDirection: 'row', gap: 8, marginTop: 3 }}><Text style={[pdf.muted, { width: 76 }]}>{label}</Text><Text style={pdf.cell}>{value}</Text></View>
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }}><Text style={pdf.label}>{config.label}</Text>{line(config.bankLabel || 'Bank', invoice.bankDetails.bank)}{line(config.accountNumberLabel || 'No rekening', invoice.bankDetails.accountNumber)}{line(config.accountHolderLabel || 'Pemilik', invoice.bankDetails.accountHolder)}</View>
}

function renderContactHtml(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'contact') return null
  const contact = invoice.contactOverride ?? invoice.seller
  return <div className={`invoice-block invoice-block--detail align-${config.alignment}`}><span>{config.label}</span><strong>{contact.name}</strong>{contact.email && <p>{contact.email}</p>}{contact.website && <p>{contact.website}</p>}{contact.address && <p>{contact.address}</p>}</div>
}

function renderContactPdf(config: BlockConfig, invoice: Invoice) {
  if (config.type !== 'contact') return null
  const contact = invoice.contactOverride ?? invoice.seller
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }}><Text style={pdf.label}>{config.label}</Text><Text style={pdf.partyTitle}>{contact.name}</Text>{contact.email && <Text style={pdf.muted}>{contact.email}</Text>}{contact.website && <Text style={pdf.muted}>{contact.website}</Text>}{contact.address && <Text style={pdf.muted}>{contact.address}</Text>}</View>
}

function renderSignatureHtml(config: BlockConfig, invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'signature') return null
  const src = invoice.signature?.asset?.url ?? (invoice.signature?.asset ? context.resolveAsset?.(invoice.signature.asset.id) : undefined)
  return <div className={`invoice-block invoice-block--signature align-${config.alignment}`}>{config.label && <span>{config.label}</span>}{src ? <img src={src} alt="Tanda tangan" style={{ maxWidth: config.maxWidth }} /> : <div className="signature-placeholder" style={{ width: config.maxWidth }} />}{config.showName && invoice.signature?.name && <strong>{invoice.signature.name}</strong>}{config.showRole && invoice.signature?.role && <p>{invoice.signature.role}</p>}</div>
}

function renderSignaturePdf(config: BlockConfig, invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'signature') return null
  const src = invoice.signature?.asset?.url ?? (invoice.signature?.asset ? context.resolveAsset?.(invoice.signature.asset.id) : undefined)
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'center' ? 'center' : 'flex-start' }}>{config.label && <Text style={pdf.label}>{config.label}</Text>}{src ? <PdfImage src={src} style={[pdf.signatureImage, { width: config.maxWidth, height: 62 }]} /> : <View style={{ width: config.maxWidth, height: 48 }} />}{config.showName && invoice.signature?.name && <Text style={pdf.partyTitle}>{invoice.signature.name}</Text>}{config.showRole && invoice.signature?.role && <Text style={pdf.muted}>{invoice.signature.role}</Text>}</View>
}

function renderDividerHtml(config: BlockConfig) {
  if (config.type !== 'divider') return null
  return <hr className={`invoice-block invoice-block--divider style-${config.style} weight-${config.weight}`} />
}

function renderDividerPdf(config: BlockConfig) {
  if (config.type !== 'divider') return null
  return <View style={{ borderTopWidth: config.weight === 'medium' ? 1.5 : 1, borderTopColor: config.style === 'accent' ? '#e8563d' : '#b8c0c2', borderStyle: config.style === 'dashed' ? 'dashed' : 'solid' }} />
}

function renderSpacerHtml(config: BlockConfig) {
  if (config.type !== 'spacer') return null
  return <div className={`invoice-block invoice-block--spacer size-${config.size}`} aria-hidden="true" />
}

function renderSpacerPdf(config: BlockConfig) {
  if (config.type !== 'spacer') return null
  const height = { xs: 4, sm: 8, md: 14, lg: 22, xl: 34 }[config.size]
  return <View style={{ height }} />
}

function renderFreeTextHtml(config: BlockConfig) {
  if (config.type !== 'free_text') return null
  return <div className={`invoice-block invoice-block--free-text align-${config.alignment}`}>{renderTextContent(config)}</div>
}

function renderFreeTextPdf(config: BlockConfig) {
  if (config.type !== 'free_text') return null
  return <View>{config.content.nodes.map((node, index) => {
    if (node.kind === 'list') {
      return <View key={index}>{node.items.map((item, itemIndex) => <Text key={itemIndex} style={[pdf.cell, { textAlign: config.alignment, marginBottom: 2 }]}>{`${node.ordered ? `${itemIndex + 1}.` : '•'} `}{item.map((run, runIndex) => <Text key={runIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined }}>{run.text}</Text>)}</Text>)}</View>
    }
    return <Text key={index} style={[pdf.cell, { textAlign: config.alignment, marginBottom: 4, fontWeight: node.kind === 'heading' ? 700 : undefined, fontSize: node.kind === 'heading' && node.level === 1 ? 14 : node.kind === 'heading' ? 11 : undefined }]}>{node.runs.map((run, runIndex) => <Text key={runIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined }}>{run.text}</Text>)}</Text>
  })}</View>
}

function renderImageHtml(config: BlockConfig, _invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'image') return null
  const src = assetUrl(config, context)
  return <div className={`invoice-block invoice-block--image align-${config.alignment}`}>{src ? <img src={src} alt={config.asset?.alt ?? ''} style={{ maxWidth: config.maxWidth, objectFit: config.fit }} /> : <div className="image-placeholder" style={{ maxWidth: config.maxWidth }}>Gambar</div>}</div>
}

function renderImagePdf(config: BlockConfig, _invoice: Invoice, context: BlockRenderContext) {
  if (config.type !== 'image') return null
  const src = assetUrl(config, context)
  return <View style={{ alignItems: config.alignment === 'right' ? 'flex-end' : config.alignment === 'left' ? 'flex-start' : 'center' }}>{src ? <PdfImage src={src} style={{ width: config.maxWidth, maxHeight: 260, objectFit: config.fit }} /> : <View style={{ width: config.maxWidth, height: 48, borderWidth: 1, borderColor: '#d5dcda', alignItems: 'center', justifyContent: 'center' }}><Text style={pdf.muted}>Gambar</Text></View>}</View>
}

/**
 * content_table — generic table without financial hooks.
 * This block MUST NEVER be connected to calculateInvoice.
 * Only rows (string[][]) and style are supported.
 */
function renderContentTableHtml(config: BlockConfig) {
  if (config.type !== 'content_table') return null
  const style: React.CSSProperties = {
    borderRadius: config.style?.borderRadius ?? undefined,
    borderWidth: config.style?.borderWidth ?? undefined,
    borderColor: config.style?.borderColor ?? undefined,
    borderStyle: config.style?.borderWidth ? 'solid' : undefined,
    padding: config.style?.padding ?? undefined,
    background: config.style?.background ?? undefined,
  }
  return <div className="invoice-block invoice-block--content-table" style={Object.keys(style).length ? style : undefined}>
    <table>{config.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</table>
  </div>
}

function renderContentTablePdf(config: BlockConfig) {
  if (config.type !== 'content_table') return null
  const borderStyle = config.style?.borderWidth ? {
    borderWidth: config.style.borderWidth,
    borderColor: config.style.borderColor ?? '#94a19d',
    borderStyle: 'solid' as const,
    borderRadius: config.style?.borderRadius,
  } : {}
  return <View style={[{ padding: config.style?.padding ?? 0, backgroundColor: config.style?.background }, borderStyle]}>
    {config.rows.map((row, i) => <View key={i} style={{ flexDirection: 'row' }}>{row.map((cell, j) => <Text key={j} style={[pdf.cell, { flex: 1, padding: 2 }]}>{cell}</Text>)}</View>)}
  </View>
}

function definition(definition: BlockDefinition): BlockDefinition {
  return definition
}

export const blockRegistry = {
  brand_logo: definition({ type: 'brand_logo', label: 'Brand / logo', icon: '◆', group: 'identitas', configSchema: brandLogoConfigSchema, defaultConfig: brandLogoConfigSchema.parse({ type: 'brand_logo' }), renderHtml: renderBrandHtml, renderPdf: renderBrandPdf, Inspector: BrandLogoInspector, pageBreakHint: 'avoid' }),
  invoice_title: definition({ type: 'invoice_title', label: 'Judul invoice', icon: 'T', group: 'identitas', configSchema: invoiceTitleConfigSchema, defaultConfig: invoiceTitleConfigSchema.parse({ type: 'invoice_title' }), renderHtml: renderTitleHtml, renderPdf: renderTitlePdf, Inspector: InvoiceTitleInspector, pageBreakHint: 'avoid' }),
  invoice_metadata: definition({ type: 'invoice_metadata', label: 'Metadata invoice', icon: '#', group: 'identitas', configSchema: invoiceMetadataConfigSchema, defaultConfig: invoiceMetadataConfigSchema.parse({ type: 'invoice_metadata' }), renderHtml: renderMetadataHtml, renderPdf: renderMetadataPdf, Inspector: InvoiceMetadataInspector, pageBreakHint: 'avoid' }),
  parties: definition({ type: 'parties', label: 'From & Bill to', icon: '↔', group: 'pihak-pembayaran', configSchema: partiesConfigSchema, defaultConfig: partiesConfigSchema.parse({ type: 'parties' }), renderHtml: renderPartiesHtml, renderPdf: renderPartiesPdf, Inspector: PartiesInspector, pageBreakHint: 'avoid' }),
  payment_method: definition({ type: 'payment_method', label: 'Metode pembayaran', icon: '¤', group: 'pihak-pembayaran', configSchema: paymentMethodConfigSchema, defaultConfig: paymentMethodConfigSchema.parse({ type: 'payment_method' }), renderHtml: renderPaymentHtml, renderPdf: renderPaymentPdf, Inspector: PaymentMethodInspector, pageBreakHint: 'avoid' }),
  item_table: definition({ type: 'item_table', label: 'Tabel item', icon: '▤', group: 'konten', configSchema: itemTableConfigSchema, defaultConfig: itemTableConfigSchema.parse({ type: 'item_table' }), renderHtml: renderItemTableHtml, renderPdf: renderItemTablePdf, Inspector: ItemTableInspector, pageBreakHint: 'auto' }),
  totals_summary: definition({ type: 'totals_summary', label: 'Ringkasan total', icon: 'Σ', group: 'konten', configSchema: totalsSummaryConfigSchema, defaultConfig: totalsSummaryConfigSchema.parse({ type: 'totals_summary' }), renderHtml: renderTotalsHtml, renderPdf: renderTotalsPdf, Inspector: TotalsSummaryInspector, pageBreakHint: 'avoid' }),
  notes_terms: definition({ type: 'notes_terms', label: 'Catatan / terms', icon: '¶', group: 'tanda-tangan-catatan', configSchema: notesTermsConfigSchema, defaultConfig: notesTermsConfigSchema.parse({ type: 'notes_terms' }), renderHtml: renderNotesHtml, renderPdf: renderNotesPdf, Inspector: NotesTermsInspector, pageBreakHint: 'avoid' }),
  bank_detail: definition({ type: 'bank_detail', label: 'Detail bank', icon: '⌁', group: 'pihak-pembayaran', configSchema: bankDetailConfigSchema, defaultConfig: bankDetailConfigSchema.parse({ type: 'bank_detail' }), renderHtml: renderBankHtml, renderPdf: renderBankPdf, Inspector: BankDetailInspector, pageBreakHint: 'avoid' }),
  contact: definition({ type: 'contact', label: 'Kontak', icon: '@', group: 'pihak-pembayaran', configSchema: contactConfigSchema, defaultConfig: contactConfigSchema.parse({ type: 'contact' }), renderHtml: renderContactHtml, renderPdf: renderContactPdf, Inspector: ContactInspector, pageBreakHint: 'avoid' }),
  signature: definition({ type: 'signature', label: 'Tanda tangan', icon: '✎', group: 'tanda-tangan-catatan', configSchema: signatureConfigSchema, defaultConfig: signatureConfigSchema.parse({ type: 'signature' }), renderHtml: renderSignatureHtml, renderPdf: renderSignaturePdf, Inspector: SignatureInspector, pageBreakHint: 'avoid' }),
  divider: definition({ type: 'divider', label: 'Divider', icon: '-', group: 'layout', configSchema: dividerConfigSchema, defaultConfig: dividerConfigSchema.parse({ type: 'divider' }), renderHtml: renderDividerHtml, renderPdf: renderDividerPdf, Inspector: DividerInspector, pageBreakHint: 'avoid' }),
  spacer: definition({ type: 'spacer', label: 'Spacer', icon: '↕', group: 'layout', configSchema: spacerConfigSchema, defaultConfig: spacerConfigSchema.parse({ type: 'spacer' }), renderHtml: renderSpacerHtml, renderPdf: renderSpacerPdf, Inspector: SpacerInspector, pageBreakHint: 'avoid' }),
  free_text: definition({ type: 'free_text', label: 'Teks bebas', icon: 'Aa', group: 'tanda-tangan-catatan', configSchema: freeTextConfigSchema, defaultConfig: freeTextConfigSchema.parse({ type: 'free_text' }), renderHtml: renderFreeTextHtml, renderPdf: renderFreeTextPdf, Inspector: FreeTextInspector, pageBreakHint: 'auto' }),
  image: definition({ type: 'image', label: 'Gambar', icon: '▧', group: 'konten', configSchema: imageConfigSchema, defaultConfig: imageConfigSchema.parse({ type: 'image' }), renderHtml: renderImageHtml, renderPdf: renderImagePdf, Inspector: ImageInspector, pageBreakHint: 'avoid' }),
  content_table: definition({ type: 'content_table', label: 'Tabel konten', icon: '⊟', group: 'konten', configSchema: contentTableConfigSchema, defaultConfig: contentTableConfigSchema.parse({ type: 'content_table' }), renderHtml: renderContentTableHtml, renderPdf: renderContentTablePdf, Inspector: ContentTableInspector, pageBreakHint: 'avoid' }),
} satisfies Record<BlockType, BlockDefinition>

export function getBlockDefinition(type: BlockType): BlockDefinition {
  return blockRegistry[type]
}

export function allBlockDefinitions(): BlockDefinition[] {
  return Object.values(blockRegistry)
}
