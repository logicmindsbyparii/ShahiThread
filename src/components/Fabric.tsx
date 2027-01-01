import { useRef } from 'react'
import { useSectionTimeline } from '../animations/useSteps'
import { weaveLines } from '../data/site'

export function Fabric({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useSectionTimeline(ref, (tl) => {
    weaveLines.forEach((_, i) => {
      const at = 0.1 + i * 0.27
      tl.fromTo(`.line-${i}`, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' }, at)
      tl.to(`.line-${i}`, { autoAlpha: 0, y: -46, duration: 0.06, ease: 'power2.in' }, at + 0.21)
    })
  }, reduced)
  return (
    <section ref={ref} id="fabric" aria-labelledby="fabric-title" className="relative h-[420vh]">
      <h2 id="fabric-title" className="sr-only">The fabric</h2>
      <div className="pin stack items-end px-5 pb-12 md:px-12 wide:items-center wide:px-12 wide:pb-0">
        {weaveLines.map((l, i) => (
          <div key={l.title} className={`line-${i} veil max-w-[38rem]`}>
            <h3 className="display raised text-[clamp(2.4rem,4.8vw,5.5rem)] narrow:text-[clamp(2.4rem,7vw,4.4rem)]">{l.title}</h3>
            <p className="body mt-4 font-medium">{l.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
