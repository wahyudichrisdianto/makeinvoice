import type { AssetRef } from '../blocks/types'
import { requireSupabase } from './client'

export type AssetKind = 'logo' | 'signature' | 'image'

export type StoredAsset = {
  id: string
  orgId: string
  kind: AssetKind
  mimeType: string
  sizeBytes: number
  storagePath?: string
  dataUrl?: string
  alt?: string
}

const mimeByKind: Record<AssetKind, readonly string[]> = {
  logo: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
  signature: ['image/png', 'image/jpeg', 'image/webp'],
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
}

const maxBytesByKind: Record<AssetKind, number> = {
  logo: 3 * 1024 * 1024,
  signature: 2 * 1024 * 1024,
  image: 5 * 1024 * 1024,
}

function assetId() {
  return globalThis.crypto?.randomUUID?.() ?? `asset-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function extensionFor(file: File) {
  const byType: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' }
  return byType[file.type] ?? file.name.split('.').pop()?.toLowerCase() ?? 'bin'
}

export function validateAssetFile(file: File, kind: AssetKind) {
  if (!mimeByKind[kind].includes(file.type)) throw new Error(`Format ${file.type || 'file'} tidak didukung untuk ${kind}.`)
  if (file.size === 0) throw new Error('File aset kosong.')
  if (file.size > maxBytesByKind[kind]) throw new Error(`Ukuran ${kind} melebihi batas ${Math.round(maxBytesByKind[kind] / 1024 / 1024)} MB.`)
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('File aset tidak dapat dibaca.'))
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(file)
  })
}

export async function uploadSupabaseAsset(input: { orgId: string; kind: AssetKind; file: File }): Promise<AssetRef> {
  validateAssetFile(input.file, input.kind)
  const supabase = requireSupabase()
  const id = assetId()
  const storagePath = `${input.orgId}/${input.kind}/${id}.${extensionFor(input.file)}`
  const { error: uploadError } = await supabase.storage.from('invoice-assets').upload(storagePath, input.file, { contentType: input.file.type, upsert: false })
  if (uploadError) throw uploadError

  const { error: rowError } = await supabase.from('assets').insert({
    id,
    org_id: input.orgId,
    kind: input.kind,
    storage_path: storagePath,
    mime_type: input.file.type,
    size_bytes: input.file.size,
  })
  if (rowError) {
    await supabase.storage.from('invoice-assets').remove([storagePath])
    throw rowError
  }

  const { data: signed, error: signedError } = await supabase.storage.from('invoice-assets').createSignedUrl(storagePath, 60 * 60)
  if (signedError) throw signedError
  return { id, url: signed.signedUrl, alt: input.file.name }
}
