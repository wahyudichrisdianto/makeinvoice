import { Font } from '@react-pdf/renderer'
import { googleFontStylesheetUrl, resolveGoogleFont, type GoogleFontFamily } from './googleFonts'

const registrations = new Map<GoogleFontFamily, Promise<boolean>>()
const registered = new Set<GoogleFontFamily>()

async function fontFileUrl(family: GoogleFontFamily, weight: number) {
  const url = new URL(googleFontStylesheetUrl(family))
  url.searchParams.set('family', `${family}:wght@${weight}`)
  const css = await fetch(url.toString()).then((response) => response.ok ? response.text() : Promise.reject(new Error(`Font CSS request failed: ${response.status}`)))
  const matches = [...css.matchAll(/src:\s*url\(([^)]+)\)/g)]
  const source = matches.at(-1)?.[1]
  if (!source) throw new Error(`No downloadable Google Font source for ${family}`)
  return source.replaceAll('"', '').replaceAll("'", '')
}

export async function ensurePdfGoogleFont(family: GoogleFontFamily | undefined) {
  const selected = resolveGoogleFont(family)
  const pending = registrations.get(selected)
  if (pending) return pending

  const registration = Promise.all([fontFileUrl(selected, 400), fontFileUrl(selected, 700)])
    .then(([regular, bold]) => {
      Font.register({ family: selected, fonts: [{ src: regular, fontWeight: 400 }, { src: bold, fontWeight: 700 }] })
      registered.add(selected)
      return true
    })
    .catch(() => false)
  registrations.set(selected, registration)
  return registration
}

export function pdfFontFamily(family: GoogleFontFamily | undefined) {
  const selected = resolveGoogleFont(family)
  return registered.has(selected) ? selected : 'Helvetica'
}
