import { Fragment, useRef } from 'react'
import { useSectionTimeline } from '../animations/useSteps'
import { go } from './Header'
import { TurntableName, useTurntableDrag } from './Turntable'

const TITLE = ['Every', 'thread', 'tells', 'a', 'Shahi', 'story']

export function Hero({ reduced, webgl }: { reduced: boolean; webgl: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  useSectionTimeline(ref, (tl) => {
    tl.to('.hero-copy', { yPercent: -18, autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.35)
    tl.to('.turntable-controls', { autoAlpha: 0, duration: 0.15 }, 0.1)
  }, reduced)
  useTurntableDrag(pin, webgl)
  return (
    <section ref={ref} id="top" className="relative h-[280vh]">
      <div ref={pin} className={`pin flex items-end px-5 pb-7 md:px-12 md:pb-12 wide:items-center wide:px-12 wide:pb-0 ${webgl ? 'cursor-grab touch-pan-y select-none active:cursor-grabbing' : ''}`}>
        {!webgl && <img src="/images/woman.webp" alt="Brown linen shirt with wide cream linen trousers" className="absolute right-[12%] top-[10%] h-[48%] wide:h-[82%]" />}
        {/* The controls stay outside .hero-copy: its scroll transform would become their anchor. */}
        <div className="w-full wide:max-w-[42vw]">
          {webgl && <TurntableName className="mb-4 wide:absolute wide:bottom-7 wide:left-[74%] wide:mb-0 wide:-translate-x-1/2 [@media(max-height:500px)]:bottom-1!" />}
          <div className="hero-copy">
          <h1 className="display headline raised">
              {TITLE.map((word, i) => (
                <Fragment key={word}>
                  <span className="word" style={{ animationDelay: `${0.25 + i * 0.11}s` }}>{word}</span>{' '}
                </Fragment>
              ))}
            </h1>
          <p className="body mt-3 wide:mt-5 [@media(max-height:700px)_and_(orientation:portrait)]:hidden">Linen shirts and trousers for women and men, cut loose and made for warm days.</p>
          <a href="#collection" onClick={go('collection')} className="button key mt-4 wide:mt-7">See the collection</a>
          </div>
        </div>
      </div>
    </section>
  )
}
