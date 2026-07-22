import { pdf } from '@react-pdf/renderer'
import { PdfInvoiceDocument } from '../../components/invoice/PdfInvoiceDocument'
import type { Invoice } from '../data/types'
import { ensurePdfGoogleFont } from '../fonts/pdfGoogleFonts'

export async function downloadInvoicePdf(invoice: Invoice) {
  await ensurePdfGoogleFont(invoice.design.fontFamily)
  const blob = await pdf(<PdfInvoiceDocument invoice={invoice} />).toBlob()
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  const filename = [invoice.invoiceNumber, invoice.buyer.name]
    .filter(Boolean)
    .join(' - ')
    .replaceAll('/', '-')
    .replace(/[<>:"\\/\\|?*]+/g, '-')
  anchor.download = `${filename || 'invoice'}.pdf`
  anchor.click()
  URL.revokeObjectURL(url)
}
