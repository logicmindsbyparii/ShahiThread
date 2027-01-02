import { story } from '../animations/story'

/**
 * No three.js here: the page text uses this too, before the 3D part has loaded.
 * Wind over the home screen and the looks. A gust crosses the courtyard from left to right every
 * few seconds, and a quick move of the mouse or a finger blows on the clothes just there.
 */
export const wind = {
  /** x: where the gust is now, in scene units; y: how strong. */
  uGust: { value: { x: -20, y: 0 } },
  /** xy: where the pointer is on screen, -1 to 1; z: how hard it blows, and which way; w: shape of the screen. */
  uTouch: { value: { x: 0, y: 0, z: 0, w: 1 } },
  /** How far the dust has been carried. */
  carried: 0,
  /** Told when a gust sets off. */
  watchers: new Set<() => void>(),
}

const FROM = -9
const TO = 11
const SPEED = 5.5
const EVERY = 6.5
let rest = 3.4
let push = 0

/** For shaders: the uniforms above, and the gust at a place. */
export const WIND = /* glsl */ `
  uniform vec2 uGust; uniform vec4 uTouch;
  float gustAt(float x) { float d = (x - uGust.x) / 2.6; return uGust.y * exp(-d * d); }`

export function blow(dt: number, aspect: number): void {
  const gust = wind.uGust.value
  const touch = wind.uTouch.value
  if (story.reduced) return
  const open = story.started && story.t < 3
  if (gust.y > 0) {
    gust.x += SPEED * dt
    if (gust.x > TO) gust.y = 0
  } else if (open && (rest -= dt) <= 0) {
    gust.x = FROM
    gust.y = 1
    rest = EVERY
    wind.watchers.forEach((f) => f())
  }
  touch.w = aspect
  push *= Math.exp(-5 * dt)
  // Comes up at once and dies away slowly.
  touch.z += (push - touch.z) * (1 - Math.exp(-(Math.abs(push) > Math.abs(touch.z) ? 12 : 2.2) * dt))
  wind.carried += dt * (gust.y * 0.1 + Math.abs(touch.z) * 0.06) * (touch.z < -0.2 ? -1 : 1)
}

/** Listens for the pointer; returns a function that stops listening. */
export function feelPointer(): () => void {
  let x = 0
  let at = 0
  const place = (e: PointerEvent) => {
    wind.uTouch.value.x = (e.clientX / innerWidth) * 2 - 1
    wind.uTouch.value.y = 1 - (e.clientY / innerHeight) * 2
  }
  const move = (e: PointerEvent) => {
    const now = e.timeStamp
    const speed = (e.clientX - x) / Math.max(innerWidth, 500) / Math.max((now - at) / 1000, 0.008)
    if (now - at < 120) push = Math.max(-1.3, Math.min(1.3, push * 0.7 + speed * 0.35))
    x = e.clientX
    at = now
    place(e)
  }
  const down = (e: PointerEvent) => {
    x = e.clientX
    at = e.timeStamp
    if (e.pointerType === 'mouse') return
    place(e)
    push = 1.1
  }
  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', down, { passive: true })
  return () => {
    removeEventListener('pointermove', move)
    removeEventListener('pointerdown', down)
  }
}
