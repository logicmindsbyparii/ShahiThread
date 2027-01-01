import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { enquiryLink, site } from '../data/site'
import type { Quality } from '../hooks/useDevice'
import { go, navLinks } from './Header'

const FooterScene = lazy(() => import('../three/FooterScene'))

const linkClass = 'inline-flex min-h-11 items-center text-lg underline-offset-8 hover:underline'

export function Footer({ webgl, reduced, quality }: { webgl: boolean; reduced: boolean; quality: Quality }) {
  const mark = useRef<HTMLSpanElement>(null)
  const [solid, setSolid] = useState(false)
  const onReady = useCallback(() => setSolid(true), [])

  return (
    <footer className="site-footer on-dark overflow-hidden bg-shahi text-linen">
      {webgl && (
        <Suspense fallback={null}>
          <FooterScene mark={mark} high={quality === 'high'} reduced={reduced} onReady={onReady} />
        </Suspense>
      )}
      <div className="relative flex min-h-svh flex-col px-5 pb-5 pt-24 md:px-12 short:pt-20!">
        <div className="grid flex-1 items-center short:gap-4! gap-10 md:grid-cols-2 md:gap-12">
          <span ref={mark} className={`mark w-[min(66vw,17rem,32svh)] justify-self-center md:order-2 md:w-[min(36vw,31rem,80svh)] ${solid && webgl ? 'invisible' : ''}`} />
          <div>
            <p className="short:text-3xl! font-display uppercase tracking-[.02em] text-[clamp(2.2rem,4.6vw,4.75rem)] leading-none">{site.name}</p>
            <p className="short:mt-1! short:text-base! mt-3 text-lg leading-snug text-sand md:text-2xl">Every thread tells a Shahi story</p>
            <nav aria-label="Footer" className="short:mt-2! mt-7 grid max-w-md grid-cols-2 gap-x-8 sm:flex sm:max-w-none sm:flex-wrap md:mt-10">
              {navLinks.map((l) => (
                <a key={l.id} href={`#${l.id}`} onClick={go(l.id)} className={linkClass}>{l.label}</a>
              ))}
              <a href={enquiryLink()} target="_blank" rel="noreferrer" className={linkClass}>WhatsApp us</a>
            </nav>
          </div>
        </div>
        <div className="short:mt-3! mt-8 flex items-center justify-between gap-4 border-t border-linen/25 pt-3 text-base text-sand">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <a href="#top" onClick={go('top')} className="inline-flex min-h-11 items-center font-semibold text-linen underline-offset-8 hover:underline">Back to top</a>
        </div>
      </div>
    </footer>
  )
}
