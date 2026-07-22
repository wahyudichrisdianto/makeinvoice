import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { InvoiceDocument } from '../invoice/InvoiceDocument'
import { googleFonts } from '../../lib/fonts/googleFonts'
import { demoInvoice } from '../../lib/invoice/fixtures'
import { useWorkspace } from './WorkspaceContext'

const protectedTemplateIds = ['nomads-classic', 'kanvas-mini', 'blank']

function fontLabel(fontFamily: string) {
  return googleFonts.find((font) => font.family === fontFamily)?.label ?? fontFamily
}

export function TemplateManager() {
  const { invoices, templates, addTemplate, deleteTemplate, createInvoice } = useWorkspace()
  const navigate = useNavigate()
  const previewBase = invoices[0] ?? demoInvoice
  const [name, setName] = useState('')
  const saveTemplate = () => {
    const templateName = name.trim()
    if (!templateName) return
    addTemplate(templateName)
    setName('')
  }
  const createFromTemplate = (templateId: string) => {
    const invoiceId = createInvoice(templateId)
    void navigate({ to: '/app/invoices/$invoiceId', params: { invoiceId } })
  }
  return (
    <section className="template-workspace" aria-label="Manajemen template">
      <header className="template-heading">
        <div>
          <p>Manajemen template</p>
          <h1>Tampilan yang tetap milikmu.</h1>
          <span>Invoice menyimpan snapshot tampilan saat dibuat, jadi mengubah template tidak akan menyentuh dokumen terdahulu.</span>
        </div>
      </header>

      <div className="template-save no-print">
        <label>
          <span>Nama template baru</span>
          <input
            value={name}
            placeholder="Contoh: Nomads A5"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') saveTemplate() }}
          />
        </label>
        <button type="button" className="button button--primary" onClick={saveTemplate}>Simpan tampilan sekarang</button>
      </div>

      <div className="template-list" role="list" aria-label="Daftar template">
        {templates.map((template) => {
          const isProtected = protectedTemplateIds.includes(template.id)
          return (
            <article key={template.id} className="template-row" role="listitem">
              <div className="template-row__preview" aria-hidden="true">
                <InvoiceDocument invoice={{ ...previewBase, design: template, composition: template.composition }} compact />
              </div>
              <div className="template-row__meta">
                <p><i style={{ background: template.accentColor }} aria-hidden="true" />{template.pageSize} portrait · {fontLabel(template.fontFamily)}</p>
                <h2>{template.name}</h2>
                <span>{isProtected ? 'Template bawaan' : 'Template tersimpan'}</span>
              </div>
              <div className="template-row__actions">
                <button type="button" className="template-row__use" onClick={() => createFromTemplate(template.id)}>Buat invoice</button>
                {!isProtected && <button type="button" className="template-row__danger" onClick={() => deleteTemplate(template.id)}>Hapus</button>}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
