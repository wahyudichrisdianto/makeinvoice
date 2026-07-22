import type { Invoice, TemplateDesign, TaxRule } from '../data/types'
import { resolveInvoiceComposition } from '../blocks/renderComposition'

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }

export const invoiceTemplates: TemplateDesign[] = [
  {
    id: 'nomads-classic',
    name: 'Nomads classic',
    pageSize: 'A5',
    fontFamily: 'Plus Jakarta Sans',
    accentColor: '#e8563d',
    header: { logoText: 'k a i y u', showInvoiceLabel: true },
    table: { showUnitCost: true, showTax: true },
    footer: { noteLabel: 'Catatan', showBankDetails: true },
  },
  {
    id: 'kanvas-mini',
    name: 'Kanvas mini',
    pageSize: 'A5',
    fontFamily: 'Lora',
    accentColor: '#2d7e74',
    header: { logoText: 'studio', showInvoiceLabel: true },
    table: { showUnitCost: true, showTax: false },
    footer: { noteLabel: 'Terima kasih', showBankDetails: true },
  },
  {
    id: 'blank',
    name: 'Kosong',
    pageSize: 'A5',
    fontFamily: 'DM Sans',
    accentColor: '#11202e',
    header: { logoText: '', showInvoiceLabel: true },
    table: { showUnitCost: true, showTax: true },
    footer: { noteLabel: 'Catatan', showBankDetails: false },
  },
]

export const taxRules: TaxRule[] = [
  { id: 'ppn-11', name: 'PPN 11%', rate: 11 },
  { id: 'ppn-12', name: 'PPN 12%', rate: 12 },
  { id: 'none', name: 'Tanpa pajak', rate: 0 },
]

export const demoInvoice: Invoice = {
  id: 'invoice-nomads',
  invoiceNumber: 'INV/VII/2026/002',
  issueDate: '2026-07-10',
  dueDate: '2026-07-24',
  seller: {
    name: 'John Doe',
    email: 'john.doe@example.com',
    website: 'acme.co',
  },
  buyer: { name: 'PT Acme Corp' },
  items: [
    { id: 'bali-best-deals', description: "Bali's Best Deals", unitCost: 100000, quantity: 10 },
    { id: 'impact-trips', description: 'Impact Trips', unitCost: 100000, quantity: 0, taxRate: 0 },
  ],
  defaultTaxRate: 0,
  notes: 'Kesepakatan dan nilai pagu didasarkan pada kesepakatan dengan Bpk. Wisnu Wardhana selaku Penanggung Jawab Proyek.',
  bankDetails: {
    bank: 'BCA',
    accountNumber: '579 805 6772',
    accountHolder: 'John Doe',
  },
  status: 'draft',
  design: invoiceTemplates[0],
}

const _dogfoodBase = clone(demoInvoice)
const _dogfood: Invoice = {
  ..._dogfoodBase,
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
export const dogfoodInvoice: Invoice = {
  ..._dogfood,
  composition: resolveInvoiceComposition(_dogfood),
}
