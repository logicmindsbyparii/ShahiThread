import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { rings as prints } from './rings'
import { shared } from './shared'

/** Two rings of eight prints, one above the other. */
const COUNT = 16
const PER_TURN = 8
/** Seconds between turns, and how long a turn takes. */
const EVERY = 3
const GLIDE = 1.5

// Colours are written straight to the screen, so they are plain sRGB.
const VERTEX = /* glsl */ `
  uniform float uTime, uFlow, uGust, uHot, uLift;
  attribute float aIndex;
  varying vec2 vUv;
  varying float vTile, vFold, vDepth;
  varying vec3 vNormalW, vView;
  void main() {
    // The rings turn opposite ways, one print at a time, so the columns always line up again.
    float ring = floor(aIndex / 8.);
    float a = (mod(aIndex, 8.) + uFlow * (ring < .5 ? 1. : -1.)) * ${((Math.PI * 2) / PER_TURN).toFixed(5)};
    float w = 1.32, h = 1.65, r = 1.84;
    // Each print hangs from its top edge, so it moves most at the free hem.
    float loose = pow(1. - uv.y, 1.3);
    float p1 = uTime * 1.7 + aIndex * 2.1 + position.x * 5. - uv.y * 3.;
    float p2 = uTime * 2.6 + aIndex * 1.3 - position.x * 9. + uv.y * 5.;
    float amp = (.035 + uGust * .09) * loose;
    float wave = sin(p1) * amp + sin(p2) * amp * .4;
    vFold = cos(p1) * amp * 5. - cos(p2) * amp * 3.6;
    float b = a + position.x * w / r;
    // The print being pointed at comes forward.
    float reach = r + wave + uGust * loose * .1 + uLift * .2 * (1. - step(.5, abs(aIndex - uHot)));
    vec3 p = vec3(sin(b) * reach, (.5 - ring) * 1.76 + position.y * h, cos(b) * reach);
    vNormalW = normalize(mat3(modelMatrix) * vec3(sin(b) - cos(b) * vFold * .5, 0., cos(b) + sin(b) * vFold * .5));
    vec4 world = modelMatrix * vec4(p, 1.);
    vView = normalize(cameraPosition - world.xyz);
    vDepth = cos(b);
    vUv = uv;
    vTile = mod(aIndex + ring * 3., 8.);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying float vTile, vFold, vDepth;
  varying vec3 vNormalW, vView;
  void main() {
    vec2 t = mix(vec2(.006), vec2(.994), vUv);
    float column = mod(vTile, 4.), row = 1. - floor(vTile / 4. + .01);
    vec3 c = texture2D(uMap, vec2((t.x + column) * .25, (t.y + row) * .5)).rgb;
    vec3 n = normalize(vNormalW);
    float facing = dot(n, normalize(vView));
    // The reverse of the cloth shows the print only faintly, as real linen does.
    if (!gl_FrontFacing) { c = mix(c, vec3(.90, .83, .72), .68); n = -n; facing = -facing; }
    float light = .80 + .26 * max(dot(n, normalize(vec3(-.45, .35, .85))), 0.);
    c *= light;
    // Sheen where a fold turns to the light.
    c += vec3(1., .93, .82) * pow(max(dot(reflect(-normalize(vec3(-.45, .5, .75)), n), normalize(vView)), 0.), 14.) * .13;
    // Threads, only where they are wide enough to draw cleanly.
    vec2 k = vUv * vec2(150., 188.);
    float clear = 1. - smoothstep(.25, .6, max(fwidth(k.x), fwidth(k.y)));
    c *= 1. + clear * .07 * (sin(k.x * 6.2832) * .5 + sin(k.y * 6.2832) * .5);
    // Stitched hem.
    vec2 e = min(vUv, 1. - vUv) * vec2(1.32, 1.65);
    float edge = min(e.x, e.y);
    c *= 1. - .16 * (1. - smoothstep(.0, .012, edge));
    // Prints at the back sink into the room.
    c = mix(c, vec3(.905, .838, .745), smoothstep(.2, -.5, vDepth) * .72);
    gl_FragColor = vec4(c, 1.);
  }`

const ROOM_VERTEX = /* glsl */ `
  varying vec4 vClip;
  void main() { vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = vClip; }`

const ROOM_FRAGMENT = /* glsl */ `
  uniform vec2 uCentre;
  uniform float uAspect;
  varying vec4 vClip;
  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 p = vClip.xy / vClip.w;
    float r = length((p - uCentre) * vec2(uAspect, 1.) * .62);
    vec3 c = mix(vec3(.985, .955, .905), vec3(.905, .835, .735), smoothstep(.1, 1.5, r));
    gl_FragColor = vec4(c + (h21(gl_FragCoord.xy) - .5) * .01, 1.);
  }`

/** The closing scene: campaign prints on linen, in two rings that turn by themselves. */
export function PhotoRings({ quality }: { quality: Quality }) {
  const high = quality === 'high'
  const root = useRef<THREE.Group>(null)
  const rings = useRef<THREE.Group>(null)
  const last = useRef(0)
  const clock = useRef(0)
  const map = useTexture(high ? '/images/posters.webp' : '/images/posters-small.webp')

  const made = useMemo(() => {
    map.anisotropy = 8
    const uniforms = { uMap: { value: map }, uTime: shared.uTime, uFlow: { value: 0 }, uGust: { value: 0 }, uHot: { value: -1 }, uLift: { value: 0 } }
    const room = { uCentre: { value: new THREE.Vector2() }, uAspect: { value: 1 } }
    const sheet = new THREE.PlaneGeometry(1, 1, high ? 28 : 18, high ? 28 : 18)
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.index = sheet.index
    geometry.setAttribute('position', sheet.getAttribute('position'))
    geometry.setAttribute('uv', sheet.getAttribute('uv'))
    geometry.setAttribute('aIndex', new THREE.InstancedBufferAttribute(Float32Array.from({ length: COUNT }, (_, i) => i), 1))
    geometry.instanceCount = COUNT
    return {
      uniforms,
      room,
      geometry,
      material: new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide }),
      wall: new THREE.ShaderMaterial({ uniforms: room, vertexShader: ROOM_VERTEX, fragmentShader: ROOM_FRAGMENT, depthWrite: false }),
    }
  }, [map, high])

  useEffect(
    () => () => {
      made.geometry.dispose()
      made.material.dispose()
      made.wall.dispose()
    },
    [made],
  )

  // Finds the print under a screen point from the four corners of each one facing you, a little generous so a tap in the gap still counts.
  const { camera, size: view } = useThree()
  useEffect(() => {
    const corner = new THREE.Vector3()
    prints.pick = (x, y) => {
      const group = rings.current
      if (!group || !root.current?.visible) return -1
      let best = -1
      let nearest = 0.3
      for (let i = 0; i < COUNT; i++) {
        const low = i >= PER_TURN
        const a = (((i % PER_TURN) + made.uniforms.uFlow.value * (low ? -1 : 1)) * Math.PI * 2) / PER_TURN
        if (Math.cos(a) < nearest) continue
        const middle = low ? -0.88 : 0.88
        const at = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
          const b = a + (sx! * 0.73) / 1.84
          group.localToWorld(corner.set(Math.sin(b) * 1.84, middle + sy! * 0.89, Math.cos(b) * 1.84)).project(camera)
          return [(corner.x * 0.5 + 0.5) * view.width, (0.5 - corner.y * 0.5) * view.height] as const
        })
        const inside = at.every(([px, py], k) => {
          const [qx, qy] = at[(k + 1) % 4]!
          return (qx - px) * (y - py) - (qy - py) * (x - px) >= 0
        })
        if (inside) {
          best = i
          nearest = Math.cos(a)
        }
      }
      return best
    }
    return () => {
      prints.pick = () => -1
    }
  }, [camera, view, made])

  useFrame(({ size }, delta) => {
    if (!root.current || !rings.current) return
    const shown = story.t > 4.2
    root.current.visible = shown
    if (!shown) {
      last.current = story.t
      return
    }
    const dt = Math.min(delta, 0.05)
    const aspect = size.width / size.height
    const tall = aspect < 0.95
    const middle = tall ? 1.75 : Math.min(2.55, aspect * 1.2)
    const u = made.uniforms
    // It turns by itself, resting with a print square to the front; scrolling lifts the cloth.
    const moved = story.t - last.current
    last.current = story.t
    if (!story.reduced) {
      // It waits at the next rest while a print is being pointed at.
      if (prints.hot < 0 || clock.current % EVERY < GLIDE) clock.current += dt
      const step = Math.floor(clock.current / EVERY)
      const x = Math.min(1, (clock.current - step * EVERY) / GLIDE)
      u.uFlow.value = (step + x * x * x * (x * (x * 6 - 15) + 10)) % PER_TURN
      const push = Math.min(1, Math.abs(moved / Math.max(dt, 0.001)) * 0.8)
      u.uGust.value = THREE.MathUtils.damp(u.uGust.value, push, push > u.uGust.value ? 6 : 1.6, dt)
    }
    if (prints.hot >= 0) u.uHot.value = prints.hot
    u.uLift.value = THREE.MathUtils.damp(u.uLift.value, prints.hot >= 0 ? 1 : 0, 9, dt)
    rings.current.position.set(middle, tall ? -0.4 : -0.24, 0)
    rings.current.scale.setScalar(tall ? Math.min(1.17, aspect * 2.15) : Math.min(1.03, aspect * 0.56))
    rings.current.rotation.set(-story.pointer.y * 0.06, story.pointer.x * 0.22 - (tall ? 0 : Math.atan2(middle, 9.4)), 0)
    made.room.uCentre.value.set(tall ? 0 : 0.42, tall ? 0.3 : 0)
    made.room.uAspect.value = aspect
  })

  return (
    <group ref={root} visible={false}>
      <mesh material={made.wall} position={[0, 0, -39]} renderOrder={-3}><planeGeometry args={[150, 90]} /></mesh>
      <group ref={rings}>
        <mesh geometry={made.geometry} material={made.material} frustumCulled={false} />
      </group>
    </group>
  )
}
