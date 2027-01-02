import { useRef, useState, type KeyboardEvent } from 'react'
import { useSectionTimeline } from '../animations/useSteps'
import { callouts, shirtColours } from '../data/site'
import { openShop } from '../shop/store'
import { calloutElements, setShirtColour } from '../three/live'

/** Each look has its own, so changing her shirt leaves his alone. */
function Swatches({ look }: { look: 'woman' | 'man' }) {
  const [chosen, setChosen] = useState(0)
  const group = useRef<HTMLDivElement>(null)
  const pick = (i: number) => {
    setChosen(i)
    setShirtColour(look, shirtColours[i]!.hex)
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (chosen + step + shirtColours.length) % shirtColours.length
    pick(next)
    group.current?.querySelectorAll('button')[next]?.focus()
  }
  return (
    <div className="mt-6">
      <p className="font-semibold text-shahi" aria-live="polite">{`Shirt in ${shirtColours[chosen]!.name}`}</p>
      <div ref={group} role="radiogroup" aria-label={look === 'woman' ? 'Her shirt colour' : 'His shirt colour'} onKeyDown={onKey} className="-ml-1.5 mt-1 flex gap-1">
        {shirtColours.map((c, i) => (
          <button key={c.id} type="button" role="radio" aria-checked={i === chosen} aria-label={c.name} tabIndex={i === chosen ? 0 : -1} className="swatch" style={{ ['--c' as string]: c.hex ?? '#4b2f1f' }} onClick={() => pick(i)} />
        ))}
      </div>
      <button type="button" onClick={() => openShop({ page: 'outfit' })} className="shop-link mt-1">Make your own outfit</button>
    </div>
  )
}

export function Looks({ reduced, webgl }: { reduced: boolean; webgl: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useSectionTimeline(ref, (tl) => {
    tl.fromTo('.look-w', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.07)
    tl.to('.look-w', { autoAlpha: 0, y: -40, duration: 0.06 }, 0.47)
    tl.fromTo('.look-m', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.62)
  }, reduced)
  return (
    <section ref={ref} id="looks" aria-labelledby="looks-title" className="relative h-[560vh]">
      <h2 id="looks-title" className="sr-only">The looks</h2>
      <div className="pin flex items-end px-5 pb-8 md:px-12 md:pb-12 wide:items-center wide:px-12 wide:pb-0">
        {!webgl && <img src="/images/woman.webp" alt="Brown linen shirt with wide cream linen trousers" className="absolute right-[12%] top-[8%] h-[52%] wide:h-[84%]" />}
        <div className="relative z-10 wide:w-[25rem]">
          <div className="stack items-end">
            <div className="look-w">
              <h3 className="display raised look-title">For her, an easy walk</h3>
              <p className="body mt-4 narrow:hidden">A roll-sleeve shirt over wide-leg trousers, loose enough for the air to move through.</p>
              {webgl && <Swatches look="woman" />}
            </div>
            <div className="look-m">
              <h3 className="display raised look-title">For him, a slow evening</h3>
              <p className="body mt-4 narrow:hidden">A camp-collar shirt with short turned sleeves, over pleated straight trousers.</p>
              {webgl && <Swatches look="man" />}
            </div>
          </div>
        </div>
        {webgl && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {callouts.map((c) => (
              <div key={c.id} className={`callout ${c.side}`} ref={(el) => { if (el) calloutElements.set(c.id, el); else calloutElements.delete(c.id) }}>
                <i /><b /><span>{c.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
