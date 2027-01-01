import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { addLeafShade, MAROON, WEAVE } from './shared'

const PITCH = 0.026
const RADIUS = 0.0118

/** A real thread, long enough to cross the patch, going over and under every neighbour. */
function threadGeometry(crossings: number, radial: number): THREE.BufferGeometry {
  const length = crossings * PITCH
  class Wave extends THREE.Curve<THREE.Vector3> {
    override getPoint(u: number, target = new THREE.Vector3()): THREE.Vector3 {
      const x = (u - 0.5) * length
      return target.set(x, 0, Math.cos((x / PITCH) * Math.PI) * RADIUS * 0.92)
    }
    override getPointAt(u: number, target?: THREE.Vector3): THREE.Vector3 {
      return this.getPoint(u, target)
    }
    override getTangentAt(u: number, target?: THREE.Vector3): THREE.Vector3 {
      return this.getTangent(u, target)
    }
  }
  return new THREE.TubeGeometry(new Wave(), crossings * (radial > 6 ? 4 : 3), RADIUS, radial)
}

function yarnMaterial(color: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: 'yarn', color, roughness: 0.9, transparent: true })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vYarn; varying float vId;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vId = float(gl_InstanceID);
        #else
          vId = 7.;
        #endif
        vYarn = uv;
        float thick = sin(position.x * 9. + vId * 2.4) * .5 + sin(position.x * 23. + vId * 5.1) * .35;
        transformed += normal * thick * .0016;
        transformed.y += sin(position.x * 6. + vId * 3.7) * .0016;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vYarn; varying float vId;\nfloat hy(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Twisted plies plus fine fibre streaks.
        float tw = vYarn.x * 420. + vYarn.y * 3.;
        float ply = abs(fract(tw) - .5) * 2.;
        vec2 fb = vec2(floor((vYarn.x * 420. + vYarn.y * 3.) * 9.), vId);
        float fibre = hy(fb);
        float tone = .8 + .3 * smoothstep(0., .55, ply) - .16 * fibre;
        diffuseColor.rgb *= tone * (.93 + .13 * hy(vec2(vId, 3.)));`,
      )
  }
  addLeafShade(m, 0.25)
  return m
}

export function Weave({ quality }: { quality: Quality }) {
  const group = useRef<THREE.Group>(null)
  const warp = useRef<THREE.InstancedMesh>(null)
  const weft = useRef<THREE.InstancedMesh>(null)
  const maroon = useRef<THREE.Mesh>(null)
  const cols = quality === 'high' ? 96 : 72
  const rows = 64 // rows / 2 + cols / 2 must stay even or the threads collide

  const res = useMemo(() => {
    const radial = quality === 'high' ? 9 : 5
    return {
      warp: threadGeometry(rows + 8, radial),
      weft: threadGeometry(cols + 8, radial),
      pale: yarnMaterial('#eadfc9'),
      dark: yarnMaterial('#d9c9ab'),
      maroon: yarnMaterial(MAROON),
    }
  }, [cols, rows, quality])

  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const one = new THREE.Vector3(1, 1, 1)
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)
    for (let i = 0; i < cols; i++) {
      // Shifting a thread by one pitch flips over/under, which makes plain weave.
      m.compose(new THREE.Vector3((i - cols / 2) * PITCH, (i % 2) * PITCH, 0), turn, one)
      warp.current?.setMatrixAt(i, m)
    }
    for (let j = 0; j < rows; j++) {
      // The middle row is left out: the maroon thread is woven into that gap.
      const hidden = j === rows / 2 ? 50 : 0
      m.compose(new THREE.Vector3(((j + 1) % 2) * PITCH, (j - rows / 2) * PITCH, hidden), q, one)
      weft.current?.setMatrixAt(j, m)
    }
    if (warp.current) warp.current.instanceMatrix.needsUpdate = true
    if (weft.current) weft.current.instanceMatrix.needsUpdate = true
  }, [cols, rows])

  useEffect(
    () => () => {
      Object.values(res).forEach((r) => r.dispose())
    },
    [res],
  )

  useFrame(() => {
    const t = story.t
    const a = smooth(1.06, 1.17, t) * (1 - smooth(1.7, 1.8, t))
    if (!group.current) return
    group.current.visible = a > 0.002
    res.pale.opacity = res.dark.opacity = res.maroon.opacity = a
    const total = res.weft.index?.count ?? 0
    const drawn = smooth(1.14, 1.55, t) * 0.5 + 0.28
    if (maroon.current) maroon.current.geometry.setDrawRange(0, Math.floor((total * Math.min(drawn, 1)) / 6) * 6)
  })

  const maroonGeometry = useMemo(() => res.weft.clone(), [res])
  useEffect(() => () => maroonGeometry.dispose(), [maroonGeometry])

  return (
    <group ref={group} position={WEAVE}>
      <instancedMesh key={`a${cols}`} ref={warp} args={[res.warp, res.dark, cols]} receiveShadow frustumCulled={false} renderOrder={3} />
      <instancedMesh key={`b${rows}`} ref={weft} args={[res.weft, res.pale, rows]} receiveShadow frustumCulled={false} renderOrder={3} />
      <mesh ref={maroon} geometry={maroonGeometry} material={res.maroon} position-x={((rows / 2 + 1) % 2) * PITCH} renderOrder={3} />
    </group>
  )
}
