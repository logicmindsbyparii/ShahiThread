import { useEffect, useState } from 'react'

export type Quality = 'high' | 'low'

/** Graphics built into the processor, as in most laptops and phones. */
function sharedGraphics(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return /intel|radeon\(tm\) graphics|vega|mali|adreno|powervr|swiftshader|basic render|llvmpipe/i.test(name) && !/arc/i.test(name)
  } catch {
    return true
  }
}

function detectQuality(): Quality {
  const coarse = matchMedia('(pointer: coarse)').matches
  const small = Math.min(innerWidth, innerHeight) < 640
  const cores = navigator.hardwareConcurrency || 4
  return coarse || small || cores <= 4 || sharedGraphics() ? 'low' : 'high'
}

function detectWebGL(): boolean {
  if (new URLSearchParams(location.search).has('static')) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return gl !== null
  } catch {
    return false
  }
}

export function useDevice(): { quality: Quality; webgl: boolean; reduced: boolean } {
  const [fixed] = useState(() => ({ quality: detectQuality(), webgl: detectWebGL() }))
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return { ...fixed, reduced }
}
