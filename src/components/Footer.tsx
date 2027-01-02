import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { enquiryLink, site } from '../data/site'
import type { Quality } from '../hooks/useDevice'
import { PolicyLinks } from '../shop/Policy'
import { openShop } from '../shop/store'
import { FooterName, FooterWhatsApp, useArrival } from './FooterParts'
import { go, navLinks } from './Header'

const FooterScene = lazy(() => import('../three/FooterScene'))

export function Footer({ webgl, reduced, quality }: { webgl: boolean; reduced: boolean; quality: Quality }) {
  const footer = useArrival()
  const mark = useRef<HTMLSpanElement>(null)
  const [solid, setSolid] = useState(false)
  const onReady = useCallback(() => setSolid(true), [])

  return (
    <footer ref={footer} className="site-footer on-dark overflow-hidden bg-shahi text-linen">
      {webgl && (
        <Suspense fallback={null}>
          <FooterScene mark={mark} high={quality === 'high'} reduced={reduced} onReady={onReady} />
        </Suspense>
      )}
      <div className="relative flex min-h-svh flex-col px-5 pb-5 pt-20 md:px-12 short:pt-20!">
        <div className="grid flex-1 items-center short:gap-4! gap-7 short:grid-cols-[1fr_auto] md:grid-cols-2 md:gap-12">
          <span ref={mark} className={`mark w-[min(56vw,15rem,25svh)] justify-self-center short:order-2 md:order-2 md:w-[min(36vw,31rem,80svh)] ${solid && webgl ? 'invisible' : ''}`} />
          <div>
            <div className="foot-brand">
              <FooterName className="short:text-3xl! text-[clamp(2.3rem,4.6vw,4.75rem)]" />
              <p className="short:mt-1! short:text-base! mt-3 text-lg leading-snug text-sand md:text-2xl">Every thread tells a Shahi story</p>
              <FooterWhatsApp />
            </div>
            <div className="foot-links">
              <nav aria-label="Footer">
                {navLinks.map((l) => <a key={l.id} href={`#${l.id}`} onClick={go(l.id)} className="foot-link">{l.label}</a>)}
                <button type="button" onClick={() => openShop({ page: 'products', item: null })} className="foot-link">All products</button>
              </nav>
              <PolicyLinks className="text-sand" />
            </div>
          </div>
        </div>
        <div className="foot-end text-sand">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <a href={enquiryLink()} target="_blank" rel="noreferrer" className="foot-link font-semibold text-linen max-sm:hidden!">WhatsApp us</a>
          <a href="#top" onClick={go('top')} className="foot-link font-semibold text-linen">Back to top</a>
        </div>
      </div>
    </footer>
  )
}
