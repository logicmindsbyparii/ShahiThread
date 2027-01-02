import { useEffect, useSyncExternalStore, type RefObject } from 'react'
import { outfits, turntable } from '../three/turntable'

const watch = (f: () => void) => { turntable.watchers.add(f); return () => { turntable.watchers.delete(f) } }
/** Which outfit stands in front now. */
export const useFront = () => useSyncExternalStore(watch, () => turntable.front)

/** The name of the outfit in front. */
export function TurntableName({ className }: { className: string }) {
  const front = useFront()
  return (
    <div className={`turntable-controls ${className}`}>
      <p key={front} className="arrive text-center text-base font-semibold leading-snug text-shahi wide:w-[22rem] wide:text-lg">{outfits[front]!.name}</p>
    </div>
  )
}

/** Drag or swipe sideways anywhere on the scene to turn the stage. Vertical swipes still scroll the page. */
export function useTurntableDrag(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let id = -1
    let x = 0
    let speed = 0
    let moved = false
    const unit = () => Math.min(innerWidth * 0.45, 320)
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest('a, button'))) return
      id = e.pointerId
      x = e.clientX
      speed = 0
      moved = false
    }
    const point = (index: number) => {
      turntable.hover = index
      el.style.cursor = index >= 0 && turntable.spots[index]!.turn !== 0 ? 'pointer' : ''
    }
    const leave = () => point(-1)
    const move = (e: PointerEvent) => {
      const free = e.pointerType === 'mouse' && id < 0 && !(e.target instanceof Element && e.target.closest('a, button'))
      point(free ? turntable.pick(e.clientX, e.clientY) : -1)
      if (e.pointerId !== id) return
      const dx = e.clientX - x
      if (!moved && Math.abs(dx) < 6) return
      if (!moved) el.setPointerCapture(id)
      moved = true
      x = e.clientX
      speed = speed * 0.6 + dx * 0.4
      turntable.drag(-dx / unit())
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      if (moved) return turntable.release((-speed * 9) / unit())
      if (e.type !== 'pointerup') return
      // A plain click or tap brings that outfit to the front.
      const index = turntable.pick(e.clientX, e.clientY)
      if (index >= 0) turntable.step(turntable.spots[index]!.turn)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerleave', leave)
    }
  }, [ref, enabled])
}
