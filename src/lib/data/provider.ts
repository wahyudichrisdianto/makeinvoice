import { migrateComposition } from '../blocks/migrate'
import type { AssetRef } from '../blocks/types'
import { fileToDataUrl, type AssetKind, type StoredAsset, uploadSupabaseAsset, validateAssetFile } from './assets'
import { createInvoice, deleteInvoice, getInvoice, listInvoices, updateInvoice } from './invoices'
import { createTemplate, deleteTemplate, listTemplates, updateTemplate } from './templates'
import type { Invoice, TemplateDesign } from './types'

export type ProviderMode = 'local' | 'supabase'

export type InvoiceDataProvider = {
  mode: ProviderMode
  listInvoices: () => Promise<Invoice[]>
  saveInvoice: (invoice: Invoice, orgId?: string) => Promise<Invoice>
  deleteInvoice: (id: string) => Promise<void>
  listTemplates: () => Promise<TemplateDesign[]>
  saveTemplate: (template: TemplateDesign, orgId?: string) => Promise<TemplateDesign>
  deleteTemplate: (id: string) => Promise<void>
  uploadAsset: (input: { orgId: string; kind: AssetKind; file: File }) => Promise<AssetRef>
}

const DB_NAME = 'buatinvoice-demo'
const DB_VERSION = 1
const STORES = { invoices: 'invoices', templates: 'templates', assets: 'assets' } as const
const localOrgId = 'local-demo-org'

function dbRequest<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB gagal diproses.'))
  })
}

function openLocalDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      for (const name of Object.values(STORES)) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB tidak tersedia.'))
  })
}

async function withStore<T>(name: typeof STORES[keyof typeof STORES], mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openLocalDatabase()
  try {
    const transaction = db.transaction(name, mode)
    const result = await dbRequest(action(transaction.objectStore(name)))
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction gagal.')); transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction dibatalkan.')) })
    return result
  } finally { db.close() }
}

function clone<T>(value: T): T { return structuredClone(value) }

function localAssetRef(asset: StoredAsset): AssetRef {
  return { id: asset.id, url: asset.dataUrl, alt: asset.alt }
}

class LocalProvider implements InvoiceDataProvider {
  mode: ProviderMode = 'local'
  async listInvoices() { return clone((await withStore<Invoice[]>(STORES.invoices, 'readonly', (store) => store.getAll())) ?? []) }
  async saveInvoice(invoice: Invoice) { await withStore(STORES.invoices, 'readwrite', (store) => store.put(clone(invoice))); return clone(invoice) }
  async deleteInvoice(id: string) { await withStore(STORES.invoices, 'readwrite', (store) => store.delete(id)) }
  async listTemplates() { return clone((await withStore<TemplateDesign[]>(STORES.templates, 'readonly', (store) => store.getAll())) ?? []) }
  async saveTemplate(template: TemplateDesign) { await withStore(STORES.templates, 'readwrite', (store) => store.put(clone(template))); return clone(template) }
  async deleteTemplate(id: string) { await withStore(STORES.templates, 'readwrite', (store) => store.delete(id)) }
  async uploadAsset(input: { orgId: string; kind: AssetKind; file: File }) {
    validateAssetFile(input.file, input.kind)
    const asset: StoredAsset = { id: globalThis.crypto?.randomUUID?.() ?? `asset-${Date.now()}`, orgId: localOrgId, kind: input.kind, mimeType: input.file.type, sizeBytes: input.file.size, dataUrl: await fileToDataUrl(input.file), alt: input.file.name }
    await withStore(STORES.assets, 'readwrite', (store) => store.put(asset))
    return localAssetRef(asset)
  }
}

function databaseRowToInvoice(row: Record<string, unknown>): Invoice {
  const design = row.design_json as Invoice['design']
  const compositionRaw = row.composition_snapshot ?? design?.composition ?? design
  const composition = migrateComposition(compositionRaw).composition
  const items = Array.isArray(row.invoice_items) ? row.invoice_items.map((item) => {
    const source = item as Record<string, unknown>
    return { id: String(source.id), description: String(source.description ?? ''), unitCost: Number(source.unit_cost ?? 0), quantity: Number(source.quantity ?? 0), taxRate: source.tax_rate == null ? undefined : Number(source.tax_rate) }
  }) : []
  return {
    id: String(row.id), invoiceNumber: String(row.invoice_number), issueDate: String(row.issue_date), dueDate: row.due_date ? String(row.due_date) : undefined,
    seller: (row.seller_json as Invoice['seller']) ?? { name: '' }, buyer: (row.buyer_json as Invoice['buyer']) ?? { name: '' }, items,
    defaultTaxRate: Number(row.default_tax_rate ?? 0), notes: String(row.notes ?? ''), bankDetails: ((row.bank_detail ?? row.bank_details_json) as Invoice['bankDetails'] | undefined) ?? { bank: '', accountNumber: '', accountHolder: '' },
    paymentMethod: row.payment_method ? String(row.payment_method) : undefined, contactOverride: row.contact_override as Invoice['contactOverride'],
    signature: row.signature_name || row.signature_jabatan || row.signature_asset_id ? { name: row.signature_name ? String(row.signature_name) : undefined, role: row.signature_jabatan ? String(row.signature_jabatan) : undefined, asset: row.signature_asset_id ? { id: String(row.signature_asset_id) } : undefined } : undefined,
    status: (row.status as Invoice['status']) ?? 'draft', shareToken: row.share_token ? String(row.share_token) : undefined, design, composition,
    compositionSnapshot: row.composition_snapshot ? composition : undefined,
  }
}

class SupabaseProvider implements InvoiceDataProvider {
  mode: ProviderMode = 'supabase'
  async listInvoices() { return ((await listInvoices()) ?? []).map((row: unknown) => databaseRowToInvoice(row as Record<string, unknown>)) }
  async saveInvoice(invoice: Invoice, orgId?: string) {
    if (!orgId) throw new Error('Organisasi aktif diperlukan untuk menyimpan invoice.')
    const existing = await getInvoice(invoice.id)
    if (existing) { await updateInvoice(invoice.id, invoice); return invoice }
    await createInvoice(orgId, invoice)
    return invoice
  }
  async deleteInvoice(id: string) { await deleteInvoice(id) }
  async listTemplates() {
    const rows = await listTemplates()
    return (rows ?? []).map((row: unknown) => {
      const source = row as Record<string, unknown>
      const legacy = source.design_json as TemplateDesign
      const migrated = migrateComposition(source.composition ?? legacy).composition
      return { ...legacy, id: String(source.id), name: String(source.name), composition: migrated, schemaVersion: Number(source.schema_version ?? 2), visibility: source.visibility === 'global' ? 'global' : 'private' }
    })
  }
  async saveTemplate(template: TemplateDesign, orgId?: string) {
    if (!orgId) throw new Error('Organisasi aktif diperlukan untuk menyimpan template.')
    const payload = { ...template, composition: template.composition ?? migrateComposition(template).composition, schemaVersion: 2 }
    const current = await listTemplates()
    if ((current ?? []).some((row: unknown) => String((row as Record<string, unknown>).id) === template.id)) await updateTemplate(template.id, { name: payload.name, design_json: payload, composition: payload.composition, schema_version: 2, visibility: payload.visibility })
    else await createTemplate(orgId, payload)
    return payload
  }
  async deleteTemplate(id: string) { await deleteTemplate(id) }
  async uploadAsset(input: { orgId: string; kind: AssetKind; file: File }) { return uploadSupabaseAsset(input) }
}

const localProvider = new LocalProvider()
const supabaseProvider = new SupabaseProvider()

export function getDataProvider(authenticated: boolean): InvoiceDataProvider {
  return authenticated ? supabaseProvider : localProvider
}

export async function seedLocalProvider(seed: { invoice: Invoice; templates: TemplateDesign[] }) {
  const invoices = await localProvider.listInvoices()
  const templates = await localProvider.listTemplates()
  if (!invoices.length) await localProvider.saveInvoice(seed.invoice)
  if (!templates.length) for (const template of seed.templates) await localProvider.saveTemplate(template)
}
