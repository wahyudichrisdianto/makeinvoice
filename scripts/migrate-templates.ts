import { createClient } from '@supabase/supabase-js'
import { backfillTemplateCompositions } from '../src/lib/data/templates'

declare const process: { env: Record<string, string | undefined> }

const url = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceRoleKey) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this migration script.')
}

const client = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const summary = await backfillTemplateCompositions(client)
console.log(`Template composition backfill complete: ${summary.migrated} migrated, ${summary.skipped} already current, ${summary.scanned} scanned.`)
