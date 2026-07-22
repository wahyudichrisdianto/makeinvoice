import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { InvoiceComposer } from './InvoiceComposer'
import { useWorkspace } from './WorkspaceContext'

export function NewInvoice() {
  const { createInvoice } = useWorkspace()
  const navigate = useNavigate()
  const created = useRef(false)
  useEffect(() => {
    if (created.current) return
    created.current = true
    const invoiceId = createInvoice()
    void navigate({ to: '/app/invoices/$invoiceId', params: { invoiceId }, replace: true })
  }, [createInvoice, navigate])
  return <section className="screen"><p className="kicker">Invoice baru</p><h1>Menyiapkan draf…</h1></section>
}

export function InvoiceEditor() {
  const { invoiceId } = useParams({ from: '/app/invoices/$invoiceId' })
  const { getInvoice } = useWorkspace()
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const invoice = getInvoice(invoiceId)

  if (!invoice) {
    return (
      <section className="screen">
        <p className="kicker">Tidak ditemukan</p>
        <h1>Invoice ini sudah dihapus atau tidak ada.</h1>
        <p className="screen-heading__copy">Pilih invoice lain dari ringkasan, atau buat draf baru.</p>
        <Link to="/app" className="button button--primary">Kembali ke ringkasan</Link>
      </section>
    )
  }

  const generatePdf = async () => {
    const current = getInvoice(invoiceId)
    if (!current) return
    setIsGeneratingPdf(true)
    try {
      const { downloadInvoicePdf } = await import('../../lib/invoice/download-pdf')
      await downloadInvoicePdf(current)
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  return <InvoiceComposer invoiceId={invoice.id} onGeneratePdf={() => void generatePdf()} isGeneratingPdf={isGeneratingPdf} />
}
