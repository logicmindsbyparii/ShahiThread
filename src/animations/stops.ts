import type Lenis from 'lenis'

/**
 * Where each section stands complete on screen, as fractions of its height.
 * Between these the 3D world is on its way from one view to the next.
 */
const STOPS = {
  top: [0],
  fabric: [0.18, 0.39, 0.59],
  looks: [0.2, 0.68],
  flax: [0.05, 0.3, 0.5, 0.75],
  collection: [0.115],
  contact: [0.16],
} as const

export function stopsOf(id: string): number[] {
  const el = document.getElementById(id)
  const list = (STOPS as Record<string, readonly number[]>)[id]
  return el && list ? list.map((f) => Math.round(el.offsetTop + el.offsetHeight * f)) : []
}

function allStops(limit: number): number[] {
  const stops = Object.keys(STOPS).flatMap(stopsOf)
  const footer = document.querySelector<HTMLElement>('.site-footer')
  // A footer taller than the screen is read from its top first.
  if (footer && footer.offsetHeight > innerHeight + 90) stops.push(footer.offsetTop)
  return [...stops, limit].sort((a, b) => a - b)
}

/** Moves the moment you scroll, then settles softly. */
const ease = (t: number) => {
  const k = Math.pow(t, 0.62)
  return k * k * k * (k * (k * 6 - 15) + 10)
}

/**
 * One flick of the wheel, swipe or key press is one unbroken glide to the next complete view,
 * so the page never rests with half of one section and half of another.
 */
export function startStops(lenis: Lenis): () => void {
  const root = document.documentElement
  /** The view being shown or travelled to. */
  let current = 0
  let started = 0
  let length = 0
  let queued = 0
  let width = innerWidth

  const gliding = () => lenis.isLocked === true
  const nearest = (stops: number[]) => stops.reduce((best, s, i) => (Math.abs(s - scrollY) < Math.abs(stops[best]! - scrollY) ? i : best), 0)

  const glide = (index: number) => {
    const stops = allStops(lenis.limit)
    current = Math.min(Math.max(index, 0), stops.length - 1)
    const y = stops[current]!
    const distance = Math.abs(y - scrollY)
    queued = 0
    if (distance < 2) return
    started = performance.now()
    length = Math.min(1, 0.6 + (distance / innerHeight) * 0.12)
    lenis.scrollTo(y, {
      lock: true,
      duration: length,
      easing: ease,
      onComplete: () => {
        if (queued) glide(current + queued)
      },
    })
  }
  const step = (direction: number) => {
    if (lenis.isStopped) return
    if (gliding()) {
      // Scrolling on near the end of a glide runs straight into the next one.
      if (performance.now() - started > length * 550) queued = direction
      return
    }
    const stops = allStops(lenis.limit)
    const near = nearest(stops)
    if (Math.abs(stops[near]! - scrollY) < 5) glide(near + direction)
    else glide(direction > 0 ? stops.findIndex((s) => s > scrollY) : stops.findLastIndex((s) => s < scrollY))
  }

  // A touchpad sends a long fading tail after the fingers lift; one flick must still count once.
  let lastWheel = 0
  let lastSize = 0
  let sum = 0
  let spent = false
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || lenis.isStopped) return
    if (e.cancelable) e.preventDefault()
    const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 30 : 1)
    const gap = e.timeStamp - lastWheel
    const notch = size >= 90 && gap > 45
    // A new gesture: after a pause, or when the strokes clearly grow again.
    if (gap > 160 || notch || (size > lastSize * 1.6 + 8 && !gliding())) {
      spent = false
      sum = 0
    }
    lastWheel = e.timeStamp
    lastSize = size
    sum += Math.sign(e.deltaY) * size
    if (spent || Math.abs(sum) < 12) return
    spent = true
    step(Math.sign(sum))
  }

  let from: { x: number; y: number } | null = null
  let swiping = false
  const touchStart = (e: TouchEvent) => {
    const t = e.touches[0]
    from = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null
    swiping = false
  }
  const touchMove = (e: TouchEvent) => {
    const t = e.touches[0]
    if (lenis.isStopped || e.touches.length !== 1 || !t) return
    if (!from) {
      if (swiping && e.cancelable) e.preventDefault()
      return
    }
    const dx = t.clientX - from.x
    const dy = t.clientY - from.y
    if (Math.abs(dx) > Math.abs(dy) * 1.2) return
    // At the very top, pulling down still refreshes the page.
    if (dy > 0 && scrollY < 2) return
    if (e.cancelable) e.preventDefault()
    if (Math.abs(dy) < 18) return
    swiping = true
    from = null
    step(dy < 0 ? 1 : -1)
  }

  const key = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || lenis.isStopped) return
    const on = e.target instanceof Element ? e.target : null
    if (on?.closest('input, textarea, select, [role="radiogroup"]')) return
    if (e.key === ' ' && on?.closest('a, button')) return
    const direction = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0
    if (direction) step(direction)
    else if (e.key === 'Home') glide(0)
    else if (e.key === 'End') glide(Infinity)
    else return
    e.preventDefault()
  }

  // The scrollbar, tabbing to a link and the browser's own jumps move the page freely: tidy up afterwards.
  let onBar = false
  let moved = performance.now()
  let loose = true
  const down = (e: PointerEvent) => { onBar = e.pointerType === 'mouse' && e.clientX >= root.clientWidth }
  const up = () => { onBar = false }
  const move = (e: PointerEvent) => { if (!e.buttons) onBar = false }
  const scroll = () => {
    moved = performance.now()
    loose = true
  }
  const timer = setInterval(() => {
    if (!loose || onBar || gliding() || lenis.isStopped || performance.now() - moved < 160) return
    loose = false
    glide(nearest(allStops(lenis.limit)))
  }, 60)

  const resize = () => {
    // Phones change height as the address bar hides; only a real resize moves the sections.
    if (innerWidth === width) return
    width = innerWidth
    lenis.resize()
    const y = allStops(lenis.limit)[current]
    if (y !== undefined) lenis.scrollTo(y, { immediate: true, force: true })
  }

  const all = new AbortController()
  const quiet = { passive: true, signal: all.signal }
  // Ahead of Lenis, which would otherwise nudge the page first.
  const first = { passive: false, capture: true, signal: all.signal }
  lenis.options.virtualScroll = ({ event }) => event.ctrlKey
  addEventListener('wheel', wheel, first)
  addEventListener('touchstart', touchStart, quiet)
  addEventListener('touchmove', touchMove, first)
  addEventListener('keydown', key, { signal: all.signal })
  addEventListener('pointerdown', down, quiet)
  addEventListener('pointerup', up, quiet)
  addEventListener('pointermove', move, quiet)
  addEventListener('scroll', scroll, quiet)
  addEventListener('resize', resize, { signal: all.signal })
  return () => {
    clearInterval(timer)
    all.abort()
  }
}
