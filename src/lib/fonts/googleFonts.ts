import { z } from 'zod'

export const googleFonts = [
  { family: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', category: 'Sans', description: 'Bersih dan modern' },
  { family: 'DM Sans', label: 'DM Sans', category: 'Sans', description: 'Rapi dan ramah' },
  { family: 'Manrope', label: 'Manrope', category: 'Sans', description: 'Tegas dan netral' },
  { family: 'Space Grotesk', label: 'Space Grotesk', category: 'Sans', description: 'Teknis dan modern' },
  { family: 'Lora', label: 'Lora', category: 'Serif', description: 'Editorial dan hangat' },
  { family: 'Playfair Display', label: 'Playfair Display', category: 'Serif', description: 'Elegan dan formal' },
  { family: 'IBM Plex Mono', label: 'IBM Plex Mono', category: 'Mono', description: 'Presisi dan teknis' },
] as const

export type GoogleFontFamily = typeof googleFonts[number]['family']
export const defaultGoogleFont: GoogleFontFamily = 'Plus Jakarta Sans'
export const googleFontFamilySchema = z.enum(googleFonts.map((font) => font.family) as [GoogleFontFamily, ...GoogleFontFamily[]])

export function googleFontStylesheetUrl(family: GoogleFontFamily) {
  const url = new URL('https://fonts.googleapis.com/css2')
  url.searchParams.set('family', `${family}:wght@400;500;600;700`)
  url.searchParams.set('display', 'swap')
  return url.toString()
}

export function googleFontStack(family: GoogleFontFamily | undefined) {
  const selected = googleFonts.find((font) => font.family === family)?.family ?? defaultGoogleFont
  const fallback = selected === 'Lora' || selected === 'Playfair Display' ? 'Georgia, serif' : selected === 'IBM Plex Mono' ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'system-ui, sans-serif'
  return `"${selected}", ${fallback}`
}

export function isGoogleFontFamily(value: unknown): value is GoogleFontFamily {
  return typeof value === 'string' && googleFonts.some((font) => font.family === value)
}

export function resolveGoogleFont(family: unknown): GoogleFontFamily {
  return isGoogleFontFamily(family) ? family : defaultGoogleFont
}

export function loadGoogleFont(family: GoogleFontFamily | undefined) {
  if (typeof document === 'undefined') return Promise.resolve()
  const selected = resolveGoogleFont(family)
  const id = `google-font-${selected.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`
  const existing = document.getElementById(id) as HTMLLinkElement | null
  if (existing?.dataset.ready === 'true') return Promise.resolve()

  return new Promise<void>((resolve) => {
    const link = existing ?? document.createElement('link')
    const done = () => { link.dataset.ready = 'true'; resolve() }
    link.addEventListener('load', done, { once: true })
    link.addEventListener('error', done, { once: true })
    if (!existing) {
      link.id = id
      link.rel = 'stylesheet'
      link.href = googleFontStylesheetUrl(selected)
      document.head.append(link)
    }
  })
}
