import { PdfCompositionDocument } from '../../lib/blocks/renderCompositionPdf'
import type { Invoice } from '../../lib/data/types'

/** PDF compatibility entry point backed by the same composition walker as HTML. */
export function PdfInvoiceDocument({ invoice }: { invoice: Invoice }) {
  return <PdfCompositionDocument invoice={invoice} />
}
