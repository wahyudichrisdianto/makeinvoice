import { requireSupabase } from './client'

export async function getCurrentMembership(userId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('org_members').select('org_id, role, orgs(*)').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data
}
