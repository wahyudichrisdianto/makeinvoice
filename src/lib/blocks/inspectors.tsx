import { useId, useRef, type ReactNode } from 'react'
import type { AssetRef, BlockConfig, BlockInstance } from './types'
import { StylePanel } from '../../components/app/StylePanel'

export type BlockInspectorProps = {
  block: BlockInstance
  onChange: (config: BlockConfig) => void
  uploadAsset?: (kind: 'logo' | 'image', file: File) => Promise<AssetRef>
}

type InspectorProps = BlockInspectorProps
type Alignment = 'left' | 'center' | 'right'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="composer-field"><span>{label}</span>{children}</label>
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="composer-toggle"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span>{label}</span></label>
}

function AlignmentField({ value, onChange }: { value: Alignment; onChange: (value: Alignment) => void }) {
  return <Field label="Perataan"><select value={value} onChange={(event) => onChange(event.target.value as Alignment)}><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option></select></Field>
}

function NumberField({ label, value, onChange, min, max }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return <Field label={label}><input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value) || min)} /></Field>
}

function createAssetId() {
  return globalThis.crypto?.randomUUID?.() ?? `asset-${Date.now()}`
}

function AssetField({ label, kind, asset, onChange, uploadAsset }: { label: string; kind: 'logo' | 'image'; asset?: { id: string; url?: string; alt?: string }; onChange: (asset?: { id: string; url?: string; alt?: string }) => void; uploadAsset?: (kind: 'logo' | 'image', file: File) => Promise<AssetRef> }) {
  const inputId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const readFile = async (file: File) => {
    if (uploadAsset) {
      onChange(await uploadAsset(kind, file))
      return
    }
    const reader = new FileReader()
    reader.onload = () => onChange({ id: createAssetId(), url: String(reader.result), alt: file.name })
    reader.readAsDataURL(file)
  }

  return <div className="composer-asset"><span>{label}</span><div className="composer-asset__row"><button type="button" onClick={() => fileInput.current?.click()}>{asset?.url ? 'Ganti gambar' : 'Pilih gambar'}</button>{asset && <button type="button" className="composer-button--quiet" onClick={() => onChange(undefined)}>Hapus</button>}</div><input ref={fileInput} id={inputId} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) readFile(file); event.currentTarget.value = '' }} />{asset?.url && <img className="composer-asset__preview" src={asset.url} alt={asset.alt ?? ''} />}</div>
}

function guard<T extends BlockConfig['type']>(block: BlockInstance, type: T): Extract<BlockConfig, { type: T }> | null {
  return block.config.type === type ? block.config as Extract<BlockConfig, { type: T }> : null
}

export function BrandLogoInspector({ block, onChange, uploadAsset }: InspectorProps) {
  const config = guard(block, 'brand_logo'); if (!config) return null
  return <div className="composer-fields"><AssetField label="Logo" kind="logo" asset={config.asset} uploadAsset={uploadAsset} onChange={(asset) => onChange({ ...config, asset })} /><Field label="Teks cadangan"><input value={config.textFallback ?? ''} maxLength={64} onChange={(event) => onChange({ ...config, textFallback: event.target.value || undefined })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /><NumberField label="Lebar maksimum" value={config.maxWidth} min={24} max={320} onChange={(maxWidth) => onChange({ ...config, maxWidth })} /></div>
}

export function InvoiceTitleInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'invoice_title'); if (!config) return null
  return <div className="composer-fields"><Field label="Judul"><input value={config.label} maxLength={64} onChange={(event) => onChange({ ...config, label: event.target.value || 'Invoice' })} /></Field><Field label="Ukuran"><select value={config.size} onChange={(event) => onChange({ ...config, size: event.target.value as typeof config.size })}><option value="small">Kecil</option><option value="medium">Sedang</option><option value="large">Besar</option></select></Field><Field label="Nada"><select value={config.tone} onChange={(event) => onChange({ ...config, tone: event.target.value as typeof config.tone })}><option value="default">Utama</option><option value="muted">Redup</option><option value="accent">Aksen</option></select></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function InvoiceMetadataInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'invoice_metadata'); if (!config) return null
  return <div className="composer-fields"><Toggle label="Nomor invoice" checked={config.showNumber} onChange={(showNumber) => onChange({ ...config, showNumber })} /><Toggle label="Tanggal terbit" checked={config.showIssueDate} onChange={(showIssueDate) => onChange({ ...config, showIssueDate })} /><Toggle label="Jatuh tempo" checked={config.showDueDate} onChange={(showDueDate) => onChange({ ...config, showDueDate })} /><Field label="Label nomor invoice"><input value={config.invNoLabel} onChange={(event) => onChange({ ...config, invNoLabel: event.target.value || 'Inv No.' })} /></Field><Field label="Label tanggal"><input value={config.issueDateLabel} onChange={(event) => onChange({ ...config, issueDateLabel: event.target.value || 'Tanggal' })} /></Field><Field label="Label jatuh tempo"><input value={config.dueDateLabel} onChange={(event) => onChange({ ...config, dueDateLabel: event.target.value || 'Jatuh tempo' })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function PartiesInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'parties'); if (!config) return null
  return <div className="composer-fields"><Toggle label="Tampilkan From" checked={config.showSeller} onChange={(showSeller) => onChange({ ...config, showSeller })} /><Toggle label="Tampilkan Bill to" checked={config.showBuyer} onChange={(showBuyer) => onChange({ ...config, showBuyer })} /><Field label="Label From"><input value={config.sellerLabel} onChange={(event) => onChange({ ...config, sellerLabel: event.target.value || 'From' })} /></Field><Field label="Label Bill to"><input value={config.buyerLabel} onChange={(event) => onChange({ ...config, buyerLabel: event.target.value || 'Bill to' })} /></Field><Field label="Fokus"><select value={config.emphasis} onChange={(event) => onChange({ ...config, emphasis: event.target.value as typeof config.emphasis })}><option value="balanced">Seimbang</option><option value="buyer">Bill to</option></select></Field></div>
}

export function PaymentMethodInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'payment_method'); if (!config) return null
  return <div className="composer-fields"><Field label="Label"><input value={config.label} onChange={(event) => onChange({ ...config, label: event.target.value || 'Metode pembayaran' })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function ItemTableInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'item_table'); if (!config) return null
  return <div className="composer-fields"><Toggle label="Harga satuan" checked={config.showUnitCost} onChange={(showUnitCost) => onChange({ ...config, showUnitCost })} /><Toggle label="Kuantitas" checked={config.showQuantity} onChange={(showQuantity) => onChange({ ...config, showQuantity })} /><Toggle label="Pajak" checked={config.showTax} onChange={(showTax) => onChange({ ...config, showTax })} /><Toggle label="Jumlah" checked={config.showAmount} onChange={(showAmount) => onChange({ ...config, showAmount })} /><Field label="Label deskripsi"><input value={config.descriptionLabel} onChange={(event) => onChange({ ...config, descriptionLabel: event.target.value || 'Deskripsi' })} /></Field><Field label="Label unit cost"><input value={config.unitCostLabel} onChange={(event) => onChange({ ...config, unitCostLabel: event.target.value || 'Unit cost' })} /></Field><Field label="Label qty/rate"><input value={config.quantityLabel} onChange={(event) => onChange({ ...config, quantityLabel: event.target.value || 'Qty / rate' })} /></Field><Field label="Label pajak"><input value={config.taxLabel} onChange={(event) => onChange({ ...config, taxLabel: event.target.value || 'Pajak' })} /></Field><Field label="Label jumlah"><input value={config.amountLabel} onChange={(event) => onChange({ ...config, amountLabel: event.target.value || 'Jumlah' })} /></Field><Field label="Gaya header"><select value={config.headerStyle} onChange={(event) => onChange({ ...config, headerStyle: event.target.value as typeof config.headerStyle })}><option value="rule">Garis</option><option value="filled">Blok</option><option value="minimal">Minimal</option></select></Field></div>
}

export function TotalsSummaryInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'totals_summary'); if (!config) return null
  return <div className="composer-fields"><Toggle label="Subtotal" checked={config.showSubtotal} onChange={(showSubtotal) => onChange({ ...config, showSubtotal })} /><Toggle label="Pajak" checked={config.showTax} onChange={(showTax) => onChange({ ...config, showTax })} /><Field label="Label subtotal"><input value={config.subtotalLabel} onChange={(event) => onChange({ ...config, subtotalLabel: event.target.value || 'Subtotal' })} /></Field><Field label="Label total"><input value={config.totalLabel} onChange={(event) => onChange({ ...config, totalLabel: event.target.value || 'Total' })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function NotesTermsInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'notes_terms'); if (!config) return null
  return <div className="composer-fields"><Field label="Label"><input value={config.label} onChange={(event) => onChange({ ...config, label: event.target.value || 'Catatan' })} /></Field><Field label="Gaya"><select value={config.style} onChange={(event) => onChange({ ...config, style: event.target.value as typeof config.style })}><option value="rule">Dengan garis</option><option value="plain">Tanpa garis</option></select></Field></div>
}

export function BankDetailInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'bank_detail'); if (!config) return null
  return <div className="composer-fields"><Field label="Label"><input value={config.label} onChange={(event) => onChange({ ...config, label: event.target.value || 'Informasi pembayaran' })} /></Field><Field label="Label bank"><input value={config.bankLabel} onChange={(event) => onChange({ ...config, bankLabel: event.target.value || 'Bank' })} /></Field><Field label="Label no rekening"><input value={config.accountNumberLabel} onChange={(event) => onChange({ ...config, accountNumberLabel: event.target.value || 'No rekening' })} /></Field><Field label="Label pemilik"><input value={config.accountHolderLabel} onChange={(event) => onChange({ ...config, accountHolderLabel: event.target.value || 'Pemilik' })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function ContactInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'contact'); if (!config) return null
  return <div className="composer-fields"><Field label="Label"><input value={config.label} onChange={(event) => onChange({ ...config, label: event.target.value || 'Kontak' })} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /></div>
}

export function SignatureInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'signature'); if (!config) return null
  return <div className="composer-fields"><Field label="Label opsional"><input value={config.label ?? ''} onChange={(event) => onChange({ ...config, label: event.target.value || undefined })} /></Field><Toggle label="Tampilkan nama" checked={config.showName} onChange={(showName) => onChange({ ...config, showName })} /><Toggle label="Tampilkan jabatan" checked={config.showRole} onChange={(showRole) => onChange({ ...config, showRole })} /><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /><NumberField label="Lebar maksimum" value={config.maxWidth} min={80} max={320} onChange={(maxWidth) => onChange({ ...config, maxWidth })} /></div>
}

export function DividerInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'divider'); if (!config) return null
  return <div className="composer-fields"><Field label="Gaya"><select value={config.style} onChange={(event) => onChange({ ...config, style: event.target.value as typeof config.style })}><option value="solid">Solid</option><option value="dashed">Putus</option><option value="accent">Aksen</option></select></Field><Field label="Ketebalan"><select value={config.weight} onChange={(event) => onChange({ ...config, weight: event.target.value as typeof config.weight })}><option value="thin">Tipis</option><option value="medium">Sedang</option></select></Field></div>
}

export function SpacerInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'spacer'); if (!config) return null
  return <div className="composer-fields"><Field label="Jarak"><select value={config.size} onChange={(event) => onChange({ ...config, size: event.target.value as typeof config.size })}><option value="xs">Sangat kecil</option><option value="sm">Kecil</option><option value="md">Sedang</option><option value="lg">Besar</option><option value="xl">Sangat besar</option></select></Field></div>
}

export function FreeTextInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'free_text'); if (!config) return null
  const listType = config.content.nodes.find((node) => node.kind === 'list')
  const value = config.content.nodes.flatMap((node) => {
    if (node.kind === 'paragraph' || node.kind === 'heading') {
      return [node.runs.map((run) => run.text).join('')]
    }
    return node.items.map((item) => item.map((run) => run.text).join(''))
  }).join('\n')
  const rewrite = (text: string, style?: { bold?: boolean; italic?: boolean }, list: 'none' | 'unordered' | 'ordered' = 'none') => onChange({ ...config, content: { nodes: text ? list === 'none' ? text.split('\n').map((line) => ({ kind: 'paragraph' as const, runs: [{ text: line, ...style }] })) : [{ kind: 'list', ordered: list === 'ordered', items: text.split('\n').map((line) => [{ text: line, ...style }]) }] : [] } })
  const hasBold = config.content.nodes.some((node) => (node.kind === 'paragraph' || node.kind === 'heading') && node.runs.some((run) => run.bold))
  const hasItalic = config.content.nodes.some((node) => (node.kind === 'paragraph' || node.kind === 'heading') && node.runs.some((run) => run.italic))
  return <div className="composer-fields"><Field label="Teks"><div className="free-text-toolbar" role="toolbar" aria-label="Format teks"><button type="button" aria-pressed={hasBold} onClick={() => rewrite(value, { bold: !hasBold, italic: hasItalic }, listType ? listType.ordered ? 'ordered' : 'unordered' : 'none')}><b>B</b></button><button type="button" aria-pressed={hasItalic} onClick={() => rewrite(value, { bold: hasBold, italic: !hasItalic }, listType ? listType.ordered ? 'ordered' : 'unordered' : 'none')}><i>I</i></button><button type="button" aria-pressed={Boolean(listType && !listType.ordered)} onClick={() => rewrite(value, { bold: hasBold, italic: hasItalic }, 'unordered')}>• List</button><button type="button" aria-pressed={Boolean(listType?.ordered)} onClick={() => rewrite(value, { bold: hasBold, italic: hasItalic }, 'ordered')}>1. List</button></div><textarea rows={5} value={value} onChange={(event) => rewrite(event.target.value, { bold: hasBold, italic: hasItalic }, listType ? listType.ordered ? 'ordered' : 'unordered' : 'none')} /></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /><p className="composer-helper">Teks disimpan sebagai struktur aman, bukan HTML bebas.</p></div>
}

export function ImageInspector({ block, onChange, uploadAsset }: InspectorProps) {
  const config = guard(block, 'image'); if (!config) return null
  return <div className="composer-fields"><AssetField label="Gambar" kind="image" asset={config.asset} uploadAsset={uploadAsset} onChange={(asset) => onChange({ ...config, asset })} /><Field label="Penskalaan"><select value={config.fit} onChange={(event) => onChange({ ...config, fit: event.target.value as typeof config.fit })}><option value="contain">Contain</option><option value="cover">Cover</option></select></Field><AlignmentField value={config.alignment} onChange={(alignment) => onChange({ ...config, alignment })} /><NumberField label="Lebar maksimum" value={config.maxWidth} min={32} max={640} onChange={(maxWidth) => onChange({ ...config, maxWidth })} /></div>
}

/**
 * ContentTableInspector — generic table WITHOUT financial hooks.
 * This block MUST NEVER be connected to calculateInvoice.
 */
export function ContentTableInspector({ block, onChange }: InspectorProps) {
  const config = guard(block, 'content_table'); if (!config) return null
  const rowsText = config.rows.map((row) => row.join('\t')).join('\n')
  return <div className="composer-fields">
    <Field label="Baris tabel (tab sebagai pemisah kolom)"><textarea rows={5} value={rowsText} onChange={(event) => {
      const rows = event.target.value.split('\n').map((line) => line.split('\t').map((cell) => cell.trim())).filter((row) => row.length > 0 && row.some((cell) => cell))
      onChange({ ...config, rows })
    }} /></Field>
    <p className="composer-helper">Tabel tanpa kalkulasi finansial. Gunakan /tabel item untuk tabel dengan qty/harga/pajak.</p>
    <details className="composer-details">
      <summary>Style tabel</summary>
      <StylePanel style={config.style} onChange={(style) => onChange({ ...config, style })} />
    </details>
  </div>
}
