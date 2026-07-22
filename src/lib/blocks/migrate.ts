import { z } from 'zod'
import {
  COMPOSITION_SCHEMA_VERSION,
  type BlockInstance,
  type BlockType,
  type TemplateComposition,
  templateCompositionSchema,
  blockConfigSchema,
  type BlockConfig,
} from './types'

export const SEED_VERSION = 1

type LegacyTemplateDesign = {
  pageSize?: unknown
  accentColor?: unknown
  header?: { logoText?: unknown; showInvoiceLabel?: unknown }
  table?: { showUnitCost?: unknown; showTax?: unknown }
  footer?: { noteLabel?: unknown; showBankDetails?: unknown }
}

export type CompositionMigrationResult = {
  composition: TemplateComposition
  schemaVersion: typeof COMPOSITION_SCHEMA_VERSION
  migrated: boolean
}

const legacyTemplateDesignSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  pageSize: z.enum(['A5', 'A4', 'LETTER']).optional(),
  accentColor: z.string().optional(),
  header: z.object({
    logoText: z.string().optional(),
    showInvoiceLabel: z.boolean().optional(),
  }).optional(),
  table: z.object({
    showUnitCost: z.boolean().optional(),
    showTax: z.boolean().optional(),
  }).optional(),
  footer: z.object({
    noteLabel: z.string().optional(),
    showBankDetails: z.boolean().optional(),
  }).optional(),
})

function legacyBlock(id: string, block: Record<string, unknown>): BlockInstance {
  return { id, type: block.type as BlockType, visible: true, config: blockConfigSchema.parse(block) as BlockConfig }
}

/**
 * Legacy TemplateDesign → TemplateComposition v2 mapping.
 *
 * | Legacy field                         | v2 section / block                         |
 * | ------------------------------------ | ------------------------------------------ |
 * | header.logoText                      | header / brand_logo.textFallback           |
 * | header.showInvoiceLabel              | header / invoice_title                     |
 * | implicit invoice metadata            | header / invoice_metadata                  |
 * | implicit seller + buyer layout       | parties / parties (two-column section)     |
 * | table.showUnitCost, table.showTax    | items / item_table presentation flags      |
 * | implicit totals                      | totals / totals_summary                    |
 * | footer.showBankDetails               | footer / bank_detail                       |
 * | footer.noteLabel                     | footer / notes_terms.label                 |
 *
 * Accent color had no stable v2 token field in the resolved composition model. It remains
 * owned by future page/theme tokens instead of being copied into individual block configs.
 */
export function migrateV1TemplateDesign(legacy: LegacyTemplateDesign): TemplateComposition {
  const parsed = legacyTemplateDesignSchema.parse(legacy)
  const headerBlocks: BlockInstance[] = []

  if (parsed.header?.logoText) {
    headerBlocks.push(legacyBlock('legacy-brand', {
      type: 'brand_logo',
      textFallback: parsed.header.logoText,
      alignment: 'left',
      maxWidth: 112,
    }))
  }

  if (parsed.header?.showInvoiceLabel ?? true) {
    headerBlocks.push(legacyBlock('legacy-title', {
      type: 'invoice_title',
      label: 'Invoice',
      alignment: 'left',
      tone: 'default',
      size: 'large',
    }))
  }

  headerBlocks.push(legacyBlock('legacy-metadata', {
    type: 'invoice_metadata',
    showNumber: true,
    showIssueDate: true,
    showDueDate: true,
    alignment: 'right',
  }))

  const footerBlocks: BlockInstance[] = []
  if (parsed.footer?.showBankDetails ?? true) {
    footerBlocks.push(legacyBlock('legacy-bank', {
      type: 'bank_detail',
      label: 'Informasi pembayaran',
      alignment: 'left',
    }))
  }
  footerBlocks.push(legacyBlock('legacy-notes', {
    type: 'notes_terms',
    label: parsed.footer?.noteLabel || 'Catatan',
    style: 'rule',
  }))

  return migrateV2ToV3({
    schemaVersion: 2,
    pageSize: parsed.pageSize ?? 'A5',
    sections: [
      {
        id: 'legacy-header',
        role: 'header',
        layout: 'brand-left',
        pageBreak: 'avoid',
        columns: [
          { id: 'legacy-header-content', width: '2/3', blocks: headerBlocks.filter((block) => block.type !== 'invoice_metadata') },
          { id: 'legacy-header-metadata', width: '1/3', blocks: headerBlocks.filter((block) => block.type === 'invoice_metadata') },
        ],
      },
      {
        id: 'legacy-parties',
        role: 'parties',
        layout: 'two-column',
        pageBreak: 'avoid',
        columns: [{
          id: 'legacy-parties-content',
          width: 'full',
          blocks: [legacyBlock('legacy-parties-block', {
            type: 'parties',
            showSeller: true,
            showBuyer: true,
            sellerLabel: 'From',
            buyerLabel: 'Bill to',
            emphasis: 'buyer',
          })],
        }],
      },
      {
        id: 'legacy-items',
        role: 'items',
        layout: 'standard',
        pageBreak: 'auto',
        columns: [{
          id: 'legacy-items-content',
          width: 'full',
          blocks: [legacyBlock('legacy-item-table', {
            type: 'item_table',
            showUnitCost: parsed.table?.showUnitCost ?? true,
            showQuantity: true,
            showTax: parsed.table?.showTax ?? true,
            showAmount: true,
            headerStyle: 'rule',
          })],
        }],
      },
      {
        id: 'legacy-totals',
        role: 'totals',
        layout: 'align-right',
        pageBreak: 'avoid',
        columns: [{
          id: 'legacy-totals-content',
          width: 'full',
          blocks: [legacyBlock('legacy-totals-block', {
            type: 'totals_summary',
            showSubtotal: true,
            showTax: true,
            totalLabel: 'Total',
            alignment: 'right',
          })],
        }],
      },
      {
        id: 'legacy-footer',
        role: 'footer',
        layout: 'stacked',
        pageBreak: 'avoid',
        columns: [{ id: 'legacy-footer-content', width: 'full', blocks: footerBlocks }],
      },
    ],
  })
}

function migrateV2ToV3(v2: { schemaVersion: number; pageSize: unknown; sections: Array<{ id: string; role: string; layout?: string; pageBreak: string; columns: Array<{ id: string; width: string; blocks: Array<{ id: string; type: string; visible: boolean; config: Record<string, unknown> }> }> }> }): TemplateComposition {
  const sections = v2.sections.map((section) => ({
    ...section,
    columns: section.columns.map((column) => ({
      ...column,
      blocks: column.blocks.map((block) => ({
        ...block,
        config: blockConfigSchema.parse(block.config) as BlockConfig,
      })),
    })),
  }))

  return templateCompositionSchema.parse({
    schemaVersion: 3,
    pageSize: v2.pageSize,
    sections,
  })
}

export function createBlankComposition(pageSize: TemplateComposition['pageSize'] = 'A5'): TemplateComposition {
  return templateCompositionSchema.parse({
    schemaVersion: COMPOSITION_SCHEMA_VERSION,
    pageSize,
    sections: [],
  })
}

export function migrateComposition(raw: unknown): CompositionMigrationResult {
  // Quick-path: already current version with all defaults filled
  const current = templateCompositionSchema.safeParse(raw)
  if (current.success) {
    return { composition: current.data, schemaVersion: COMPOSITION_SCHEMA_VERSION, migrated: false }
  }

  // v2 → v3 migration: schemaVersion=2 but lacks new v3 fields
  const v2 = z.object({
    schemaVersion: z.literal(2),
    pageSize: z.string().optional(),
    sections: z.array(z.any()),
  }).safeParse(raw)
  if (v2.success) {
    return {
      composition: migrateV2ToV3(v2.data as Parameters<typeof migrateV2ToV3>[0]),
      schemaVersion: COMPOSITION_SCHEMA_VERSION,
      migrated: true,
    }
  }

  // Legacy v1 TemplateDesign → v3 migration
  const legacy = legacyTemplateDesignSchema.safeParse(raw)
  if (legacy.success) {
    return {
      composition: migrateV1TemplateDesign(legacy.data),
      schemaVersion: COMPOSITION_SCHEMA_VERSION,
      migrated: true,
    }
  }

  throw new Error('Template composition is neither a valid v3 composition nor a migratable v2 composition or TemplateDesign v1 object.')
}
