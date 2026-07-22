import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getCurrentMembership } from '../data/orgs'
import { getSupabase } from '../data/client'

type SessionState = { user: User | null; org: unknown | null; role: string | null; loading: boolean }

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ user: null, org: null, role: null, loading: true })
  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) { setState({ user: null, org: null, role: null, loading: false }); return }
    const update = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) { setState({ user: null, org: null, role: null, loading: false }); return }
      const membership = await getCurrentMembership(session.user.id)
      setState({ user: session.user, org: membership?.orgs ?? null, role: membership?.role ?? null, loading: false })
    }
    void update()
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void update() })
    return () => subscription.unsubscribe()
  }, [])
  return state
}
