import { useRef } from 'react'
import { useSectionTimeline } from '../animations/useSteps'
import { flaxSteps } from '../data/site'

/** A horizontal track: the words travel sideways while the strands above change form. */
export function FlaxStory({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useSectionTimeline(ref, (tl, root) => {
    const track = root.querySelector<HTMLElement>('.track')
    const stops = [0.17, 0.43, 0.7]
    stops.forEach((at, i) => {
      tl.to(track, { xPercent: -25 * (i + 1), duration: 0.18, ease: 'power2.inOut' }, at)
      tl.to(`.step-${i}`, { autoAlpha: 0, duration: 0.08 }, at)
      tl.fromTo(`.step-${i + 1}`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, at + 0.1)
    })
  }, reduced)
  return (
    <section ref={ref} id="flax" aria-labelledby="flax-title" className="relative h-[520vh]">
      <h2 id="flax-title" className="sr-only">From flax to fabric</h2>
      <div className="pin flex items-end">
        <ol className="track flex w-[400%] shrink-0 pb-8 md:pb-12">
          {flaxSteps.map((s, i) => (
            <li key={s.title} className={`step-${i} w-1/4 px-5 md:flex md:items-end md:gap-10 md:px-12`}>
              <h3 className="display raised relative z-10 text-[clamp(3.2rem,8vw,8.5rem)]">{s.title}</h3>
              <p className="body veil mt-3 font-medium md:mb-3">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
