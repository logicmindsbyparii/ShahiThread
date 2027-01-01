import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/** Scroll progress, drawn as the brand's own needle pulling its thread down the page. */
export function Needle() {
  const thread = useRef<HTMLDivElement>(null)
  const needle = useRef<SVGSVGElement>(null)
  useEffect(() => {
    let last = -1
    const tick = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      const p = max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0
      if (Math.abs(p - last) < 0.0002) return
      last = p
      const y = p * (innerHeight - 70)
      if (thread.current) thread.current.style.transform = `scaleY(${(y / innerHeight).toFixed(4)})`
      if (needle.current) needle.current.style.transform = `translateY(${y.toFixed(1)}px)`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])
  return (
    <div className="needle" aria-hidden="true">
      <div ref={thread} className="thread" />
      <svg ref={needle} width="14" height="74" viewBox="0 0 14 74" fill="currentColor">
        <path fillRule="evenodd" d="M7 0c3 0 4 3 3.800 8L7.500 73h-1L3.200 8C3 3 4 0 7 0Zm0 4.500c-1.300 0-1.500 2-1.500 5s.5 6 1.500 6 1.500-3 1.500-6-.2-5-1.500-5Z" />
      </svg>
    </div>
  )
}
