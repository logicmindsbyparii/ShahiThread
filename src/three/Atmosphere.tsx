import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import { wind } from './wind'

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Specks of linen dust catching the sun, and the slanting light they float in. */
export function Atmosphere({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null)
  const shafts = useRef<THREE.Group>(null)
  const made = useMemo(() => {
    const speck = canvasTexture(32, 32, (c) => {
      const g = c.createRadialGradient(16, 16, 0, 16, 16, 16)
      g.addColorStop(0, 'rgba(255,250,235,1)')
      g.addColorStop(0.35, 'rgba(255,240,205,.65)')
      g.addColorStop(1, 'rgba(255,235,190,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 32, 32)
    })
    const beam = canvasTexture(64, 128, (c) => {
      const image = c.createImageData(64, 128)
      for (let y = 0; y < 128; y++)
        for (let x = 0; x < 64; x++) {
          const across = Math.sin((Math.PI * (x + 0.5)) / 64) ** 2
          const along = Math.sin((Math.PI * (y + 0.5)) / 128) ** 1.2
          image.data.set([255, 222, 180, 255 * across * along], (y * 64 + x) * 4)
        }
      c.putImageData(image, 0, 0)
    })
    let seed = 97
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const seeds = Array.from({ length: count }, () => [random(), random(), random(), random()] as const)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    return { speck, beam, seeds, geometry }
  }, [count])
  useEffect(
    () => () => {
      made.speck.dispose()
      made.beam.dispose()
      made.geometry.dispose()
    },
    [made],
  )

  useFrame(() => {
    if (!points.current?.parent?.visible) return
    const p = made.geometry.getAttribute('position') as THREE.BufferAttribute
    made.seeds.forEach(([a, b, c, d], i) => {
      const rise = (b + story.time * (0.012 + 0.016 * c)) % 1
      const swirl = story.time * (0.25 + 0.3 * d) + a * 30
      p.setXYZ(i, -3.6 + ((((a + wind.carried * (0.6 + c)) % 1) + 1) % 1) * 7.2 + Math.sin(swirl) * 0.3, -1.8 + rise * 4.2, -1.5 + d * 6 + Math.cos(swirl) * 0.3)
    })
    p.needsUpdate = true
    shafts.current?.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
      mesh.material.opacity = (0.19 + 0.07 * Math.sin(story.time * 0.45 + i * 2.1)) * (1 - smooth(0.3, 0.55, story.t) * (story.t < 4.2 ? 1 : 0))
    })
  })

  return (
    <>
      <points ref={points} geometry={made.geometry} frustumCulled={false} renderOrder={30}>
        <pointsMaterial map={made.speck} size={0.075} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} />
      </points>
      <group ref={shafts} position={[-0.6, 0.9, -1.2]} rotation-z={-0.55}>
        {[[-1.7, 0.7], [-0.3, 1.15], [1.5, 0.55]].map(([x, width]) => (
          <mesh key={x} position-x={x} renderOrder={1}>
            <planeGeometry args={[width, 7.5]} />
            <meshBasicMaterial map={made.beam} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.3} />
          </mesh>
        ))}
      </group>
    </>
  )
}
