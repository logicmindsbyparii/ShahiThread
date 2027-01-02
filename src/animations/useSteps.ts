import { useEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Builds a scrubbed timeline over the pinned part of a section.
 * The timeline always lasts exactly 1, so positions read as 0..1 of the section.
 */
export function useSectionTimeline(
  ref: RefObject<HTMLElement | null>,
  build: (tl: gsap.core.Timeline, root: HTMLElement) => void,
  reduced: boolean,
): void {
  useEffect(() => {
    const root = ref.current
    if (!root || root.closest('.static-world')) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: reduced ? true : 0.1 },
      })
      build(tl, root)
      tl.set({}, {}, 1)
    }, root)
    ScrollTrigger.refresh()
    return () => ctx.revert()
    // `build` is static per section.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])
}
