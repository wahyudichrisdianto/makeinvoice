import type { Invoice } from './types'
import { getPublicSupabase, requireSupabase } from './client'

export async function listInvoices() {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('invoices').select('*, invoice_items(*)').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getInvoice(id: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('invoices').select('*, invoice_items(*)').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function getSharedInvoice(shareToken: string) {
  const supabase = getPublicSupabase(shareToken)
  if (!supabase) return null
  const { data, error } = await supabase.from('invoices').select('*, invoice_items(*)').eq('share_token', shareToken).maybeSingle()
  if (error) throw error
  return data
}

export async function createInvoice(orgId: string, invoice: Invoice) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('invoices').insert({
    id: invoice.id,
    org_id: orgId,
    invoice_number: invoice.invoiceNumber,
    issue_date: invoice.issueDate,
    due_date: invoice.dueDate ?? null,
    seller_json: invoice.seller,
    buyer_json: invoice.buyer,
    design_json: invoice.design,
    default_tax_rate: invoice.defaultTaxRate,
    notes: invoice.notes,
    bank_details_json: invoice.bankDetails,
    bank_detail: invoice.bankDetails,
    payment_method: invoice.paymentMethod ?? null,
    contact_override: invoice.contactOverride ?? null,
    signature_name: invoice.signature?.name ?? null,
    signature_jabatan: invoice.signature?.role ?? null,
    signature_asset_id: invoice.signature?.asset?.id ?? null,
    composition_snapshot: invoice.compositionSnapshot ?? invoice.composition ?? null,
    composition_schema_version: invoice.compositionSnapshot || invoice.composition ? 2 : null,
    status: invoice.status,
  }).select().single()
  if (error) throw error
  if (invoice.items.length) {
    const { error: itemsError } = await supabase.from('invoice_items').insert(invoice.items.map((item, position) => ({
      id: item.id,
      invoice_id: data.id,
      position,
      description: item.description,
      unit_cost: item.unitCost,
      quantity: item.quantity,
      tax_rate: item.taxRate ?? null,
    })))
    if (itemsError) throw itemsError
  }
  return data
}

export async function updateInvoice(id: string, patch: Partial<Invoice>) {
  const supabase = requireSupabase()
  const row = {
    invoice_number: patch.invoiceNumber,
    issue_date: patch.issueDate,
    due_date: patch.dueDate,
    seller_json: patch.seller,
    buyer_json: patch.buyer,
    design_json: patch.design,
    default_tax_rate: patch.defaultTaxRate,
    notes: patch.notes,
    bank_details_json: patch.bankDetails,
    bank_detail: patch.bankDetails,
    payment_method: patch.paymentMethod,
    contact_override: patch.contactOverride,
    signature_name: patch.signature?.name,
    signature_jabatan: patch.signature?.role,
    signature_asset_id: patch.signature?.asset?.id,
    composition_snapshot: patch.compositionSnapshot,
    composition_schema_version: patch.compositionSnapshot ? 2 : undefined,
    status: patch.status,
    share_token: patch.shareToken,
  }
  const defined = Object.fromEntries(Object.entries(row).filter(([, value]) => value !== undefined))
  const { data, error } = await supabase.from('invoices').update(defined).eq('id', id).select().single()
  if (error) throw error
  if (patch.items) {
    const { error: removeError } = await supabase.from('invoice_items').delete().eq('invoice_id', id)
    if (removeError) throw removeError
    if (patch.items.length) {
      const { error: insertError } = await supabase.from('invoice_items').insert(patch.items.map((item, position) => ({
        id: item.id, invoice_id: id, position, description: item.description, unit_cost: item.unitCost, quantity: item.quantity, tax_rate: item.taxRate ?? null,
      })))
      if (insertError) throw insertError
    }
  }
  return data
}

export async function deleteInvoice(id: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('invoices').delete().eq('id', id)
  if (error) throw error
}

export async function reserveInvoiceSequence(orgId: string, year: number) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('reserve_org_invoice_sequence', { p_org_id: orgId, p_year: year })
  if (error) throw error
  return data as number
}

export function formatInvoiceNumber(year: number, sequence: number) {
  return `INV/${year}/${String(sequence).padStart(4, '0')}`
}
