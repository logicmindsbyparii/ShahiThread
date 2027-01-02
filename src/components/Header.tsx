import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { scrollToId } from '../animations/useScroll'
import { enquiryLink, site } from '../data/site'
import { BagKey } from '../shop/BagKey'
import { openShop } from '../shop/store'

export const navLinks = [
  { id: 'fabric', label: 'Fabric' },
  { id: 'looks', label: 'Looks' },
  { id: 'flax', label: 'From flax' },
  { id: 'collection', label: 'Collection' },
] as const

export function go(id: string) {
  return (e: MouseEvent) => {
    e.preventDefault()
    scrollToId(id)
  }
}

const LAYERS = [-3, -2, -1, 0, 1, 2, 3]

/** The logo mark cut from thick card: it leans with the pointer and turns once at every new section. */
export function SolidMark({ turns }: { turns: number }) {
  return (
    <span className="solid" aria-hidden="true">
      <span className="solid-turn" style={{ ['--turns' as string]: turns }}>
        {LAYERS.map((z) => (
          <span key={z} className="mark" style={{ transform: `translateZ(${z}px)` }} />
        ))}
      </span>
    </span>
  )
}

/** The section crossing the middle of the screen, and how many times it has changed. */
function useSection() {
  const [state, setState] = useState({ id: 'top', turns: 0 })
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      let id = 'top'
      for (const next of [...navLinks.map((l) => l.id), 'contact']) {
        const el = document.getElementById(next)
        if (el && el.getBoundingClientRect().top < innerHeight / 2) id = next
      }
      setState((s) => (s.id === id ? s : { id, turns: s.turns + 1 }))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(read)
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', onScroll)
    }
  }, [])
  return state
}

export function Header() {
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const section = useSection()

  // The logo leans towards the pointer.
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const onMove = (e: PointerEvent) => {
      const logo = header.current
      if (!logo) return
      logo.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3))
      logo.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3))
    }
    addEventListener('pointermove', onMove, { passive: true })
    return () => removeEventListener('pointermove', onMove)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const onOutside = (e: PointerEvent) => {
      if (e.target instanceof Node && !header.current?.contains(e.target)) setOpen(false)
    }
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onOutside)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onOutside)
    }
  }, [open])

  return (
    <header ref={header} className="site-header fixed z-20 text-shahi">
      <div className="slab flex items-center justify-between px-5 md:px-12">
        <a href="#top" onClick={go('top')} className="flex min-h-11 items-center gap-2 sm:gap-3">
          <SolidMark turns={section.turns} />
          <span className="whitespace-nowrap font-display text-[clamp(.78rem,4.3vw,1.125rem)] uppercase leading-none tracking-[.04em] lg:text-[1.375rem]">{site.name}</span>
        </a>
        <div className="flex items-center gap-2.5 md:hidden">
        <BagKey />
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
          className="key min-h-10 cursor-pointer px-4 text-base font-semibold"
        >
          {open ? 'Close' : 'Menu'}
        </button>
        </div>
        <nav aria-label="Main" className="flex items-center gap-1 whitespace-nowrap text-base font-medium max-md:hidden lg:gap-3">
          {navLinks.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={go(l.id)} aria-current={section.id === l.id ? 'location' : undefined} className="cube">
              <span className="cube-body">
                <span className="cube-face">{l.label}</span>
                <span className="cube-face cube-under" aria-hidden="true">{l.label}</span>
              </span>
            </a>
          ))}
          <BagKey className="ml-2" />
          <a href={enquiryLink()} target="_blank" rel="noreferrer" className="key ml-3 inline-flex min-h-10 items-center px-5 font-semibold max-lg:hidden">WhatsApp us</a>
        </nav>
      </div>
      <nav id="mobile-menu" aria-label="Mobile" hidden={!open} className="fold max-h-[calc(100svh-6rem)] overflow-y-auto px-5 pb-6 pt-2 md:hidden">
        {navLinks.map((l) => (
          <a key={l.id} href={`#${l.id}`} onClick={(e) => { setOpen(false); go(l.id)(e) }} className="flex min-h-13 items-center text-xl font-semibold">{l.label}</a>
        ))}
        <button type="button" onClick={() => { setOpen(false); openShop({ page: 'outfit' }) }} className="flex min-h-13 cursor-pointer items-center text-xl font-semibold">Make your own outfit</button>
        <a href={enquiryLink()} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="key mt-3 inline-flex min-h-13 items-center px-6 font-semibold">Message us on WhatsApp</a>
      </nav>
    </header>
  )
}
