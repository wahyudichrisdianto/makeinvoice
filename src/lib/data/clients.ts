import { requireSupabase } from './client'

export async function listClients() {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('clients').select('*').order('name')
  if (error) throw error
  return data
}

export async function createClient(orgId: string, client: { name: string; email?: string; address?: string }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('clients').insert({ org_id: orgId, ...client }).select().single()
  if (error) throw error
  return data
}

export async function updateClient(id: string, patch: { name?: string; email?: string; address?: string }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('clients').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteClient(id: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('clients').delete().eq('id', id)
  if (error) throw error
}
