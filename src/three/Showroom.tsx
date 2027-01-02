import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import { Atmosphere } from './Atmosphere'
import type { Quality } from '../hooks/useDevice'
import { garmentSize } from './cutout'
import { makeMaterial } from './Garments'
import { FLOOR_Y, STAGE, stageX } from './shared'
import { angleAt, outfits, turntable } from './turntable'

/** Measured on the photos, as fractions of the cut-out: where the trailing leg begins, how far its shoe hangs above the floor, and the middle of each shoe. */
const FEET = {
  woman: { split: [0.54, 0.74], lift: 0.032, shoes: [0.37, 0.87] },
  man: { split: [0.46, 0.66], lift: 0.04, shoes: [0.29, 0.77] },
} as const

/** Soft dark patch where a shoe touches the floor. */
function contactTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 32)
  g.addColorStop(0, 'rgba(58,32,20,.75)')
  g.addColorStop(0.45, 'rgba(58,32,20,.38)')
  g.addColorStop(1, 'rgba(58,32,20,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

/** Six outfits standing in a ring on the floor, which slowly turns. Each one faces you as it comes round. */
export function Showroom({ quality }: { quality: Quality }) {
  const [woman, womanDepth, man, manDepth] = useTexture(['/images/woman.webp', '/images/woman-depth.webp', '/images/man.webp', '/images/man-depth.webp'])
  const root = useRef<THREE.Group>(null)
  const grow = useRef(0)

  const lifts = useRef(outfits.map(() => 0))
  const swing = useRef(0)
  const lastAt = useRef(0)
  const corner = useMemo(() => new THREE.Vector3(), [])

  const shade = useMemo(contactTexture, [])
  useEffect(() => () => shade.dispose(), [shade])

  const pieces = useMemo(
    () =>
      outfits.map((o) => {
        const [w, h] = garmentSize(o.look)
        const far = { value: 0 }
        const material = makeMaterial(o.look === 'woman' ? woman! : man!, o.look === 'woman' ? womanDepth! : manDepth!, { value: new THREE.Color(o.hex ?? '#6a1c1e') }, { value: o.hex ? 1 : 0 }, far, new THREE.Vector3(...FEET[o.look].split, FEET[o.look].lift * h))
        const geometry = quality === 'high' ? new THREE.PlaneGeometry(w, h, 30, 84) : new THREE.PlaneGeometry(w, h, 20, 56)
        const contact = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
        return { material, geometry, far, w, h, contact, shoes: FEET[o.look].shoes }
      }),
    [woman, womanDepth, man, manDepth, quality, shade],
  )
  useEffect(
    () => () =>
      pieces.forEach((p) => {
        p.material.dispose()
        p.contact.dispose()
        p.geometry.dispose()
      }),
    [pieces],
  )

  useFrame(({ size, camera }, delta) => {
    if (!root.current) return
    const t = story.t
    const shown = story.started && t < 0.86
    root.current.visible = shown
    if (!shown) return
    const dt = Math.min(delta, 0.05)
    grow.current = story.reduced ? 1 : Math.min(1, grow.current + dt / 2.6)
    const tall = size.width / size.height < 0.95
    turntable.update(dt, !story.reduced && grow.current >= 1 && t < 0.12, story.reduced)
    // The opening spin, then scroll brings two more outfits round.
    const settle = 1 - Math.pow(1 - grow.current, 3)
    const at = turntable.at + smooth(0.1, 0.56, t) * 2 - (1 - settle) * 3.2
    root.current.position.set(stageX(size.width / size.height), 0, tall ? -1.5 : -2.1)
    const radius = tall ? 1.3 : 2.5
    // Keep the ring square to the camera, so the back outfits stand in the gaps and not behind another one.
    const facing = Math.atan2(camera.position.x - root.current.position.x, camera.position.z - root.current.position.z)
    // Clothes swing behind the turn of the ring, then settle.
    const speed = THREE.MathUtils.clamp((at - lastAt.current) / Math.max(dt, 0.001), -3, 3)
    lastAt.current = at
    swing.current = THREE.MathUtils.damp(swing.current, story.reduced ? 0 : speed, 5, dt)
    root.current.children.forEach((child, i) => {
      const piece = pieces[i]
      if (!piece) return
      const angle = angleAt(i - at)
      const near = Math.cos(angle) * 0.5 + 0.5
      const up = smooth(0, 1, Math.min(1, Math.max(0, grow.current * 2.2 - i * 0.16)))
      const scale = STAGE.scale * (0.84 + 0.15 * Math.pow(near, 4)) * (0.55 + 0.45 * up)
      // The one being pointed at steps forward.
      const lift = (lifts.current[i] = THREE.MathUtils.damp(lifts.current[i] || 0, turntable.hover === i ? 1 : 0, 7, dt))
      const reach = radius + lift * 0.32
      child.scale.setScalar(scale * (1 + lift * 0.045))
      child.position.set(Math.sin(angle + facing) * radius + Math.sin(facing) * (reach - radius), FLOOR_Y + (piece.h * scale * (1 + lift * 0.045)) / 2 - 0.04 - (1 - up) * 0.5, Math.cos(angle + facing) * radius + Math.cos(facing) * (reach - radius))
      child.rotation.y = facing * 0.8 + Math.sin(angle) * 0.14 + story.pointer.x * (0.08 + 0.22 * lift) - swing.current * 0.16
      child.rotation.z = swing.current * 0.022
      piece.far.value = (1 - near) * 0.12
      // A narrow screen has no gaps to show the back ones in.
      const seen = up * (tall ? smooth(0.16, 0.42, near) : 1)
      piece.material.opacity = seen
      piece.contact.opacity = seen
      child.visible = seen > 0.01
      const spot = turntable.spots[i]!
      corner.copy(child.position).add(root.current!.position).project(camera)
      spot.x = (corner.x * 0.5 + 0.5) * size.width
      const middle = (0.5 - corner.y * 0.5) * size.height
      corner.copy(child.position).add(root.current!.position)
      corner.y += (piece.h * scale) / 2
      corner.project(camera)
      spot.top = (0.5 - corner.y * 0.5) * size.height
      spot.bottom = middle * 2 - spot.top
      spot.half = ((spot.bottom - spot.top) * piece.w * 0.45) / piece.h
      spot.near = seen > 0.5 ? near : 0
      const gap = (((i - at) % outfits.length) + outfits.length * 1.5) % outfits.length
      spot.turn = Math.round(gap - outfits.length / 2)
      // Draw back to front so soft edges blend correctly.
      child.renderOrder = 2 + Math.round(near * 20)
    })
  }, -5)

  return (
    <group ref={root}>
      {pieces.map((p, i) => (
        <mesh key={i} geometry={p.geometry} material={p.material} castShadow frustumCulled={false}>
          {p.shoes.map((x) => (
            <mesh key={x} position={[(x - 0.5) * p.w, -p.h / 2 + 0.045, 0.06]} rotation-x={-Math.PI / 2} material={p.contact} renderOrder={1}>
              <planeGeometry args={[0.5, 0.42]} />
            </mesh>
          ))}
        </mesh>
      ))}
      <Atmosphere count={quality === 'high' ? 110 : 50} />
    </group>
  )
}
