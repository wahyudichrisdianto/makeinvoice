import { getSupabase } from '../data/client'

function unavailable() {
  return { error: 'Supabase belum dikonfigurasi. Tambahkan kredensial ke .env untuk menggunakan autentikasi.' }
}

export async function signInWithPassword(email: string, password: string) {
  const supabase = getSupabase()
  if (!supabase) return unavailable()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return { error: error?.message }
}

export async function signUp(email: string, password: string) {
  const supabase = getSupabase()
  if (!supabase) return unavailable()
  const { error } = await supabase.auth.signUp({ email, password })
  return { error: error?.message }
}

export async function signOut() {
  const supabase = getSupabase()
  if (!supabase) return unavailable()
  const { error } = await supabase.auth.signOut()
  return { error: error?.message }
}
