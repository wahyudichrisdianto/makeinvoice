import { requireSupabase } from './client'

export async function listTaxRules() {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('tax_rules').select('*').order('rate')
  if (error) throw error
  return data
}

export async function createTaxRule(orgId: string, taxRule: { name: string; rate: number; is_default?: boolean }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('tax_rules').insert({ org_id: orgId, ...taxRule }).select().single()
  if (error) throw error
  return data
}

export async function updateTaxRule(id: string, patch: { name?: string; rate?: number; is_default?: boolean }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('tax_rules').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteTaxRule(id: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('tax_rules').delete().eq('id', id)
  if (error) throw error
}
