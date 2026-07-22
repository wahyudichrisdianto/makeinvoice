import type { TemplateComposition } from './types'

export const compositionFixture: TemplateComposition = {
  schemaVersion: 3,
  pageSize: 'A5',
  sections: [
    {
      id: 'fixture-header',
      role: 'header',
      layout: 'brand-right',
      pageBreak: 'avoid',
      columns: [
        {
          id: 'fixture-header-brand',
          width: '2/3',
          blocks: [
            { id: 'fixture-brand', type: 'brand_logo', visible: true, config: { type: 'brand_logo', textFallback: 'KAIYU', alignment: 'left', maxWidth: 112 } },
            { id: 'fixture-title', type: 'invoice_title', visible: true, config: { type: 'invoice_title', label: 'Invoice', alignment: 'left', tone: 'default', size: 'large' } },
          ],
        },
        {
          id: 'fixture-header-metadata',
          width: '1/3',
          blocks: [
            { id: 'fixture-metadata', type: 'invoice_metadata', visible: true, config: { type: 'invoice_metadata', showNumber: true, showIssueDate: true, showDueDate: true, invNoLabel: 'Inv No.', issueDateLabel: 'Tanggal', dueDateLabel: 'Jatuh tempo', alignment: 'right' } },
          ],
        },
      ],
    },
    {
      id: 'fixture-parties',
      role: 'parties',
      layout: 'two-column',
      pageBreak: 'avoid',
      columns: [{
        id: 'fixture-parties-column',
        width: 'full',
        blocks: [
          { id: 'fixture-parties-block', type: 'parties', visible: true, config: { type: 'parties', showSeller: true, showBuyer: true, sellerLabel: 'From', buyerLabel: 'Bill to', showContact: true, emphasis: 'buyer' } },
          { id: 'fixture-payment', type: 'payment_method', visible: true, config: { type: 'payment_method', label: 'Metode pembayaran', alignment: 'right' } },
          { id: 'fixture-contact', type: 'contact', visible: true, config: { type: 'contact', label: 'Kontak', alignment: 'left' } },
        ],
      }],
    },
    {
      id: 'fixture-items',
      role: 'items',
      layout: 'standard',
      pageBreak: 'auto',
      columns: [{
        id: 'fixture-items-column',
        width: 'full',
        blocks: [
          { id: 'fixture-table', type: 'item_table', visible: true, config: { type: 'item_table', showUnitCost: true, showQuantity: true, showTax: true, showAmount: true, descriptionLabel: 'Deskripsi', unitCostLabel: 'Unit cost', quantityLabel: 'Qty / rate', taxLabel: 'Pajak', amountLabel: 'Jumlah', headerStyle: 'rule' } },
          { id: 'fixture-divider', type: 'divider', visible: true, config: { type: 'divider', style: 'solid', weight: 'thin' } },
        ],
      }],
    },
    {
      id: 'fixture-totals',
      role: 'totals',
      layout: 'align-right',
      pageBreak: 'avoid',
      columns: [{
        id: 'fixture-totals-column',
        width: 'full',
        blocks: [
          { id: 'fixture-totals-block', type: 'totals_summary', visible: true, config: { type: 'totals_summary', showSubtotal: true, showTax: true, subtotalLabel: 'Subtotal', totalLabel: 'Total', alignment: 'right' } },
          { id: 'fixture-spacer', type: 'spacer', visible: true, config: { type: 'spacer', size: 'md' } },
        ],
      }],
    },
    {
      id: 'fixture-footer',
      role: 'footer',
      layout: 'columns',
      pageBreak: 'avoid',
      columns: [{
        id: 'fixture-footer-column',
        width: 'full',
        blocks: [
          { id: 'fixture-notes', type: 'notes_terms', visible: true, config: { type: 'notes_terms', label: 'Terms', style: 'rule' } },
          { id: 'fixture-bank', type: 'bank_detail', visible: true, config: { type: 'bank_detail', label: 'Pembayaran', bankLabel: 'Bank', accountNumberLabel: 'No rekening', accountHolderLabel: 'Pemilik', alignment: 'left' } },
          { id: 'fixture-signature', type: 'signature', visible: true, config: { type: 'signature', alignment: 'right', showName: true, showRole: true, maxWidth: 176 } },
        ],
      }],
    },
    {
      id: 'fixture-custom',
      role: 'custom',
      layout: 'flow',
      pageBreak: 'auto',
      columns: [{
        id: 'fixture-custom-column',
        width: 'full',
        blocks: [
          { id: 'fixture-free-text', type: 'free_text', visible: true, config: { type: 'free_text', alignment: 'left', content: { nodes: [{ kind: 'paragraph', runs: [{ text: 'Terima kasih', bold: true }] }] } } },
          { id: 'fixture-image', type: 'image', visible: true, config: { type: 'image', fit: 'contain', alignment: 'center', maxWidth: 240 } },
        ],
      }],
    },
  ],
}

export const invalidHeaderLayoutFixture = {
  ...compositionFixture,
  sections: compositionFixture.sections.map((section) => section.id === 'fixture-header' ? { ...section, layout: 'two-column' } : section),
}

export const legacyTemplateDesignFixture = {
  id: 'legacy-nomads',
  name: 'Nomads classic',
  pageSize: 'A5',
  accentColor: '#e8563d',
  header: { logoText: 'k a i y u', showInvoiceLabel: true },
  table: { showUnitCost: true, showTax: true },
  footer: { noteLabel: 'Catatan', showBankDetails: true },
}
