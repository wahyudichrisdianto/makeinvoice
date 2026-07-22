import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { InvoiceDocument } from '../invoice/InvoiceDocument'
import {
  addSection,
  deleteBlock,
  deleteSection,
  findBlock,
  insertBlock,
  moveBlock,
  moveSection,
  setSectionColumnCount,
  setSectionRole,
  toggleBlock,
  updateBlockConfig,
  updateSectionSettings,
} from '../../lib/blocks/actions'
import { resolveInvoiceComposition } from '../../lib/blocks/renderComposition'
import { allBlockDefinitions, getBlockDefinition, type BlockPaletteGroup } from '../../lib/blocks/registry'
import { layoutsForSection, type BlockType, type PageSize, type Section, type SectionRole, type TemplateComposition } from '../../lib/blocks/types'
import { taxRules } from '../../lib/invoice/fixtures'
import { googleFonts, googleFontStack, loadGoogleFont, resolveGoogleFont, type GoogleFontFamily } from '../../lib/fonts/googleFonts'
import type { Invoice, InvoiceItem } from '../../lib/data/types'
import { replaceItem, useWorkspace } from './WorkspaceContext'

type EditorMode = 'data' | 'layout' | 'blocks'

const pageSizes: { id: PageSize; label: string; caption: string }[] = [
  { id: 'A5', label: 'A5', caption: 'Ringkas' },
  { id: 'A4', label: 'A4', caption: 'Luas' },
  { id: 'LETTER', label: 'Letter', caption: 'US print' },
]

const modes: { id: EditorMode; label: string; description: string }[] = [
  { id: 'data', label: 'Data', description: 'Isi nilai invoice' },
  { id: 'layout', label: 'Layout', description: 'Atur susunan dokumen' },
  { id: 'blocks', label: 'Blocks', description: 'Pilih komponen' },
]

const groupLabels: Record<BlockPaletteGroup, string> = {
  identitas: 'Identitas',
  konten: 'Konten invoice',
  'pihak-pembayaran': 'Pihak & pembayaran',
  'tanda-tangan-catatan': 'Catatan & persetujuan',
  layout: 'Struktur',
}

const roles: { id: SectionRole; label: string; caption: string }[] = [
  { id: 'header', label: 'Header', caption: 'Brand, judul, metadata' },
  { id: 'parties', label: 'Pihak', caption: 'Dari dan tagih ke' },
  { id: 'items', label: 'Item', caption: 'Tabel rincian' },
  { id: 'totals', label: 'Total', caption: 'Ringkasan nilai' },
  { id: 'footer', label: 'Footer', caption: 'Catatan dan tanda tangan' },
  { id: 'custom', label: 'Custom', caption: 'Area bebas' },
]

function uid(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`
}

function numberValue(value: string) {
  const next = Number(value)
  return Number.isFinite(next) ? next : 0
}

function makeItem(): InvoiceItem {
  return { id: uid('item'), description: 'Item baru', unitCost: 0, quantity: 1 }
}

function roleLabel(role: SectionRole) {
  return roles.find((item) => item.id === role)?.label ?? role
}

function SignaturePad({ asset, onChange, uploadAsset }: { asset?: NonNullable<Invoice['signature']>['asset']; onChange: (asset?: NonNullable<Invoice['signature']>['asset']) => void; uploadAsset: (file: File) => Promise<NonNullable<Invoice['signature']>['asset']> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [mode, setMode] = useState<'upload' | 'draw'>('upload')

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left) * (canvas.width / rect.width)
    const y = (event.clientY - rect.top) * (canvas.height / rect.height)
    const context = canvas.getContext('2d')
    if (!context) return
    if (!drawing.current) {
      context.beginPath()
      context.moveTo(x, y)
      drawing.current = true
    } else {
      context.lineTo(x, y)
      context.stroke()
    }
  }

  const finish = () => {
    const canvas = canvasRef.current
    if (!canvas || !drawing.current) return
    drawing.current = false
    canvas.toBlob((blob) => {
      if (blob) void uploadAsset(new File([blob], 'signature.png', { type: 'image/png' })).then(onChange)
    }, 'image/png')
  }

  const clear = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    onChange(undefined)
  }

  return <div className="signature-pad">
    <div className="signature-pad__tabs">
      <button type="button" data-active={mode === 'upload' || undefined} onClick={() => setMode('upload')}>Upload</button>
      <button type="button" data-active={mode === 'draw' || undefined} onClick={() => setMode('draw')}>Gambar</button>
    </div>
    {mode === 'upload' ? <label className="signature-pad__upload"><span>{asset?.url ? 'Gambar siap dipakai. Pilih file untuk mengganti.' : 'Pilih PNG, JPG, atau WebP.'}</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadAsset(file).then(onChange); event.currentTarget.value = '' }} /></label> : <canvas ref={canvasRef} width="480" height="130" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); draw(event) }} onPointerMove={draw} onPointerUp={finish} onPointerLeave={finish} />}
    <div className="signature-pad__status"><span>{asset?.url ? 'Tanda tangan siap dipakai' : 'Belum ada tanda tangan'}</span><button type="button" onClick={clear}>Bersihkan</button></div>
  </div>
}

function DataPanel({ invoice, update, uploadAsset }: { invoice: Invoice; update: (patch: Partial<Invoice>) => void; uploadAsset: (file: File) => Promise<NonNullable<Invoice['signature']>['asset']> }) {
  const updateItem = (id: string, patch: Partial<InvoiceItem>) => update({ items: replaceItem(invoice.items, id, patch) })

  return <div className="builder-panel__body builder-data-panel">
    <section className="builder-form-section">
      <div className="builder-section-heading"><h2>Detail invoice</h2><p>Nilai ini langsung muncul di pratinjau.</p></div>
      <div className="form-grid form-grid--two">
        <label><span>Nomor invoice</span><input value={invoice.invoiceNumber} onChange={(event) => update({ invoiceNumber: event.target.value })} /></label>
        <label><span>Tanggal terbit</span><input type="date" value={invoice.issueDate} onChange={(event) => update({ issueDate: event.target.value })} /></label>
        <label><span>Dari</span><input value={invoice.seller.name} onChange={(event) => update({ seller: { ...invoice.seller, name: event.target.value } })} /></label>
        <label><span>Tagih ke</span><input value={invoice.buyer.name} onChange={(event) => update({ buyer: { ...invoice.buyer, name: event.target.value } })} /></label>
        <label><span>Metode pembayaran</span><input value={invoice.paymentMethod ?? ''} onChange={(event) => update({ paymentMethod: event.target.value })} /></label>
        <label><span>Pajak default</span><select value={invoice.defaultTaxRate} onChange={(event) => update({ defaultTaxRate: numberValue(event.target.value) })}>{taxRules.map((tax) => <option key={tax.id} value={tax.rate}>{tax.name}</option>)}</select></label>
      </div>
    </section>

    <section className="builder-form-section">
      <div className="builder-section-heading builder-section-heading--row"><div><h2>Item invoice</h2><p>Tambah atau ubah rincian tagihan.</p></div><button type="button" className="builder-text-action" onClick={() => update({ items: [...invoice.items, makeItem()] })}>+ Tambah item</button></div>
      <div className="builder-items" role="list" aria-label="Item invoice">
        {invoice.items.map((item, index) => <div className="builder-item" role="listitem" key={item.id}>
          <span className="builder-item__number">{String(index + 1).padStart(2, '0')}</span>
          <input aria-label="Deskripsi item" value={item.description} onChange={(event) => updateItem(item.id, { description: event.target.value })} />
          <input aria-label="Harga satuan" type="number" min="0" value={item.unitCost} onChange={(event) => updateItem(item.id, { unitCost: numberValue(event.target.value) })} />
          <input aria-label="Jumlah" type="number" min="0" value={item.quantity} onChange={(event) => updateItem(item.id, { quantity: numberValue(event.target.value) })} />
          <button type="button" className="builder-icon-action builder-icon-action--danger" onClick={() => update({ items: invoice.items.filter((candidate) => candidate.id !== item.id) })} aria-label={`Hapus ${item.description || 'item'}`}>×</button>
        </div>)}
      </div>
    </section>

    <details className="builder-disclosure">
      <summary>Catatan & tanda tangan <span>Opsional</span></summary>
      <div className="builder-disclosure__body">
        <label className="note-field"><span>Catatan</span><textarea rows={4} value={invoice.notes} onChange={(event) => update({ notes: event.target.value })} /></label>
        <div className="form-grid form-grid--two">
          <label><span>Nama penanda tangan</span><input value={invoice.signature?.name ?? ''} onChange={(event) => update({ signature: { ...invoice.signature, name: event.target.value } })} /></label>
          <label><span>Jabatan</span><input value={invoice.signature?.role ?? ''} onChange={(event) => update({ signature: { ...invoice.signature, role: event.target.value } })} /></label>
        </div>
        <SignaturePad asset={invoice.signature?.asset} uploadAsset={uploadAsset} onChange={(asset) => update({ signature: { ...invoice.signature, asset } })} />
      </div>
    </details>
  </div>
}

function LayoutPanel({ composition, fontFamily, onChange, onFontChange }: { composition: TemplateComposition; fontFamily: GoogleFontFamily; onChange: (updater: (composition: TemplateComposition) => TemplateComposition) => void; onFontChange: (fontFamily: GoogleFontFamily) => void }) {
  const [roleToAdd, setRoleToAdd] = useState<SectionRole>('footer')
  const updatePageSize = (pageSize: PageSize) => onChange((current) => ({ ...current, pageSize }))

  return <div className="builder-panel__body builder-layout-panel">
    <section className="builder-form-section">
      <div className="builder-section-heading"><h2>Ukuran halaman</h2><p>A5 dipakai sebagai ukuran awal.</p></div>
      <div className="builder-choice-grid builder-choice-grid--three" role="group" aria-label="Ukuran halaman">
        {pageSizes.map((size) => <button type="button" key={size.id} className="builder-choice-card" data-active={composition.pageSize === size.id || undefined} aria-pressed={composition.pageSize === size.id} onClick={() => updatePageSize(size.id)}><i className={`builder-paper builder-paper--${size.id.toLowerCase()}`} /><strong>{size.label}</strong><span>{size.caption}</span></button>)}
      </div>
    </section>

    <section className="builder-form-section">
      <div className="builder-section-heading"><h2>Tipografi</h2><p>Font Google dipakai untuk pratinjau, cetak, dan PDF.</p></div>
      <div className="builder-font-grid" role="group" aria-label="Pilih font dokumen">
        {googleFonts.map((font) => <button type="button" key={font.family} className="builder-font-card" data-active={fontFamily === font.family || undefined} aria-pressed={fontFamily === font.family} onClick={() => onFontChange(font.family)} style={{ fontFamily: googleFontStack(font.family) }}><strong>Aa</strong><span>{font.label}</span><small>{font.description}</small></button>)}
      </div>
    </section>

    <section className="builder-form-section">
      <div className="builder-section-heading builder-section-heading--row"><div><h2>Susunan dokumen</h2><p>Pilih gaya untuk tiap area, tanpa mengubah data.</p></div><span className="builder-count">{composition.sections.length} bagian</span></div>
      <div className="builder-section-list">
        {composition.sections.map((section, index) => <SectionSettings key={section.id} section={section} first={index === 0} last={index === composition.sections.length - 1} onChange={onChange} />)}
      </div>
      <div className="builder-add-section"><select aria-label="Bagian baru" value={roleToAdd} onChange={(event) => setRoleToAdd(event.target.value as SectionRole)}>{roles.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}</select><button type="button" onClick={() => onChange((current) => addSection(current, roleToAdd))}>Tambah bagian</button></div>
    </section>
  </div>
}

function SectionSettings({ section, first, last, onChange }: { section: Section; first: boolean; last: boolean; onChange: (updater: (composition: TemplateComposition) => TemplateComposition) => void }) {
  const layouts = layoutsForSection(section.role)

  return <article className="builder-section-card">
    <header><div><span>Bagian</span><strong>{roleLabel(section.role)}</strong></div><div className="builder-section-card__actions"><button type="button" disabled={first} onClick={() => onChange((current) => moveSection(current, section.id, -1))} aria-label={`Pindahkan ${roleLabel(section.role)} ke atas`}>↑</button><button type="button" disabled={last} onClick={() => onChange((current) => moveSection(current, section.id, 1))} aria-label={`Pindahkan ${roleLabel(section.role)} ke bawah`}>↓</button><button type="button" className="builder-icon-action--danger" onClick={() => onChange((current) => deleteSection(current, section.id))} aria-label={`Hapus ${roleLabel(section.role)}`}>×</button></div></header>
    <div className="builder-section-card__body">
      <label><span>Jenis bagian</span><select value={section.role} onChange={(event) => onChange((current) => setSectionRole(current, section.id, event.target.value as SectionRole))}>{roles.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}</select></label>
      <div><span className="builder-field-label">Layout</span><div className="builder-layout-options">{layouts.map((layout) => <button type="button" key={layout} data-active={section.layout === layout || undefined} aria-pressed={section.layout === layout} onClick={() => onChange((current) => updateSectionSettings(current, section.id, { layout: layout as Section['layout'] }))}><i className={`builder-layout-icon builder-layout-icon--${layout}`} /><span>{layout.replace('-', ' ')}</span></button>)}</div></div>
      <div className="builder-section-settings"><label><span>Kolom</span><select value={section.columns.length} onChange={(event) => onChange((current) => setSectionColumnCount(current, section.id, Number(event.target.value)))}><option value="1">1 kolom</option><option value="2">2 kolom</option><option value="3">3 kolom</option></select></label><label><span>Page break</span><select value={section.pageBreak} onChange={(event) => onChange((current) => updateSectionSettings(current, section.id, { pageBreak: event.target.value as Section['pageBreak'] }))}><option value="avoid">Jaga bersama</option><option value="auto">Otomatis</option></select></label></div>
    </div>
  </article>
}

function BlocksPanel({ composition, selectedBlockId, onSelectBlock, onChange, uploadAsset }: { composition: TemplateComposition; selectedBlockId?: string; onSelectBlock: (blockId?: string) => void; onChange: (updater: (composition: TemplateComposition) => TemplateComposition) => void; uploadAsset: (kind: 'logo' | 'image', file: File) => Promise<import('../../lib/blocks/types').AssetRef> }) {
  const [targetSectionId, setTargetSectionId] = useState(composition.sections[0]?.id ?? '')
  const targetSection = composition.sections.find((section) => section.id === targetSectionId) ?? composition.sections[0]
  const [targetColumnId, setTargetColumnId] = useState(targetSection?.columns[0]?.id ?? '')
  const selected = selectedBlockId ? findBlock(composition, selectedBlockId) : undefined
  const Inspector = selected ? getBlockDefinition(selected.block.type).Inspector : null
  const grouped = allBlockDefinitions().reduce<Record<BlockPaletteGroup, BlockType[]>>((groups, definition) => { groups[definition.group].push(definition.type); return groups }, { identitas: [], konten: [], 'pihak-pembayaran': [], 'tanda-tangan-catatan': [], layout: [] })
  const activeColumn = targetSection?.columns.find((column) => column.id === targetColumnId) ?? targetSection?.columns[0]

  const chooseSection = (sectionId: string) => {
    const next = composition.sections.find((section) => section.id === sectionId)
    setTargetSectionId(sectionId)
    setTargetColumnId(next?.columns[0]?.id ?? '')
  }

  const addBlock = (type: BlockType) => {
    if (!targetSection || !activeColumn) return
    onChange((current) => insertBlock(current, targetSection.id, activeColumn.id, type))
  }

  return <div className="builder-panel__body builder-blocks-panel">
    <section className="builder-form-section">
      <div className="builder-section-heading"><h2>Tambahkan komponen</h2><p>Pilih komponen lalu susun tampilannya di panel ini.</p></div>
      <label className="builder-target-field"><span>Tambahkan ke</span><select value={targetSection?.id ?? ''} onChange={(event) => chooseSection(event.target.value)}>{composition.sections.map((section) => <option key={section.id} value={section.id}>{roleLabel(section.role)}</option>)}</select></label>
      {targetSection && targetSection.columns.length > 1 && <div className="builder-column-picker" role="group" aria-label="Kolom tujuan">{targetSection.columns.map((column, index) => <button type="button" key={column.id} data-active={activeColumn?.id === column.id || undefined} aria-pressed={activeColumn?.id === column.id} onClick={() => setTargetColumnId(column.id)}>Kolom {index + 1}</button>)}</div>}
      {(Object.keys(grouped) as BlockPaletteGroup[]).map((group) => <div className="builder-block-group" key={group}><h3>{groupLabels[group]}</h3><div className="builder-component-grid">{grouped[group].map((type) => { const definition = getBlockDefinition(type); return <button type="button" key={type} className="builder-component-card" onClick={() => addBlock(type)}><i>{definition.icon}</i><strong>{definition.label}</strong><span>Tambah</span></button> })}</div></div>)}
    </section>

    <section className="builder-form-section">
      <div className="builder-section-heading builder-section-heading--row"><div><h2>Komponen dipakai</h2><p>Pilih untuk mengatur, urutkan, atau sembunyikan.</p></div><span className="builder-count">{composition.sections.flatMap((section) => section.columns).flatMap((column) => column.blocks).length}</span></div>
      <div className="builder-block-outline">{composition.sections.map((section) => <div key={section.id} className="builder-block-outline__section"><span>{roleLabel(section.role)}</span>{section.columns.map((column, columnIndex) => <div key={column.id}>{section.columns.length > 1 && <small>Kolom {columnIndex + 1}</small>}{column.blocks.map((block, blockIndex) => { const definition = getBlockDefinition(block.type); return <article key={block.id} data-selected={selectedBlockId === block.id || undefined}><button type="button" onClick={() => onSelectBlock(block.id)}><i>{definition.icon}</i><strong>{definition.label}</strong><small>{block.visible ? 'Terlihat' : 'Disembunyikan'}</small></button><div><button type="button" disabled={blockIndex === 0} onClick={() => onChange((current) => moveBlock(current, block.id, { sectionId: section.id, columnId: column.id, index: blockIndex - 1 }))} aria-label="Pindahkan ke atas">↑</button><button type="button" disabled={blockIndex === column.blocks.length - 1} onClick={() => onChange((current) => moveBlock(current, block.id, { sectionId: section.id, columnId: column.id, index: blockIndex + 1 }))} aria-label="Pindahkan ke bawah">↓</button><button type="button" onClick={() => onChange((current) => toggleBlock(current, block.id))} aria-label={block.visible ? 'Sembunyikan komponen' : 'Tampilkan komponen'}>{block.visible ? '◉' : '○'}</button><button type="button" className="builder-icon-action--danger" onClick={() => { onChange((current) => deleteBlock(current, block.id)); if (selectedBlockId === block.id) onSelectBlock(undefined) }} aria-label="Hapus komponen">×</button></div></article> })}</div>)}</div>)}</div>
    </section>

    {selected && Inspector && <section className="builder-inspector"><header><div><span>Atur komponen</span><strong>{getBlockDefinition(selected.block.type).label}</strong></div><button type="button" onClick={() => onSelectBlock(undefined)}>Tutup</button></header><Inspector block={selected.block} uploadAsset={uploadAsset} onChange={(config) => onChange((current) => updateBlockConfig(current, selected.block.id, getBlockDefinition(selected.block.type).configSchema.parse(config)))} /></section>}
  </div>
}

export function InvoiceComposer({ invoiceId, onGeneratePdf, isGeneratingPdf }: { invoiceId: string; onGeneratePdf: () => void; isGeneratingPdf: boolean }) {
  const { getInvoice, updateInvoice, uploadAsset } = useWorkspace()
  const [mode, setMode] = useState<EditorMode>('data')
  const [selectedBlockId, setSelectedBlockId] = useState<string | undefined>()
  const invoice = getInvoice(invoiceId)
  const resolved = useMemo(() => (invoice ? resolveInvoiceComposition(invoice) : undefined), [invoice])
  const fontFamily = resolveGoogleFont(invoice?.design.fontFamily ?? 'Plus Jakarta Sans')
  useEffect(() => { void loadGoogleFont(fontFamily) }, [fontFamily])
  const update = (patch: Partial<Invoice>) => updateInvoice(invoiceId, (current) => ({ ...current, ...patch }))
  const updateComposition = (updater: (composition: TemplateComposition) => TemplateComposition) => updateInvoice(invoiceId, (current) => {
    const composition = updater(resolveInvoiceComposition(current))
    return { ...current, composition, design: { ...current.design, pageSize: composition.pageSize } }
  })
  const activeMode = modes.find((item) => item.id === mode)!
  if (!invoice || !resolved) return null

  return (
    <div className="workspace-builder__workarea">
      <aside className="workspace-sidebar no-print">
        <div className="workspace-sidebar__modes" role="tablist" aria-label="Mode editor">
          {modes.map((item, index) => (
            <button
              type="button"
              key={item.id}
              role="tab"
              aria-selected={mode === item.id}
              data-active={mode === item.id || undefined}
              onClick={() => setMode(item.id)}
            >
              <i aria-hidden="true"></i><span>{item.label}</span>
            </button>
          ))}
        </div>
        <header className="workspace-sidebar__header"><div><span>{activeMode.label}</span><h2>{activeMode.description}</h2></div></header>
        {mode === 'data' && <DataPanel invoice={invoice} update={update} uploadAsset={(file) => uploadAsset('signature', file)} />}
        {mode === 'layout' && <LayoutPanel composition={resolved} fontFamily={fontFamily} onChange={updateComposition} onFontChange={(fontFamily) => update({ design: { ...invoice.design, fontFamily } })} />}
        {mode === 'blocks' && <BlocksPanel composition={resolved} selectedBlockId={selectedBlockId} onSelectBlock={setSelectedBlockId} onChange={updateComposition} uploadAsset={(kind, file) => uploadAsset(kind, file)} />}
      </aside>
      <section className="preview-panel workspace-preview" aria-label="Pratinjau dokumen"><div className="preview-canvas"><InvoiceDocument invoice={{ ...invoice, composition: resolved }} /></div></section>
      <div className="editor-actions-float no-print" role="group" aria-label="Tindakan dokumen"><button className="button button--ghost" onClick={() => window.print()}>Cetak</button><button className="button button--primary" onClick={onGeneratePdf} disabled={isGeneratingPdf}>{isGeneratingPdf ? 'Menyusun PDF…' : 'Unduh PDF'}</button></div>
    </div>
  )
}
