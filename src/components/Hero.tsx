import { Fragment, useEffect, useRef } from 'react'
import { useSectionTimeline } from '../animations/useSteps'
import { wind } from '../three/wind'
import { HeroBuy } from './HeroBuy'
import { TurntableName, useTurntableDrag } from './Turntable'

const TITLE = 'Every thread tells a Shahi story'

export function Hero({ reduced, webgl }: { reduced: boolean; webgl: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  useSectionTimeline(ref, (tl) => {
    tl.to('.hero-copy', { yPercent: -18, autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.35)
    tl.to('.turntable-controls', { autoAlpha: 0, duration: 0.15 }, 0.1)
  }, reduced)
  useTurntableDrag(pin, webgl)
  // The heading bends as each gust goes by, the words on the left first.
  useEffect(() => {
    if (!webgl || reduced) return
    const bend = () => pin.current?.querySelectorAll('.word > span').forEach((word) => {
      const x = word.getBoundingClientRect().left / innerWidth
      word.animate({ transform: ['none', 'skewX(-5deg) translateX(.03em)', 'skewX(2deg)', 'skewX(-1deg)', 'none'], offset: [0, 0.28, 0.58, 0.8, 1] }, { duration: 1500, delay: 250 + x * 1100, easing: 'ease-in-out' })
    })
    wind.watchers.add(bend)
    return () => { wind.watchers.delete(bend) }
  }, [webgl, reduced])
  return (
    <section ref={ref} id="top" className="relative h-[200vh]">
      <div ref={pin} className={`pin flex items-end px-5 pb-7 md:px-12 md:pb-12 wide:items-center wide:px-12 wide:pb-0 ${webgl ? 'cursor-grab touch-pan-y select-none active:cursor-grabbing' : ''}`}>
        {!webgl && <img src="/images/woman.webp" alt="Brown linen shirt with wide cream linen trousers" className="absolute right-[12%] top-[10%] h-[48%] wide:h-[82%]" />}
        {/* The controls stay outside .hero-copy: its scroll transform would become their anchor. */}
        <div className="w-full wide:max-w-[42vw]">
          {webgl && <TurntableName className="mb-4 wide:absolute wide:bottom-7 wide:left-[74%] wide:mb-0 wide:-translate-x-1/2 [@media(max-height:500px)]:bottom-1!" />}
          <div className="hero-copy">
          <h1 className="display headline raised">
              {TITLE.split(' ').map((word, i) => (
                <Fragment key={word}>
                  <span className="word" style={{ animationDelay: `${0.25 + i * 0.11}s` }}><span className="inline-block origin-bottom">{word}</span></span>{' '}
                </Fragment>
              ))}
            </h1>
          <HeroBuy />
          </div>
        </div>
      </div>
    </section>
  )
}
