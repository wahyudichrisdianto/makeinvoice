import type { SupabaseClient } from '@supabase/supabase-js'
import { migrateComposition } from '../blocks/migrate'
import type { TemplateComposition } from '../blocks/types'
import type { TemplateDesign } from './types'
import { requireSupabase } from './client'

type TemplateBackfillRow = {
  id: string
  design_json: unknown
  composition: unknown | null
  schema_version: number | null
}

export type TemplateBackfillSummary = {
  scanned: number
  migrated: number
  skipped: number
}

export async function listTemplates() {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('templates').select('*').order('is_default', { ascending: false }).order('created_at')
  if (error) throw error
  return data
}

export async function createTemplate(orgId: string, design: TemplateDesign) {
  const supabase = requireSupabase()
  const migrated = migrateComposition(design.composition ?? design)
  const { data, error } = await supabase.from('templates').insert({
    org_id: orgId,
    name: design.name,
    design_json: design,
    composition: migrated.composition,
    schema_version: migrated.schemaVersion,
    visibility: design.visibility ?? 'private',
  }).select().single()
  if (error) throw error
  return data
}

export async function updateTemplate(id: string, patch: { name?: string; design_json?: TemplateDesign; composition?: TemplateComposition; schema_version?: number; visibility?: 'private' | 'global'; is_default?: boolean }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('templates').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteTemplate(id: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('templates').delete().eq('id', id)
  if (error) throw error
}

/**
 * Migrates legacy design_json rows in-place. The caller supplies a privileged client only for
 * batch administration; all actual table access remains inside the data repository layer.
 */
export async function backfillTemplateCompositions(client: SupabaseClient): Promise<TemplateBackfillSummary> {
  const pageSize = 100
  let offset = 0
  const summary: TemplateBackfillSummary = { scanned: 0, migrated: 0, skipped: 0 }

  while (true) {
    const { data, error } = await client
      .from('templates')
      .select('id, design_json, composition, schema_version')
      .range(offset, offset + pageSize - 1)

    if (error) throw error
    const rows = (data ?? []) as TemplateBackfillRow[]
    if (!rows.length) return summary

    for (const row of rows) {
      summary.scanned += 1
      const source = row.composition ?? row.design_json
      const result = migrateComposition(source)
      const shouldWrite = result.migrated || row.schema_version !== result.schemaVersion || row.composition == null

      if (!shouldWrite) {
        summary.skipped += 1
        continue
      }

      const { error: updateError } = await client
        .from('templates')
        .update({
          composition: result.composition satisfies TemplateComposition,
          schema_version: result.schemaVersion,
        })
        .eq('id', row.id)

      if (updateError) throw updateError
      summary.migrated += 1
    }

    if (rows.length < pageSize) return summary
    offset += pageSize
  }
}
