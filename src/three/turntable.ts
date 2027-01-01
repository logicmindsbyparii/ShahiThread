import { shirtColours } from '../data/site'

const hex = (id: string) => shirtColours.find((c) => c.id === id)?.hex ?? null

/** The outfits on the turntable, in the order they come round. */
export const outfits = [
  { look: 'woman', name: 'Roll-sleeve shirt in Coffee', hex: null },
  { look: 'man', name: 'Camp-collar shirt in Olive', hex: hex('olive') },
  { look: 'woman', name: 'Roll-sleeve shirt in Terracotta', hex: hex('terracotta') },
  { look: 'man', name: 'Camp-collar shirt in Sand', hex: hex('sand') },
  { look: 'woman', name: 'Roll-sleeve shirt in Shahi maroon', hex: hex('maroon') },
] as const

const HOLD = 2.9
/** Longer rest after someone turns it by hand. */
const PAUSE = 6
export const STEP = (Math.PI * 2) / outfits.length

/** One turntable, moved by time, drag, clicks and scroll. Positions are counted in outfits. */
export const turntable = {
  /** Outfit asked to stand in front (may run past the list: it wraps). */
  aim: 0,
  /** Where the table really is, easing towards `aim`. */
  at: 0,
  dragging: false,
  /** True while it turns by itself: slower than when asked. */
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
  onChange: null as ((index: number) => void) | null,
  front: 0,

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
    this.wait = PAUSE
  },
  release(flick: number) {
    this.dragging = false
    this.aim = Math.round(this.aim + Math.max(-1.2, Math.min(1.2, flick)))
    this.wait = PAUSE
  },
  update(dt: number, auto: boolean, jump: boolean) {
    if (auto && !this.dragging && (this.wait -= dt) <= 0) {
      this.aim = Math.round(this.aim) + 1
      this.drifting = true
      this.wait = HOLD
    }
    if (jump) this.at = this.aim
    else if (!this.dragging) this.at += (this.aim - this.at) * (1 - Math.exp((this.drifting ? -2.1 : -3.4) * dt))
    const n = outfits.length
    const front = ((Math.round(this.at) % n) + n) % n
    if (front !== this.front) {
      this.front = front
      this.onChange?.(front)
    }
  },
}
