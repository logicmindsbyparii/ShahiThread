import { shirtColours } from '../data/site'

const hex = (id: string) => shirtColours.find((c) => c.id === id)?.hex ?? null

/** The outfits on the turntable, in the order they come round: three for women and three for men, in turn. */
export const outfits = [
  { id: 'w-shirt-coffee', look: 'woman', name: 'Roll-sleeve shirt in Coffee', hex: null },
  { id: 'm-shirt-olive', look: 'man', name: 'Camp-collar shirt in Olive', hex: hex('olive') },
  { id: 'w-shirt-terracotta', look: 'woman', name: 'Roll-sleeve shirt in Terracotta', hex: hex('terracotta') },
  { id: 'm-shirt-coffee', look: 'man', name: 'Camp-collar shirt in Coffee', hex: null },
  { id: 'w-shirt-maroon', look: 'woman', name: 'Roll-sleeve shirt in Shahi maroon', hex: hex('maroon') },
  { id: 'm-shirt-sand', look: 'man', name: 'Camp-collar shirt in Sand', hex: hex('sand') },
] as const

/** Seconds from one outfit to the next, including the turn. */
const HOLD = 2.4
/** How briskly the stage turns: by itself, and when asked. */
const TURN = { drift: 7, asked: 8 }
/** Longer rest after someone turns it by hand. */
const PAUSE = 6
export const STEP = (Math.PI * 2) / outfits.length

/**
 * Where each place on the stage sits, in degrees from the front. Six even places would hide
 * the one at the back behind the one in front, so the back places are spread into the gaps.
 */
const PLACES = [0, 64, 153, 208, 232, 283]
const place = (n: number) => PLACES[((n % 6) + 6) % 6]! + Math.floor(n / 6) * 360

/** Angle on the stage for an outfit `n` places from the front; smooth between places. */
export function angleAt(n: number): number {
  const i = Math.floor(n)
  const k = n - i
  const a = place(i)
  const b = place(i + 1)
  const m0 = (b - place(i - 1)) / 2
  const m1 = (place(i + 2) - a) / 2
  const k2 = k * k
  const k3 = k2 * k
  return (((2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b + (k3 - k2) * m1) * Math.PI) / 180
}

/** One turntable, moved by time, drag, clicks and scroll. Positions are counted in outfits. */
export const turntable = {
  /** Outfit asked to stand in front (may run past the list: it wraps). */
  aim: 0,
  /** Where the table really is, easing towards `aim`. */
  at: 0,
  speed: 0,
  dragging: false,
  /** True while it turns by itself. */
  drifting: false,
  wait: HOLD,
  /** Where each outfit stands on screen, in pixels: centre, half width, top, bottom, closeness. */
  spots: outfits.map(() => ({ x: 0, half: 0, top: 0, bottom: 0, near: 0, turn: 0 })),
  hover: -1,

  /** The closest outfit under a screen point, or -1. */
  pick(x: number, y: number) {
    let best = -1
    this.spots.forEach((s, i) => {
      if (Math.abs(x - s.x) < s.half && y > s.top && y < s.bottom && s.near > (best < 0 ? 0.05 : this.spots[best]!.near)) best = i
    })
    return best
  },
  /** Told whenever another outfit comes to the front. */
  watchers: new Set<() => void>(),
  front: 0,
  /** True while someone is choosing a size: the outfits stop changing by themselves. */
  hold: false,

  step(by: number) {
    this.aim = Math.round(this.aim) + by
    this.drifting = false
    this.wait = PAUSE
  },
  drag(by: number) {
    this.dragging = true
    this.drifting = false
    this.aim += by
    this.at += by
    this.speed = 0
    this.wait = PAUSE
  },
  release(flick: number) {
    this.dragging = false
    this.aim = Math.round(this.aim + Math.max(-1.2, Math.min(1.2, flick)))
    this.wait = PAUSE
  },
  update(dt: number, auto: boolean, jump: boolean) {
    if (auto && !this.hold && !this.dragging && (this.wait -= dt) <= 0) {
      this.aim = Math.round(this.aim) + 1
      this.drifting = true
      this.wait = HOLD
    }
    if (jump) this.at = this.aim
    else if (!this.dragging) {
      // Starts and stops softly but crosses quickly, so the front is hardly ever empty.
      const w = this.drifting ? TURN.drift : TURN.asked
      const off = this.at - this.aim
      const push = (this.speed + w * off) * dt
      const fade = Math.exp(-w * dt)
      this.speed = (this.speed - w * push) * fade
      this.at = this.aim + (off + push) * fade
    }
    const n = outfits.length
    const front = ((Math.round(this.at) % n) + n) % n
    if (front !== this.front) {
      this.front = front
      this.watchers.forEach((f) => f())
    }
  },
}
