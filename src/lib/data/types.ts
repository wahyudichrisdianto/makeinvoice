import { z } from 'zod'
import { pageSizeSchema, type AssetRef, type TemplateComposition } from '../blocks/types'
import { defaultGoogleFont, googleFontFamilySchema } from '../fonts/googleFonts'

export { pageSizeSchema, type PageSize } from '../blocks/types'


export const templateDesignSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  pageSize: pageSizeSchema.default('A5'),
  fontFamily: googleFontFamilySchema.default(defaultGoogleFont),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  header: z.object({
    logoText: z.string().max(32),
    showInvoiceLabel: z.boolean(),
  }),
  table: z.object({
    showUnitCost: z.boolean(),
    showTax: z.boolean(),
  }),
  footer: z.object({
    noteLabel: z.string().min(1),
    showBankDetails: z.boolean(),
  }),
  composition: z.custom<TemplateComposition>().optional(),
  schemaVersion: z.number().int().min(1).optional(),
  visibility: z.enum(['private', 'global']).optional(),
})

export type TemplateDesign = z.infer<typeof templateDesignSchema>

export type Party = {
  name: string
  email?: string
  website?: string
  address?: string
}

export type BankDetails = {
  bank: string
  accountNumber: string
  accountHolder: string
}

export type TaxRule = {
  id: string
  name: string
  rate: number
}

export type InvoiceItem = {
  id: string
  description: string
  unitCost: number
  quantity: number
  taxRate?: number
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid'

export type Invoice = {
  id: string
  invoiceNumber: string
  issueDate: string
  dueDate?: string
  seller: Party
  buyer: Party
  items: InvoiceItem[]
  defaultTaxRate: number
  notes: string
  bankDetails: BankDetails
  paymentMethod?: string
  contactOverride?: Party
  signature?: {
    asset?: AssetRef
    name?: string
    role?: string
  }
  status: InvoiceStatus
  shareToken?: string
  design: TemplateDesign
  composition?: TemplateComposition
  compositionSnapshot?: TemplateComposition
  createdAt?: string
  updatedAt?: string
}

export type InvoiceTotals = {
  subtotal: number
  tax: number
  total: number
  itemTotals: Record<string, { net: number; tax: number; gross: number; rate: number }>
}
