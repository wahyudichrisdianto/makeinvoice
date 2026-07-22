import { Link, useNavigate } from '@tanstack/react-router'
import { calculateInvoice, formatCurrency } from '../../lib/invoice/calculate'
import { googleFontStack } from '../../lib/fonts/googleFonts'
import { useWorkspace } from './WorkspaceContext'

function firstName(value?: string) {
  return value?.trim().split(/\s+/)[0] || 'Anda'
}

function formatUpdatedAt(value?: string) {
  if (!value) return 'Baru saja'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Baru saja'
  const startOfDay = (input: Date) => new Date(input.getFullYear(), input.getMonth(), input.getDate()).getTime()
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000)
  if (days <= 0) return 'Hari ini'
  if (days === 1) return 'Kemarin'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function Dashboard() {
  const { invoices, templates, createInvoice, deleteInvoice } = useWorkspace()
  const navigate = useNavigate()
  const openNewInvoice = (templateId?: string) => {
    const invoiceId = createInvoice(templateId)
    void navigate({ to: '/app/invoices/$invoiceId', params: { invoiceId } })
  }
  const sellerFirstName = firstName(invoices[0]?.seller.name)

  return (
    <section className="dashboard-stitch" aria-label="Dashboard invoice">
      <div className="dashboard-stitch__content">
        <header className="dashboard-stitch__heading">
          <div>
            <p>Ruang kerja</p>
            <h1>Siapkan invoice, {sellerFirstName}.</h1>
          </div>
        </header>

        <div className="dashboard-stitch__board-labels" aria-hidden="true"><span>01 · Mulai baru</span></div>
        <section className="dashboard-new" aria-label="Buat invoice baru">
          <button type="button" className="dashboard-new__blank" onClick={() => openNewInvoice()}>
            <i aria-hidden="true">+</i>
            <strong>Invoice kosong</strong>
            <span>Draf baru. Kontak dan rekeningmu sudah terisi.</span>
          </button>
          {templates.slice(0, 3).map((template) => (
            <button type="button" key={template.id} className="dashboard-new__template" onClick={() => openNewInvoice(template.id)}>
              <i style={{ fontFamily: googleFontStack(template.fontFamily) }} aria-hidden="true">Aa</i>
              <strong>{template.name}</strong>
              <span>{template.pageSize} portrait</span>
            </button>
          ))}
          <Link to="/app/templates" className="dashboard-new__more">Semua template <span aria-hidden="true">→</span></Link>
        </section>

        <div className="dashboard-stitch__board-labels" aria-hidden="true"><span>02 · Terakhir dibuka</span><span>{invoices.length} dokumen</span></div>
        <section className="dashboard-recent" aria-label="Invoice yang pernah dibuat">
          {invoices.map((invoice) => {
            const totals = calculateInvoice(invoice.items, invoice.defaultTaxRate)
            const label = invoice.invoiceNumber || 'Tanpa nomor'
            return (
              <article key={invoice.id} className="recent-card">
                <Link to="/app/invoices/$invoiceId" params={{ invoiceId: invoice.id }} className="recent-card__link" aria-label={`Buka invoice ${label}`}>
                  <span className="recent-card__number">{label}</span>
                  <strong>{invoice.buyer.name || 'Penerima belum diisi'}</strong>
                  <span className="recent-card__meta">{invoice.design.pageSize} portrait · {formatUpdatedAt(invoice.updatedAt)}</span>
                  <b>{formatCurrency(totals.total)}</b>
                </Link>
                <button type="button" className="recent-card__delete" aria-label={`Hapus invoice ${label}`} onClick={() => deleteInvoice(invoice.id)}>×</button>
              </article>
            )
          })}
          {!invoices.length && <p className="dashboard-recent__empty">Belum ada invoice. Mulai dari invoice kosong atau pilih template di atas.</p>}
        </section>
      </div>
    </section>
  )
}
