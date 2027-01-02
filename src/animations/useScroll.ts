import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { startStops, stopsOf } from './stops'
import { readStory, story } from './story'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export function scrollToId(id: string): void {
  const el = document.getElementById(id)
  if (!el) return
  // Land where the scene stands complete, not on its first empty frame.
  const y = el.closest('.static-world') ? el.offsetTop : (stopsOf(id)[0] ?? el.offsetTop)
  if (lenis) lenis.scrollTo(y, { duration: 1.1, force: true, lock: true })
  else window.scrollTo(0, y)
  history.replaceState(null, '', `#${id}`)
}

export function lockScroll(locked: boolean): void {
  if (locked) lenis?.stop()
  else lenis?.start()
}

/** One GSAP ticker drives Lenis, ScrollTrigger and (see Loop.tsx) the 3D renderer. */
export function useScroll(reduced: boolean, webgl: boolean): void {
  useEffect(() => {
    story.reduced = reduced
    gsap.ticker.lagSmoothing(0)
    let stopStops: (() => void) | undefined
    if (!reduced) {
      lenis = new Lenis({ autoRaf: false, lerp: 0.11 })
      lenis.on('scroll', ScrollTrigger.update)
      if (webgl) stopStops = startStops(lenis)
    }
    let clock = 0
    let last = 0
    const tick = (time: number) => {
      // A late frame slows a glide for a moment instead of making it jump.
      clock += Math.min((time - last) * 1000, 26)
      last = time
      lenis?.raf(clock)
      readStory()
      // Past the closing scene the fixed canvas scrolls away with the page, so the footer meets it cleanly.
      const contact = document.getElementById('contact')
      const stage = document.querySelector<HTMLElement>('.stage')
      if (contact && stage) {
        const past = Math.max(0, scrollY + innerHeight - contact.offsetTop - contact.offsetHeight)
        const shift = past > 0 ? `translateY(${-past}px)` : ''
        if (stage.style.transform !== shift) stage.style.transform = shift
      }
    }
    gsap.ticker.add(tick, false, true)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      story.pointerTarget.x = (e.clientX / innerWidth) * 2 - 1
      story.pointerTarget.y = -(e.clientY / innerHeight) * 2 + 1
    }
    addEventListener('pointermove', move, { passive: true })
    void document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => {
      gsap.ticker.remove(tick)
      removeEventListener('pointermove', move)
      stopStops?.()
      lenis?.destroy()
      lenis = null
    }
  }, [reduced, webgl])
}
