import { z } from 'zod'

export const COMPOSITION_SCHEMA_VERSION = 3 as const

export const pageSizeSchema = z.enum(['A5', 'A4', 'LETTER'])
export type PageSize = z.infer<typeof pageSizeSchema>

export const blockTypeSchema = z.enum([
  'brand_logo',
  'invoice_title',
  'invoice_metadata',
  'parties',
  'payment_method',
  'item_table',
  'totals_summary',
  'notes_terms',
  'bank_detail',
  'contact',
  'signature',
  'divider',
  'spacer',
  'free_text',
  'image',
  'content_table',
])
export type BlockType = z.infer<typeof blockTypeSchema>

export const assetRefSchema = z.object({
  id: z.string().min(1),
  url: z.url().optional(),
  alt: z.string().max(180).optional(),
})
export type AssetRef = z.infer<typeof assetRefSchema>

const alignmentSchema = z.enum(['left', 'center', 'right'])
const toneSchema = z.enum(['default', 'muted', 'accent'])

const textRunSchema = z.object({
  text: z.string().max(2_000),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
})

const freeTextNodeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('paragraph'), runs: z.array(textRunSchema).max(100) }),
  z.object({ kind: z.literal('list'), ordered: z.boolean(), items: z.array(z.array(textRunSchema).max(100)).max(100) }),
  z.object({ kind: z.literal('heading'), level: z.union([z.literal(1), z.literal(2)]), runs: z.array(textRunSchema).max(100) }),
])

export const freeTextContentSchema = z.object({
  nodes: z.array(freeTextNodeSchema).max(100),
})
export type FreeTextContent = z.infer<typeof freeTextContentSchema>

export const brandLogoConfigSchema = z.object({
  type: z.literal('brand_logo'),
  asset: assetRefSchema.optional(),
  textFallback: z.string().max(64).optional(),
  alignment: alignmentSchema.default('left'),
  maxWidth: z.number().min(24).max(320).default(112),
})

export const invoiceTitleConfigSchema = z.object({
  type: z.literal('invoice_title'),
  label: z.string().min(1).max(64).default('Invoice'),
  alignment: alignmentSchema.default('left'),
  tone: toneSchema.default('default'),
  size: z.enum(['small', 'medium', 'large']).default('large'),
})

export const invoiceMetadataConfigSchema = z.object({
  type: z.literal('invoice_metadata'),
  showNumber: z.boolean().default(true),
  showIssueDate: z.boolean().default(true),
  showDueDate: z.boolean().default(true),
  invNoLabel: z.string().min(1).max(40).default('Inv No.'),
  issueDateLabel: z.string().min(1).max(40).default('Tanggal'),
  dueDateLabel: z.string().min(1).max(40).default('Jatuh tempo'),
  alignment: alignmentSchema.default('right'),
})

export const partiesConfigSchema = z.object({
  type: z.literal('parties'),
  showSeller: z.boolean().default(true),
  showBuyer: z.boolean().default(true),
  sellerLabel: z.string().min(1).max(40).default('From'),
  buyerLabel: z.string().min(1).max(40).default('Bill to'),
  showContact: z.boolean().default(true),
  emphasis: z.enum(['balanced', 'buyer']).default('buyer'),
})

export const paymentMethodConfigSchema = z.object({
  type: z.literal('payment_method'),
  label: z.string().min(1).max(64).default('Metode pembayaran'),
  alignment: alignmentSchema.default('left'),
})

export const itemTableConfigSchema = z.object({
  type: z.literal('item_table'),
  showUnitCost: z.boolean().default(true),
  showQuantity: z.boolean().default(true),
  showTax: z.boolean().default(true),
  showAmount: z.boolean().default(true),
  descriptionLabel: z.string().min(1).max(40).default('Deskripsi'),
  unitCostLabel: z.string().min(1).max(40).default('Unit cost'),
  quantityLabel: z.string().min(1).max(40).default('Qty / rate'),
  taxLabel: z.string().min(1).max(40).default('Pajak'),
  amountLabel: z.string().min(1).max(40).default('Jumlah'),
  headerStyle: z.enum(['rule', 'filled', 'minimal']).default('rule'),
})

export const totalsSummaryConfigSchema = z.object({
  type: z.literal('totals_summary'),
  showSubtotal: z.boolean().default(true),
  showTax: z.boolean().default(true),
  subtotalLabel: z.string().min(1).max(40).default('Subtotal'),
  totalLabel: z.string().min(1).max(40).default('Total'),
  alignment: alignmentSchema.default('right'),
})

export const notesTermsConfigSchema = z.object({
  type: z.literal('notes_terms'),
  label: z.string().min(1).max(64).default('Catatan'),
  style: z.enum(['rule', 'plain']).default('rule'),
})

export const bankDetailConfigSchema = z.object({
  type: z.literal('bank_detail'),
  label: z.string().min(1).max(64).default('Informasi pembayaran'),
  bankLabel: z.string().min(1).max(40).default('Bank'),
  accountNumberLabel: z.string().min(1).max(40).default('No rekening'),
  accountHolderLabel: z.string().min(1).max(40).default('Pemilik'),
  alignment: alignmentSchema.default('left'),
})

export const contactConfigSchema = z.object({
  type: z.literal('contact'),
  label: z.string().min(1).max(64).default('Kontak'),
  alignment: alignmentSchema.default('left'),
})

export const signatureConfigSchema = z.object({
  type: z.literal('signature'),
  label: z.string().max(64).optional(),
  alignment: alignmentSchema.default('right'),
  showName: z.boolean().default(true),
  showRole: z.boolean().default(true),
  maxWidth: z.number().min(80).max(320).default(176),
})

export const dividerConfigSchema = z.object({
  type: z.literal('divider'),
  style: z.enum(['solid', 'dashed', 'accent']).default('solid'),
  weight: z.enum(['thin', 'medium']).default('thin'),
})

export const spacerConfigSchema = z.object({
  type: z.literal('spacer'),
  size: z.enum(['xs', 'sm', 'md', 'lg', 'xl']).default('md'),
})

export const freeTextConfigSchema = z.object({
  type: z.literal('free_text'),
  content: freeTextContentSchema.default({ nodes: [] }),
  alignment: alignmentSchema.default('left'),
})

export const imageConfigSchema = z.object({
  type: z.literal('image'),
  asset: assetRefSchema.optional(),
  fit: z.enum(['contain', 'cover']).default('contain'),
  alignment: alignmentSchema.default('center'),
  maxWidth: z.number().min(32).max(640).default(240),
})

export const styleConfigSchema = z.object({
  borderRadius: z.number().min(0).max(24).default(0).optional(),
  borderWidth: z.number().min(0).max(10).default(0).optional(),
  borderColor: z.string().optional(),
  padding: z.number().min(0).max(48).default(0).optional(),
  background: z.string().optional(),
}).optional()
export type StyleConfig = z.infer<typeof styleConfigSchema>

export const contentTableConfigSchema = z.object({
  type: z.literal('content_table'),
  rows: z.array(z.array(z.string())).default([]),
  style: styleConfigSchema,
})

export const blockConfigSchema = z.discriminatedUnion('type', [
  brandLogoConfigSchema,
  invoiceTitleConfigSchema,
  invoiceMetadataConfigSchema,
  partiesConfigSchema,
  paymentMethodConfigSchema,
  itemTableConfigSchema,
  totalsSummaryConfigSchema,
  notesTermsConfigSchema,
  bankDetailConfigSchema,
  contactConfigSchema,
  signatureConfigSchema,
  dividerConfigSchema,
  spacerConfigSchema,
  freeTextConfigSchema,
  imageConfigSchema,
  contentTableConfigSchema,
])
export type BlockConfig = z.infer<typeof blockConfigSchema>

export const blockInstanceSchema = z.object({
  id: z.string().min(1),
  type: blockTypeSchema,
  visible: z.boolean().default(true),
  config: blockConfigSchema,
}).check((context) => {
  const value = context.value
  if (value.type !== value.config.type) {
    context.issues.push({
      code: 'custom',
      input: value,
      path: ['config', 'type'],
      message: `Block type '${value.type}' must match config type '${value.config.type}'.`,
    })
  }
})
export type BlockInstance = z.infer<typeof blockInstanceSchema>

export const columnWidthSchema = z.enum(['auto', '1/3', '1/2', '2/3', 'full'])
export const columnSchema = z.object({
  id: z.string().min(1),
  width: columnWidthSchema.default('auto'),
  blocks: z.array(blockInstanceSchema),
})
export type Column = z.infer<typeof columnSchema>

export const sectionRoleSchema = z.enum(['header', 'parties', 'items', 'totals', 'footer', 'custom'])
export type SectionRole = z.infer<typeof sectionRoleSchema>

export const SECTION_LAYOUTS = {
  header: ['brand-left', 'brand-right', 'centered'] as const,
  parties: ['stacked', 'two-column'] as const,
  items: ['standard', 'compact'] as const,
  totals: ['align-left', 'align-right'] as const,
  footer: ['stacked', 'columns'] as const,
  custom: ['flow', 'columns'] as const,
} satisfies Record<SectionRole, readonly string[]>

const pageBreakSchema = z.enum(['avoid', 'auto']).default('auto')
const sectionBaseSchema = {
  id: z.string().min(1),
  pageBreak: pageBreakSchema,
  columns: z.array(columnSchema).min(1).max(3),
}

export const sectionSchema = z.discriminatedUnion('role', [
  z.object({ ...sectionBaseSchema, role: z.literal('header'), layout: z.enum(SECTION_LAYOUTS.header).optional() }),
  z.object({ ...sectionBaseSchema, role: z.literal('parties'), layout: z.enum(SECTION_LAYOUTS.parties).optional() }),
  z.object({ ...sectionBaseSchema, role: z.literal('items'), layout: z.enum(SECTION_LAYOUTS.items).optional() }),
  z.object({ ...sectionBaseSchema, role: z.literal('totals'), layout: z.enum(SECTION_LAYOUTS.totals).optional() }),
  z.object({ ...sectionBaseSchema, role: z.literal('footer'), layout: z.enum(SECTION_LAYOUTS.footer).optional() }),
  z.object({ ...sectionBaseSchema, role: z.literal('custom'), layout: z.enum(SECTION_LAYOUTS.custom).optional() }),
])
export type Section = z.infer<typeof sectionSchema>

export const templateCompositionSchema = z.object({
  schemaVersion: z.literal(COMPOSITION_SCHEMA_VERSION),
  pageSize: pageSizeSchema.default('A5'),
  sections: z.array(sectionSchema),
})
export type TemplateComposition = z.infer<typeof templateCompositionSchema>

export function layoutsForSection(role: SectionRole): readonly string[] {
  return SECTION_LAYOUTS[role]
}
