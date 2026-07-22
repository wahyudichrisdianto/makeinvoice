import { InvoiceDocument } from '../invoice/InvoiceDocument'
import { demoInvoice } from '../../lib/invoice/fixtures'
import './public-invoice.css'

export function PublicInvoice({ token }: { token: string }) {
  const isKnownPreview = token === 'preview-nomads'
  if (!isKnownPreview) return <main className="public-missing"><a href="/">buat invoice</a><h1>Invoice tidak ditemukan.</h1><p>Pastikan link yang dibagikan lengkap dan masih aktif.</p></main>
  return <main className="public-invoice"><header className="public-invoice__bar"><a href="/app"><span>b</span>buatinvoice</a><p>Dokumen dibagikan oleh {demoInvoice.seller.name}</p></header><div className="public-invoice__canvas"><InvoiceDocument invoice={demoInvoice} /></div></main>
}
