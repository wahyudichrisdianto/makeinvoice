import { Link, Outlet, useParams, useRouterState } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { resolveInvoiceComposition } from '../../lib/blocks/renderComposition'
import type { PageSize } from '../../lib/blocks/types'
import { useWorkspace } from './WorkspaceContext'
import './app.css'

const navigation = [
  { to: '/app', label: 'Ringkasan', exact: true },
  { to: '/app/invoices/new', label: 'Buat invoice' },
  { to: '/app/templates', label: 'Template' },
] as const

const pageSizes: { id: PageSize; label: string }[] = [
  { id: 'A5', label: 'A5' },
  { id: 'A4', label: 'A4' },
  { id: 'LETTER', label: 'Letter' },
]

function firstName(value?: string) {
  return value?.trim().split(/\s+/)[0] || 'Workspace'
}

function railTargetWidth() {
  if (window.matchMedia('(max-width: 860px)').matches) return 112
  if (window.matchMedia('(max-width: 1120px)').matches) return 128
  return 148
}

export function AppShell() {
  const { invoices, templates, saveState, getInvoice, updateInvoice } = useWorkspace()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const params = useParams({ strict: false })
  const invoiceId = (params as { invoiceId?: string }).invoiceId
  const isEditor = pathname.startsWith('/app/invoices/')
  const activeInvoice = isEditor && invoiceId && invoiceId !== 'new' ? getInvoice(invoiceId) : undefined
  const pageSize = useMemo(() => (activeInvoice ? resolveInvoiceComposition(activeInvoice).pageSize : 'A5'), [activeInvoice])
  const saveLabel = saveState === 'saving' ? 'Menyimpan…' : saveState === 'error' ? 'Perlu disimpan ulang' : 'Tersimpan'
  const sellerFirstName = firstName(invoices[0]?.seller.name)

  const [isRailOpen, setRailOpen] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const railContentRef = useRef<HTMLDivElement>(null)
  const railBrandRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)
    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (!isRailOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRailOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isRailOpen])

  useEffect(() => {
    if (!isRailOpen) return
    const syncRailWidth = () => {
      if (frameRef.current) gsap.set(frameRef.current, { '--rail-w': `${railTargetWidth()}px` })
    }
    window.addEventListener('resize', syncRailWidth)
    return () => window.removeEventListener('resize', syncRailWidth)
  }, [isRailOpen])

  useGSAP(() => {
    const frame = frameRef.current
    const rail = railRef.current
    const main = mainRef.current
    const content = railContentRef.current
    if (!frame || !rail || !main || !content) return
    const links = content.querySelectorAll('.app-rail__link')
    gsap.killTweensOf([frame, rail, content, links])
    const targetWidth = isRailOpen ? railTargetWidth() : 0
    if (prefersReducedMotion) {
      gsap.set(frame, { '--rail-w': `${targetWidth}px`, '--rail-gap': `${isRailOpen ? 14 : 0}px` })
      gsap.set(rail, { clearProps: 'height' })
      gsap.set(content, { autoAlpha: isRailOpen ? 1 : 0, x: isRailOpen ? 0 : -12 })
      gsap.set(links, { autoAlpha: isRailOpen ? 1 : 0, x: 0 })
      return
    }
    // Liquid toggle: column width, rail height, and content all spring together.
    gsap.set(rail, { height: rail.getBoundingClientRect().height })
    if (isRailOpen) {
      gsap.to(rail, { height: main.getBoundingClientRect().height, duration: 0.52, ease: 'back.out(1.35)', overwrite: 'auto', onComplete: () => gsap.set(rail, { clearProps: 'height' }) })
      gsap.to(frame, { '--rail-w': `${targetWidth}px`, '--rail-gap': '14px', duration: 0.52, ease: 'back.out(1.45)', overwrite: 'auto' })
      gsap.fromTo(content, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.3, delay: 0.12, ease: 'back.out(1.4)', overwrite: 'auto' })
      gsap.fromTo(links, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.34, delay: 0.16, stagger: 0.05, ease: 'back.out(1.6)', overwrite: 'auto' })
      return
    }
    gsap.to(rail, { height: 54, duration: 0.42, ease: 'back.out(1.35)', overwrite: 'auto', onComplete: () => gsap.set(rail, { clearProps: 'height' }) })
    gsap.to(frame, { '--rail-w': '0px', '--rail-gap': '0px', duration: 0.42, ease: 'back.out(1.3)', overwrite: 'auto' })
    gsap.to(content, { autoAlpha: 0, x: -12, duration: 0.16, ease: 'power2.in', overwrite: 'auto' })
  }, { dependencies: [isRailOpen, prefersReducedMotion], scope: frameRef })

  const toggleRail = () => {
    setRailOpen((current) => !current)
    if (!prefersReducedMotion && railBrandRef.current) {
      gsap.fromTo(railBrandRef.current, { scale: 0.92, rotation: -3 }, { scale: 1, rotation: 0, duration: 0.34, ease: 'back.out(1.55)', overwrite: 'auto' })
    }
  }

  const updatePageSize = (next: PageSize) => {
    if (!invoiceId) return
    updateInvoice(invoiceId, (current) => {
      const composition = { ...resolveInvoiceComposition(current), pageSize: next }
      return { ...current, composition, design: { ...current.design, pageSize: next } }
    })
  }

  return (
    <div ref={frameRef} className="app-frame" data-rail-open={isRailOpen || undefined}>
      <aside ref={railRef} className="app-rail no-print" aria-label="Menu aplikasi">
        <div className="app-rail__surface" aria-hidden="true" />
        <button
          ref={railBrandRef}
          type="button"
          className="app-rail__brand"
          onClick={toggleRail}
          aria-expanded={isRailOpen}
          aria-controls="app-rail-content"
          aria-label={isRailOpen ? 'Tutup navigasi' : 'Buka navigasi'}
        >
          <span aria-hidden="true">b</span><strong>buat<br />invoice</strong>
        </button>
        <Link to="/app" className="app-rail__brand app-rail__brand--mobile" aria-label="BuatInvoice, kembali ke ringkasan">
          <span aria-hidden="true">b</span><strong>buat<br />invoice</strong>
        </Link>
        <div ref={railContentRef} id="app-rail-content" className="app-rail__content">
          <nav className="app-rail__nav" aria-label="Navigasi aplikasi">
            {navigation.map((item, index) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: 'exact' in item && item.exact }}
                activeProps={{ className: 'app-rail__link app-rail__link--active' }}
                className="app-rail__link"
              >
                <i aria-hidden="true">{String(index + 1).padStart(2, '0')}</i><span>{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="app-rail__foot">
            <span aria-hidden="true">{sellerFirstName.slice(0, 2).toUpperCase()}</span>
            <strong>{sellerFirstName}</strong>
          </div>
        </div>
      </aside>

      <main ref={mainRef} className="app-frame__main">
        <header className="app-contextbar no-print">
          <p className="app-context" aria-label="Dokumen aktif">
            {isEditor ? (
              <>
                <span>Invoice</span>
                <strong>{activeInvoice?.invoiceNumber || 'Draf baru'}</strong>
                <i aria-hidden="true">·</i>
                <span>{activeInvoice?.buyer.name || 'Penerima belum dipilih'}</span>
                <i aria-hidden="true">·</i>
                <span>{pageSize} portrait</span>
              </>
            ) : (
              <>
                <span>Ruang kerja</span>
                <strong>{invoices.length} invoice</strong>
                <i aria-hidden="true">·</i>
                <span>{templates.length} template</span>
              </>
            )}
          </p>
          <div className="app-contextbar__actions">
            {activeInvoice && (
              <select aria-label="Ukuran kertas" value={pageSize} onChange={(event) => updatePageSize(event.target.value as PageSize)}>
                {pageSizes.map((size) => <option key={size.id} value={size.id}>{size.label} portrait</option>)}
              </select>
            )}
            <span className={`app-save-state app-save-state--${saveState}`} role={saveState === 'saving' ? 'status' : undefined}>{saveLabel}</span>
          </div>
        </header>
        <div className={`app-frame__content${isEditor ? ' app-frame__content--editor' : ''}`}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
