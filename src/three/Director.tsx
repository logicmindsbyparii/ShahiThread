import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sampleKeys, story, type Key } from '../animations/story'
import { shared, SUN } from './shared'

// [t, camera xyz, look-at xyz]
const LANDSCAPE: readonly Key[] = [
  [0, 0, -0.1, 9.6, 0, -0.1, 0],
  [0.4, 0.25, 0, 8.6, 0.3, -0.05, 0],
  [1.0, 1.15, 0.25, 1.7, 1.25, 0.28, 0],
  [1.16, 1.2, 0.2, 0.85, 1.3, 0.3, 0],
  [1.35, 1.02, 0.1, 0.5, 1.28, 0.3, 0],
  [1.52, 1.5, 0.02, 0.42, 1.27, 0.27, 0],
  [1.68, 1.45, 0.25, 0.72, 1.3, 0.3, 0],
  [1.86, 0.7, 0.2, 2.4, 0.5, 0.0, -1],
  [2.05, 0.1, -0.08, 5.9, 0.0, -0.17, -1.6],
  [2.16, 0, -0.08, 5.9, 0, -0.17, -1.6],
  [2.3, 0.5, 0.02, 5.55, 0.3, -0.18, -1.6],
  [2.42, 0.1, -0.08, 5.9, 0.05, -0.17, -1.6],
  [2.56, -0.1, -0.08, 5.9, 0, -0.17, -1.6],
  [2.7, 0.5, 0.02, 5.55, 0.3, -0.18, -1.6],
  [2.86, 0, -0.08, 5.9, 0, -0.17, -1.6],
  [3.1, -0.2, 0, 5.2, 0.1, -0.45, -1.6],
  [3.4, 0.45, 0.05, 4.9, 0.25, -0.45, -1.6],
  [3.78, 0.1, 0.05, 4.8, 0.3, -0.45, -1.6],
  [4.05, 0.1, 0.05, 4.8, 0.3, -0.45, -1.6],
  [4.25, -0.9, 0.5, 10.6, 0.1, 0, 0],
  [5.0, -0.9, 0.5, 10.6, 0.1, 0, 0],
  [5.6, 0, 0, 9.4, 0, 0, 0],
  [6.0, 0, 0, 9.4, 0, 0, 0],
]

// Upright screens: subjects sit centred in the upper half and text goes below.
const PORTRAIT: readonly Key[] = [
  [0, 1.75, -0.7, 15.2, 1.75, -1.22, 0],
  [0.4, 1.7, -0.4, 13, 1.7, -0.95, 0],
  [1.0, 1.35, 0.25, 1.9, 1.35, 0.2, 0],
  [1.16, 1.3, 0.2, 0.95, 1.35, 0.26, 0],
  [1.35, 1.2, 0.1, 0.55, 1.35, 0.26, 0],
  [1.52, 1.5, 0.02, 0.48, 1.33, 0.22, 0],
  [1.68, 1.45, 0.25, 0.8, 1.35, 0.26, 0],
  [1.86, 1.1, 0.2, 2.6, 1.05, 0.0, -1],
  [2.05, 1.06, -0.08, 9.6, 1.06, -0.8, -1.6],
  [2.16, 1.06, -0.08, 9.5, 1.06, -0.8, -1.6],
  [2.3, 1.3, 0, 9.1, 1.1, -0.8, -1.6],
  [2.42, 1.06, -0.08, 9.5, 1.06, -0.8, -1.6],
  [2.56, 0.9, -0.08, 9.5, 1.06, -0.8, -1.6],
  [2.7, 1.3, 0, 9.1, 1.1, -0.8, -1.6],
  [2.86, 1.06, -0.08, 9.4, 1.0, -0.8, -1.6],
  [3.1, 0.5, 0, 8.4, 0.6, -0.9, -1.6],
  [3.4, 0.9, 0, 8.4, 0.6, -0.9, -1.6],
  [3.78, 0.5, 0, 8.2, 0.5, -0.9, -1.6],
  [4.05, 0.5, 0, 8.2, 0.5, -0.9, -1.6],
  [4.25, 1.3, -0.4, 16, 1.75, -1.25, 0],
  [5.0, 1.3, -0.4, 16, 1.75, -1.25, 0],
  [5.6, 1.75, -0.6, 14.6, 1.75, -1.35, 0],
  [6.0, 1.75, -0.6, 14.6, 1.75, -1.35, 0],
]

export function Director({ high }: { high: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const frame = useRef(0)
  const wasCasting = useRef(false)
  const arrival = useRef(0)
  const out = useRef<number[]>([])
  const look = useRef(new THREE.Vector3())
  const gl = useThree((s) => s.gl)

  const scene = useThree((s) => s.scene)
  if (import.meta.env.DEV) Object.assign(window, { __three: { scene, gl, story } })
  useFrame(({ camera, size }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    if (!story.reduced) story.time += dt
    shared.uTime.value = story.time

    // Only the home stage and the hanging cloth cast shadows, and they move slowly.
    frame.current++
    const casting = story.t < 1.12 || (story.t > 1.7 && story.t < 2.3)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = (casting && frame.current % 4 === 0) || casting !== wasCasting.current
    wasCasting.current = casting

    const jump = story.reduced || Math.abs(story.target - story.t) > 1.2
    const before = story.t
    story.t = jump ? story.target : THREE.MathUtils.damp(story.t, story.target, 11, dt)
    if (story.reduced && before !== story.t) {
      gl.domElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' })
    }
    story.pointer.x = THREE.MathUtils.damp(story.pointer.x, story.pointerTarget.x, 3, dt)
    story.pointer.y = THREE.MathUtils.damp(story.pointer.y, story.pointerTarget.y, 3, dt)

    const v = sampleKeys(size.width / size.height < 0.95 ? PORTRAIT : LANDSCAPE, story.t, out.current)
    camera.position.set(v[0]!, v[1]!, v[2]!)
    look.current.set(v[3]!, v[4]!, v[5]!)
    const reach = camera.position.distanceTo(look.current) * (story.reduced ? 0 : 0.03 - 0.008 * Math.min(1, story.t))
    camera.position.x += story.pointer.x * reach
    camera.position.y += story.pointer.y * reach * 0.6
    // The camera glides in from the side when the page opens.
    if (story.started) arrival.current = Math.min(1, arrival.current + dt / 2.8)
    const away = story.reduced || story.t > 0.5 ? 0 : Math.pow(1 - arrival.current, 3)
    camera.position.x += away * 1.3
    camera.position.y += away * 0.35
    camera.position.z -= away * 1.6
    camera.lookAt(look.current)

    if (sun.current) {
      const x = look.current.x
      sun.current.position.set(x + SUN.x, SUN.y, SUN.z - 2)
      sun.current.target.position.set(x, 0, -2)
      sun.current.target.updateMatrixWorld()
    }
  }, -10)

  return (
    <>
      <hemisphereLight args={['#fdf8f0', '#d8c0a0', 1.8]} />
      <directionalLight
        ref={sun}
        color="#fff0da"
        intensity={1.95}
        castShadow
        shadow-mapSize={high ? [1536, 1536] : [768, 768]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
      >
        <orthographicCamera attach="shadow-camera" args={[-8, 8, 7, -7, 0.5, 24]} />
      </directionalLight>
    </>
  )
}
