import type { InvoiceItem, InvoiceTotals } from '../data/types'

export function calculateInvoice(items: InvoiceItem[], defaultTaxRate: number): InvoiceTotals {
  const itemTotals = Object.fromEntries(
    items.map((item) => {
      const net = Math.max(0, item.unitCost) * Math.max(0, item.quantity)
      const rate = item.taxRate ?? defaultTaxRate
      const tax = net * (rate / 100)
      return [item.id, { net, tax, gross: net + tax, rate }]
    }),
  )

  const values = Object.values(itemTotals)
  const subtotal = values.reduce((sum, value) => sum + value.net, 0)
  const tax = values.reduce((sum, value) => sum + value.tax, 0)
  return { subtotal, tax, total: subtotal + tax, itemTotals }
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}
