import { lazy, Suspense, useRef, useState } from 'react'
import { enquiryLink, products, type Product } from '../data/site'

const RunwayScene = lazy(() => import('../three/RunwayScene'))

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const priceOf = (p: Product) => (p.price === null ? 'Price on request' : rupees.format(p.price))
const photoOf = (p: Product) => `/images/${p.crop === 'look' ? `${p.image}-large` : `${p.crop}-${p.image}`}.webp`

function Runway({ onFail }: { onFail: () => void }) {
  const section = useRef<HTMLElement>(null)
  /** The show waits while someone is using the words and the button. */
  const held = useRef(false)
  const [active, setActive] = useState(-1)
  const p = active >= 0 ? products[active] : undefined

  return (
    <section ref={section} id="collection" aria-labelledby="collection-title" className="runway">
      <div className="runway-view">
        <Suspense fallback={null}>
          <RunwayScene section={section} held={held} onFront={setActive} onFail={onFail} />
        </Suspense>
        <div className="runway-copy" onPointerEnter={(e) => { held.current = e.pointerType === 'mouse' }} onPointerLeave={() => { held.current = false }} onFocus={(e) => { held.current = e.target.matches(':focus-visible') }} onBlur={() => { held.current = false }}>
          <h2 id="collection-title" className={p ? 'sr-only' : 'display raised look-title arrive'}>Six ways to wear linen</h2>
          {p && (
            <div key={p.id} className="arrive">
              <h3 className="display raised look-title">{p.name}</h3>
              <p className="body mt-4">{p.detail}</p>
              <p className="mt-1 text-[1.0625rem] font-semibold text-shahi">{priceOf(p)}</p>
            </div>
          )}
          <div className="mt-6 flex items-center gap-4">
            {p && (
              <a href={enquiryLink(p.name)} target="_blank" rel="noreferrer" aria-label={`Enquire about ${p.name} on WhatsApp`} className="button key">Enquire</a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** For people who ask for less motion: the same products, standing still. */
function Grid() {
  return (
    <section id="collection" aria-labelledby="collection-title" className="relative bg-sand px-5 py-28 md:px-12">
      <h2 id="collection-title" className="display raised look-title">Six ways to wear linen</h2>
      <ul className="mt-14 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <li key={p.id}>
            <div className="grid h-[28rem] place-items-center p-6" style={{ background: p.ground }}>
              <img src={photoOf(p)} alt={`${p.name}: ${p.detail.toLowerCase()}`} loading="lazy" className="max-h-[25rem] max-w-full object-contain" />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-shahi">{p.name}</h3>
            <p className="mt-1">{p.detail}</p>
            <p className="mt-1">{priceOf(p)}</p>
            <a href={enquiryLink(p.name)} target="_blank" rel="noreferrer" aria-label={`Enquire about ${p.name} on WhatsApp`} className="button key mt-5">Enquire</a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Collection({ reduced, webgl }: { reduced: boolean; webgl: boolean }) {
  const [failed, setFailed] = useState(false)
  const [fail] = useState(() => () => setFailed(true))
  return reduced || !webgl || failed ? <Grid /> : <Runway onFail={fail} />
}
