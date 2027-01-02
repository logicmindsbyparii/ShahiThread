import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { Cloth } from './Cloth'
import { Courtyard } from './Courtyard'
import { Director } from './Director'

import { Flax } from './Flax'
import { Garments } from './Garments'
import { PhotoRings } from './PhotoRings'
import { Showroom } from './Showroom'
import { Weave } from './Weave'

/**
 * Renders from the same GSAP ticker as the scroll, and rests when nothing can be seen.
 * If frames run long it lowers the render resolution step by step until they fit.
 */
function Loop() {
  const advance = useThree((s) => s.advance)
  const setDpr = useThree((s) => s.setDpr)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let settle = 90
    let sum = 0
    let count = 0
    let last = 0
    let calm = 0
    let retries = 3
    let skip = 0
    const ceiling = gl.getPixelRatio()
    const floor = Math.min(0.7, ceiling)
    const tick = (time: number) => {
      if (story.covered || story.paused || document.hidden) {
        last = 0
        return
      }
      // The footer has its own 3D scene, so the settled one above it draws only now and then.
      if (story.footer) {
        last = 0
        if (++skip % 4) return
        advance(time)
        return
      }
      // Half the canvas is hidden and the page itself is moving: every other frame is enough.
      if (story.sliding) {
        last = 0
        if (++skip % 2) advance(time)
        return
      }
      // Resting views only sway a little: half the frames keeps the laptop cool and ready for the next scroll.
      const resting = Math.abs(story.target - story.t) < 0.002
      if (resting && story.t > 1 && story.t < 4 && ++skip % 2) {
        last = 0
        return
      }
      advance(time)
      if (!last) {
        last = time
        return
      }
      const ms = (time - last) * 1000
      last = time
      // Ignore start-up, tab switches and one-off hitches.
      if (settle-- > 0 || ms > 120 || ms <= 0) return
      sum += ms
      if (++count < 30) return
      // Changing the picture size costs a frame, so never do it mid-glide.
      if (Math.abs(story.target - story.t) > 0.001) return
      const average = sum / count
      sum = count = 0
      const dpr = gl.getPixelRatio()
      if (average > 20 && dpr > floor) {
        setDpr(Math.max(floor, dpr * (average > 32 ? 0.75 : 0.87)))
        // Resizing clears the canvas, so draw again at once or the page flashes.
        advance(time)
        settle = 15
        calm = 0
      } else if (average < 17.5 && dpr < ceiling && retries > 0 && ++calm >= 6) {
        // Running easily again: try a sharper picture, a limited number of times.
        setDpr(Math.min(ceiling, dpr * 1.15))
        advance(time)
        settle = 15
        calm = 0
        retries--
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [advance, setDpr, gl])
  return null
}

/** Compiles every shader up front so no scene stutters the first time it appears. */
function Warm({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let live = true
    const done = () => {
      if (!live) return
      // Draw every scene once behind the loader, so none has to be uploaded in the middle of a scroll.
      const hidden: THREE.Object3D[] = []
      const culled: THREE.Object3D[] = []
      scene.traverse((o) => {
        if (!o.visible) hidden.push(o)
        if (o.frustumCulled) culled.push(o)
      })
      hidden.forEach((o) => (o.visible = true))
      culled.forEach((o) => (o.frustumCulled = false))
      gl.render(scene, camera)
      hidden.forEach((o) => (o.visible = false))
      culled.forEach((o) => (o.frustumCulled = true))
      story.started = true
      onReady()
    }
    gl.compileAsync(scene, camera).then(done, done)
    return () => {
      live = false
    }
  }, [gl, scene, camera, onReady])
  return null
}

/** Reports real download progress without pulling three.js into the first bundle. */
function Progress({ onProgress }: { onProgress: (percent: number) => void }) {
  const progress = useProgress((s) => s.progress)
  useEffect(() => onProgress(progress), [progress, onProgress])
  return null
}

export default function Experience({ quality, onReady, onProgress }: { quality: Quality; onReady: () => void; onProgress: (percent: number) => void }) {
  const high = quality === 'high'
  return (
    <div className="stage" aria-hidden="true">
      <Progress onProgress={onProgress} />
      <Canvas
        flat
        frameloop="never"
        dpr={high ? [1, 1.5] : [1, innerWidth < 768 ? 1.5 : 1]}
        shadows={{ type: THREE.PCFShadowMap }}
        camera={{ fov: 32, near: 0.04, far: 60, position: [0, 0, 9.6] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#dcc7b0']} />
        <Loop />
        <Director high={high} />
        <Suspense fallback={null}>
          <Courtyard quality={quality} />
          <Showroom quality={quality} />
          <Cloth quality={quality} />
          <Weave quality={quality} />
          <Garments quality={quality} />
          <Flax quality={quality} />
          <PhotoRings quality={quality} />
          <Warm onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  )
}
