/**
 * Story time. Integer part = section, fraction = position inside it:
 * 0 to 2 home, 2 to 3 garments, 4 collection, 5 closing.
 * Everything in the 3D world is a pure function of `t`, so it always reverses cleanly.
 * These values change every frame, so they live here and never in React state.
 */
export const story = {
  target: 0,
  t: 0,
  time: 0,
  /** True while the collection section fully hides the canvas. */
  covered: false,
  /** True while the collection is sliding over the canvas. */
  sliding: false,
  /** True while the footer's own 3D scene is on screen. */
  footer: false,
  /** Set once the scene is compiled and the loader lifts. */
  started: false,
  reduced: false,
  /** True while the product sheet hides everything. */
  paused: false,
  pointer: { x: 0, y: 0 },
  pointerTarget: { x: 0, y: 0 },
}

/** Each section, where its chapter begins and how long it is. */
const SECTIONS = [['top', 0, 2], ['looks', 2, 1], ['collection', 4, 1], ['contact', 5, 1]] as const

/** Calm viewing positions used when reduced motion is requested. */
const RESTS = [0, 2.2, 2.66, 5.6]

export function readStory(): void {
  const y = window.scrollY
  const vh = window.innerHeight
  const tops = SECTIONS.map(([id]) => document.getElementById(id)?.offsetTop ?? 0)
  let index = 0
  for (let i = 0; i < tops.length; i++) if (y >= tops[i]! - 1) index = i
  const start = tops[index]!
  const closing = document.getElementById('contact')?.offsetHeight ?? vh
  const end = index === tops.length - 1 ? start + Math.max(closing - vh, 1) : tops[index + 1]!
  const was = story.covered
  let t = SECTIONS[index]![1] + Math.min(Math.max((y - start) / (end - start), 0), 1) * SECTIONS[index]![2]
  story.covered = index === 2 && tops[3]! - y > vh
  story.sliding = !story.covered && y + vh > tops[2]! + 2 && y < tops[3]! - 2
  // The closing section only becomes its own chapter as it slides into view.
  if (index === 2 && !story.covered) t = 5
  if (story.reduced) t = RESTS.reduce((best, r) => (Math.abs(r - t) < Math.abs(best - t) ? r : best), 0)
  story.target = t
  // Nothing is visible, so move the camera on without animating it.
  if (story.covered || (was && index < 2)) story.t = t
}

export const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return k * k * (3 - 2 * k)
}

export type Key = readonly [t: number, ...values: number[]]

/** Monotone cubic interpolation: smooth through every key and never overshoots. */
export function sampleKeys(keys: readonly Key[], t: number, out: number[]): number[] {
  const last = keys.length - 1
  let i = 0
  while (i < last - 1 && t > keys[i + 1]![0]) i++
  const k0 = keys[i]!
  const k1 = keys[i + 1]!
  const h = k1[0] - k0[0]
  const s = Math.min(Math.max((t - k0[0]) / h, 0), 1)
  const slope = (n: number, c: number): number => {
    if (n <= 0 || n >= last) return 0
    const a = keys[n - 1]!
    const b = keys[n]!
    const d = keys[n + 1]!
    const m0 = (b[c]! - a[c]!) / (b[0] - a[0])
    const m1 = (d[c]! - b[c]!) / (d[0] - b[0])
    return m0 * m1 <= 0 ? 0 : (2 * m0 * m1) / (m0 + m1)
  }
  const s2 = s * s
  const s3 = s2 * s
  for (let c = 1; c < k0.length; c++) {
    out[c - 1] =
      (2 * s3 - 3 * s2 + 1) * k0[c]! + (s3 - 2 * s2 + s) * h * slope(i, c) + (-2 * s3 + 3 * s2) * k1[c]! + (s3 - s2) * h * slope(i + 1, c)
  }
  return out
}
