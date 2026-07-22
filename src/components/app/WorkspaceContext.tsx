import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { fileToDataUrl, validateAssetFile, type AssetKind } from '../../lib/data/assets'
import type { Invoice, InvoiceItem, TemplateDesign } from '../../lib/data/types'
import { demoInvoice, dogfoodInvoice, invoiceTemplates } from '../../lib/invoice/fixtures'
import { resolveInvoiceComposition } from '../../lib/blocks/renderComposition'
import { SEED_VERSION } from '../../lib/blocks/migrate'

type SaveState = 'saved' | 'saving' | 'error'
type WorkspaceValue = {
  invoices: Invoice[]
  templates: TemplateDesign[]
  saveState: SaveState
  getInvoice: (id: string) => Invoice | undefined
  createInvoice: (templateId?: string) => string
  updateInvoice: (id: string, updater: (current: Invoice) => Invoice) => void
  deleteInvoice: (id: string) => void
  addTemplate: (name: string) => void
  deleteTemplate: (id: string) => void
  uploadAsset: (kind: AssetKind, file: File) => Promise<{ id: string; url?: string; alt?: string }>
}

const WorkspaceContext = createContext<WorkspaceValue | undefined>(undefined)
const invoicesKey = 'buatinvoice:invoices'
const templatesKey = 'buatinvoice:templates'
const legacyInvoiceKey = 'buatinvoice:invoice'

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }
function uid(prefix: string) { return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now()}` }
function byUpdatedAtDesc(a: Invoice, b: Invoice) { return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') }
function withComposition(invoice: Invoice): Invoice { return { ...invoice, composition: resolveInvoiceComposition(invoice) } }

function seedInvoices(): Invoice[] {
  const now = new Date().toISOString()
  try {
    const stored = window.localStorage.getItem(invoicesKey)
    if (stored) {
      const parsed = JSON.parse(stored) as Invoice[]
      if (Array.isArray(parsed) && parsed.length) return parsed.map(withComposition)
    }
    const legacy = window.localStorage.getItem(legacyInvoiceKey)
    if (legacy) return [withComposition(JSON.parse(legacy) as Invoice)]
  } catch { /* storage unavailable or corrupt: fall back to the demo seed */ }
  const dogfood = withComposition(clone(dogfoodInvoice))
  return [{ ...dogfood, createdAt: now, updatedAt: now }]
}

function seedTemplates(): TemplateDesign[] {
  try {
    const stored = window.localStorage.getItem(templatesKey)
    if (stored) {
      const parsed = JSON.parse(stored) as TemplateDesign[]
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
  } catch { /* fall back to the starter templates */ }
  return clone(invoiceTemplates)
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)
  const [templates, setTemplates] = useState<TemplateDesign[]>(seedTemplates)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const skipFirstSave = useRef(true)

  useEffect(() => {
    if (skipFirstSave.current) { skipFirstSave.current = false; return }
    setSaveState('saving')
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(invoicesKey, JSON.stringify(invoices))
        window.localStorage.setItem(templatesKey, JSON.stringify(templates))
        setSaveState('saved')
      } catch { setSaveState('error') }
    }, 550)
    return () => window.clearTimeout(timer)
  }, [invoices, templates])

  useEffect(() => {
    const storedVersion = parseInt(localStorage.getItem('buatinvoice:seedVersion') ?? '0')
    if (storedVersion < SEED_VERSION) {
      setInvoices((current) => current.map((inv) => {
        if (inv.seller.name === 'Wahyudi Chrisdianto' || inv.id === 'invoice-nomads') {
          const dogfood = withComposition(clone(dogfoodInvoice))
          return { ...dogfood, updatedAt: new Date().toISOString() }
        }
        return inv
      }))
      localStorage.setItem('buatinvoice:seedVersion', String(SEED_VERSION))
    }
  }, [])

  const value = useMemo<WorkspaceValue>(() => {
    const sorted = [...invoices].sort(byUpdatedAtDesc)
    return {
      invoices: sorted,
      templates,
      saveState,
      getInvoice: (id) => invoices.find((invoice) => invoice.id === id),
      createInvoice: (templateId) => {
        const now = new Date().toISOString()
        const base = sorted[0] ?? withComposition(clone(demoInvoice))
        const design = clone(templates.find((template) => template.id === templateId) ?? base.design)
        const invoice = withComposition({
          ...clone(demoInvoice),
          id: uid('inv'),
          invoiceNumber: '',
          issueDate: now.slice(0, 10),
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
          seller: clone(base.seller),
          buyer: { name: '' },
          items: [{ id: uid('item'), description: '', unitCost: 0, quantity: 1 }],
          notes: '',
          bankDetails: clone(base.bankDetails),
          paymentMethod: base.paymentMethod,
          contactOverride: undefined,
          signature: base.signature ? clone(base.signature) : undefined,
          status: 'draft' as const,
          shareToken: undefined,
          design,
          createdAt: now,
          updatedAt: now,
        })
        setInvoices((current) => [invoice, ...current])
        return invoice.id
      },
      updateInvoice: (id, updater) => setInvoices((current) => current.map((invoice) => invoice.id === id ? { ...updater(invoice), updatedAt: new Date().toISOString() } : invoice)),
      deleteInvoice: (id) => setInvoices((current) => current.filter((invoice) => invoice.id !== id)),
      addTemplate: (name) => {
        const source = sorted[0] ?? withComposition(clone(demoInvoice))
        setTemplates((current) => [
          ...current,
          {
            ...source.design,
            id: uid('template'),
            name,
            composition: clone(resolveInvoiceComposition(source)),
            schemaVersion: 2,
            visibility: 'private',
          },
        ])
      },
      deleteTemplate: (id) => setTemplates((current) => current.filter((template) => template.id !== id)),
      uploadAsset: async (kind, file) => {
        validateAssetFile(file, kind)
        return { id: uid('asset'), url: await fileToDataUrl(file), alt: file.name }
      },
    }
  }, [invoices, templates, saveState])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return value
}

export function replaceItem(items: InvoiceItem[], id: string, patch: Partial<InvoiceItem>) {
  return items.map((item) => item.id === id ? { ...item, ...patch } : item)
}
