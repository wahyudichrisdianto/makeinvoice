import { useEffect, useRef, useState } from 'react'

type SlashMenuItem = {
  id: string
  label: string
  description: string
  blockType: string
  getDefaultConfig: () => Record<string, unknown>
}

function getSlashItems(): SlashMenuItem[] {
  return [
    { id: 'brand', label: 'Brand / Logo', description: 'Logo atau teks identitas', blockType: 'brand_logo', getDefaultConfig: () => ({ type: 'brand_logo', alignment: 'left', maxWidth: 112 }) },
    { id: 'metadata', label: 'Metadata invoice', description: 'Nomor, tanggal, jatuh tempo', blockType: 'invoice_metadata', getDefaultConfig: () => ({ type: 'invoice_metadata', showNumber: true, showIssueDate: true, showDueDate: true, alignment: 'right' }) },
    { id: 'parties', label: 'Pihak', description: 'Dari dan tagih ke', blockType: 'parties', getDefaultConfig: () => ({ type: 'parties', showSeller: true, showBuyer: true, sellerLabel: 'From', buyerLabel: 'Bill to', emphasis: 'buyer' }) },
    { id: 'item-table', label: 'Tabel item', description: 'Item invoice dengan kalkulasi', blockType: 'item_table', getDefaultConfig: () => ({ type: 'item_table', showUnitCost: true, showQuantity: true, showTax: true, showAmount: true, headerStyle: 'rule' }) },
    { id: 'totals', label: 'Total', description: 'Subtotal dan total', blockType: 'totals_summary', getDefaultConfig: () => ({ type: 'totals_summary', showSubtotal: true, showTax: true, totalLabel: 'Total', alignment: 'right' }) },
    { id: 'bank', label: 'Pembayaran', description: 'Informasi rekening', blockType: 'bank_detail', getDefaultConfig: () => ({ type: 'bank_detail', label: 'Informasi pembayaran', alignment: 'left' }) },
    { id: 'notes', label: 'Catatan', description: 'Catatan atau terms', blockType: 'notes_terms', getDefaultConfig: () => ({ type: 'notes_terms', label: 'Catatan', style: 'rule' }) },
    { id: 'signature', label: 'Tanda tangan', description: 'Nama, jabatan, gambar', blockType: 'signature', getDefaultConfig: () => ({ type: 'signature' }) },
    { id: 'divider', label: 'Pemisah', description: 'Garis horizontal', blockType: 'divider', getDefaultConfig: () => ({ type: 'divider', style: 'solid', weight: 'thin' }) },
    { id: 'spacer', label: 'Spasi', description: 'Jarak vertikal', blockType: 'spacer', getDefaultConfig: () => ({ type: 'spacer', size: 'md' }) },
    { id: 'free-text', label: 'Teks bebas', description: 'Paragraf dengan formatting', blockType: 'free_text', getDefaultConfig: () => ({ type: 'free_text', content: { nodes: [{ kind: 'paragraph', runs: [{ text: '' }] }] }, alignment: 'left' }) },
    { id: 'image', label: 'Gambar', description: 'Upload gambar', blockType: 'image', getDefaultConfig: () => ({ type: 'image', alignment: 'left', maxWidth: 160 }) },
    { id: 'contact', label: 'Kontak', description: 'Informasi kontak', blockType: 'contact', getDefaultConfig: () => ({ type: 'contact', alignment: 'left' }) },
    { id: 'content-table', label: 'Tabel konten', description: 'Tabel generik non-finansial', blockType: 'content_table', getDefaultConfig: () => ({ type: 'content_table', rows: [['']] }) },
  ]
}

type SlashMenuProps = {
  position?: { x: number; y: number }
  onSelect: (blockType: string, config: Record<string, unknown>) => void
  onClose: () => void
}

export function SlashMenu({ position, onSelect, onClose }: SlashMenuProps) {
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const items = getSlashItems().filter((item) => item.label.toLowerCase().includes(search.toLowerCase()) || item.description.toLowerCase().includes(search.toLowerCase()))

  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => { setSelectedIndex(0) }, [search])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex((prev) => Math.max(prev - 1, 0)) }
      if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault()
        const item = items[selectedIndex]
        onSelect(item.blockType, item.getDefaultConfig())
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [items, selectedIndex, onSelect, onClose])

  return (
    <div className="slash-menu" role="dialog" aria-label="Sisip blok" style={position ? { position: 'fixed', left: position.x, top: position.y, zIndex: 100 } : undefined}>
      <input ref={inputRef} className="slash-menu__search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari blok…" autoFocus />
      <ul className="slash-menu__list" role="listbox" aria-label="Blok tersedia">
        {items.map((item, i) => (
          <li
            key={item.id}
            role="option"
            aria-selected={i === selectedIndex}
            data-selected={i === selectedIndex || undefined}
            onClick={() => { onSelect(item.blockType, item.getDefaultConfig()); onClose() }}
            onMouseEnter={() => setSelectedIndex(i)}
          >
            <strong>{item.label}</strong>
            <span>{item.description}</span>
          </li>
        ))}
        {!items.length && <li className="slash-menu__empty" role="option" aria-disabled>Blok tidak ditemukan</li>}
      </ul>
    </div>
  )
}

export function allSlashBlockTypes(): string[] {
  return getSlashItems().map((item) => item.blockType)
}
