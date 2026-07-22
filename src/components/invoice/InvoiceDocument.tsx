import { CompositionDocument } from '../../lib/blocks/renderComposition'
import type { Invoice } from '../../lib/data/types'

type Props = {
  invoice: Invoice
  compact?: boolean
}

/**
 * Compatibility entry point for every HTML invoice surface.
 * The versioned composition walker transparently migrates a legacy design
 * until the stored v2 composition is present.
 */
export function InvoiceDocument({ invoice, compact = false }: Props) {
  return <CompositionDocument invoice={invoice} compact={compact} />
}
