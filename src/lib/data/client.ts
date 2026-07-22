import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
const supabasePublishableKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.PUBLIC_SUPABASE_ANON_KEY
let browserClient: ReturnType<typeof createBrowserClient> | null | undefined

export function getSupabase() {
  if (!supabaseUrl || !supabasePublishableKey) return null
  if (browserClient === undefined) browserClient = createBrowserClient(supabaseUrl, supabasePublishableKey)
  return browserClient
}

export function getPublicSupabase(shareToken: string) {
  if (!supabaseUrl || !supabasePublishableKey) return null
  return createBrowserClient(supabaseUrl, supabasePublishableKey, {
    global: { headers: { 'x-share-token': shareToken } },
  })
}

export function requireSupabase() {
  const client = getSupabase()
  if (!client) throw new Error('Supabase belum dikonfigurasi. Tambahkan PUBLIC_SUPABASE_URL dan PUBLIC_SUPABASE_PUBLISHABLE_KEY.')
  return client
}
