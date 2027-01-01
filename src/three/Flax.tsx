import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { FLAX, FLOOR_Y, MAROON, shared, SUN } from './shared'

/**
 * One set of strands, four lives. Each strand knows where it sits as a stem,
 * a loose fibre, part of a twisted yarn and a thread in the cloth,
 * and the vertex shader moves it between them.
 */
const STRANDS = /* glsl */ `
  uniform float uTime, uStage, uHalf, uGrow;
  attribute float aId;
  attribute vec4 aRnd;
  varying vec3 vN; varying vec3 vP; varying float vU; varying float vShahi; varying vec4 vRnd; varying vec3 vW;
  const float PI = 3.14159265;

  vec3 stem(float u) {
    float tall = 2.15 + aRnd.y * 1.0;
    float lean = (aRnd.z - .5) * .7;
    float sway = sin(uTime * .9 + aRnd.x * 5. + aRnd.w * 2.) * .1 + sin(uTime * 1.7 + aRnd.w * 6.) * .03;
    float bend = u * u;
    return vec3((aRnd.x - .5) * 7.4 + (lean + sway) * bend, ${FLOOR_Y.toFixed(1)} + u * tall * uGrow, (aRnd.w - .5) * 1.5 + (aRnd.y - .5) * .35 * bend);
  }
  vec3 fibre(float u) {
    float x = (u - .5) * (6.2 + aRnd.w * 1.6);
    float y = (aRnd.y + aRnd.z - 1.) * .95;
    float loose = .5 + .5 * abs(u - .5) * 2.;
    y += sin(x * 1.1 + aRnd.x * 6.28 + uTime * .5) * .17 * loose + sin(x * 2.7 + aRnd.w * 9.) * .05;
    return vec3(x, y, (aRnd.x - .5) * .9 + sin(x * .9 + aRnd.z * 6.28 + uTime * .4) * .14 * loose);
  }
  vec3 yarn(float u) {
    float x = (u - .5) * 8.6;
    float ply = floor(aRnd.x * 3.);
    float pa = x * 2.6 + ply * 2.0944 + uTime * .25;
    float ra = x * 7.5 + aRnd.y * 6.28 + uTime * .25;
    float r = .125 * sqrt(aRnd.z);
    return vec3(x, sin(pa) * .135 + sin(ra) * r + sin(x * .55) * .1, cos(pa) * .135 + cos(ra) * r);
  }
  vec3 cloth(float u) {
    float n = floor(aId * .5 + .01);
    float vertical = mod(aId, 2.);
    float k = n - (uHalf - 1.) * .5;
    float W = 4.6, H = 3.0;
    float px = W / uHalf, py = H / uHalf;
    vec3 p;
    if (vertical > .5) { float y = (u - .5) * (H + .25); p = vec3(k * px, y, -cos((y / py + (uHalf - 1.) * .5 + n) * PI) * .019); }
    else { float x = (u - .5) * (W + .35); p = vec3(x, k * py, cos((x / px + (uHalf - 1.) * .5 + n) * PI) * .019); }
    p.z += sin(p.x * 1.3 + uTime * .7) * .09 + sin(p.y * 1.1 + p.x * .5 + uTime * .5) * .07;
    return p;
  }
  float part(float s) { return smoothstep(0., 1., clamp((uStage - s) * 1.45 - aRnd.w * .45, 0., 1.)); }
  vec3 centre(float u) {
    vec3 p = mix(stem(u), fibre(u), part(0.));
    p = mix(p, yarn(u), part(1.));
    return mix(p, cloth(u), part(2.));
  }`

const VERTEX = /* glsl */ `
  ${STRANDS}
  void main() {
    float u = position.x;
    vec3 c = centre(u);
    vec3 t = normalize(centre(u + .003) - centre(u - .003));
    vec3 ref = abs(t.y) > .9 ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
    vec3 b = normalize(cross(t, ref));
    vec3 n = cross(b, t);
    float r = mix(mix(mix(.013 * (1.25 - u * .75), .0075, part(0.)), .0135, part(1.)), .0195, part(2.));
    r *= .88 + .24 * sin(u * 30. + aRnd.x * 20.) * part(2.) * .5 + .12 * aRnd.y;
    vShahi = step(abs(aId - uHalf - .5), .6); // the two strands that end up mid-cloth
    r *= 1. + vShahi * .35 * (1. - part(2.));
    vec3 dir = b * position.y + n * position.z;
    vec4 world = modelMatrix * vec4(c + dir * r, 1.);
    vN = mat3(modelMatrix) * dir; vP = c; vU = u; vRnd = aRnd; vW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`

const FRAGMENT = /* glsl */ `
  uniform float uStage, uOpacity; uniform vec3 uSun, uMaroon;
  varying vec3 vN; varying vec3 vP; varying float vU; varying float vShahi; varying vec4 vRnd; varying vec3 vW;
  void main() {
    vec3 stem = mix(vec3(.30, .33, .10), vec3(.50, .47, .19), vU * .8 + vRnd.y * .25);
    vec3 fibre = mix(vec3(.66, .50, .27), vec3(.80, .66, .42), vRnd.y);
    vec3 yarn = mix(vec3(.66, .53, .34), vec3(.80, .69, .50), vRnd.w);
    vec3 cloth = mix(vec3(.74, .65, .50), vec3(.88, .78, .67), vRnd.w);
    vec3 c = mix(stem, fibre, smoothstep(.15, .9, uStage));
    c = mix(c, yarn, smoothstep(1.1, 1.9, uStage));
    c = mix(c, cloth, smoothstep(2.1, 2.9, uStage));
    c = mix(c, uMaroon * 1.25, vShahi * smoothstep(.1, .7, uStage));
    vec3 N = normalize(vN), L = normalize(uSun), V = normalize(cameraPosition - vW);
    float d = max(dot(N, L), 0.);
    float sky = .5 + .5 * N.y;
    float gloss = pow(max(dot(N, normalize(L + V)), 0.), 24.) * .13;
    vec3 col = c * (vec3(.47, .40, .33) + vec3(.16) * sky + vec3(.62, .56, .46) * d) + gloss;
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }`

const FLOWER_VERTEX = /* glsl */ `
  ${STRANDS}
  varying vec2 vF;
  void main() {
    vF = position.xy;
    vec3 c = centre(1.);
    float s = (.075 + aRnd.z * .045) * smoothstep(.55, 1., uGrow) * (1. - smoothstep(.0, .4, uStage)) * step(.25, aRnd.y);
    float a = aRnd.x * 6.28;
    vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
    vec3 face = normalize(vec3((aRnd.z - .5) * 1.1, .35 + aRnd.w * .4, 1.));
    vec3 right = normalize(cross(vec3(0., 1., 0.), face));
    vec3 up = cross(face, right);
    vRnd = aRnd; vU = 1.; vN = face; vP = c; vShahi = 0.;
    vec4 world = modelMatrix * vec4(c + (right * q.x + up * q.y + face * dot(q, q) * .35) * s, 1.);
    vW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`

const FLOWER_FRAGMENT = /* glsl */ `
  varying vec2 vF; varying vec4 vRnd;
  void main() {
    float r = length(vF);
    vec3 petal = mix(vec3(.17, .24, .56), vec3(.36, .44, .74), smoothstep(.1, .95, r) * .7 + vRnd.w * .3);
    vec3 c = mix(vec3(.86, .72, .34), petal, smoothstep(.1, .2, r));
    c *= .82 + .18 * cos(atan(vF.y, vF.x) * 25.) * smoothstep(.2, .6, r);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`

function strandGeometry(segments: number, radial: number, half: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry()
  const pos: number[] = []
  const index: number[] = []
  for (let i = 0; i <= segments; i++)
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      pos.push(i / segments, Math.cos(a), Math.sin(a))
      if (i < segments && j < radial) {
        const p = i * (radial + 1) + j
        const q = p + radial + 1
        index.push(p, q, p + 1, q, q + 1, p + 1)
      }
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  addStrandAttributes(g, half * 2)
  return g
}

function addStrandAttributes(g: THREE.InstancedBufferGeometry, count: number): void {
  let seed = 97
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const ids = new Float32Array(count)
  const values = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    ids[i] = i
    values.set([rnd(), rnd(), rnd(), rnd()], i * 4)
  }
  g.instanceCount = count
  g.setAttribute('aId', new THREE.InstancedBufferAttribute(ids, 1))
  g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(values, 4))
}

function flowerGeometry(count: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry()
  const pos = [0, 0, 0]
  const index: number[] = []
  const n = 50
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = 0.5 + 0.5 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.55)
    pos.push(Math.cos(a) * r, Math.sin(a) * r, 0)
    if (i < n) index.push(0, i + 1, i + 2)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  addStrandAttributes(g, count)
  return g
}

export function Flax({ quality }: { quality: Quality }) {
  const group = useRef<THREE.Group>(null)
  const half = quality === 'high' ? 78 : 56
  const res = useMemo(() => {
    const uniforms = {
      uTime: shared.uTime,
      uStage: { value: 0 },
      uHalf: { value: half },
      uGrow: { value: 0 },
      uOpacity: { value: 1 },
      uSun: { value: SUN.clone() },
      uMaroon: { value: new THREE.Color(MAROON) },
    }
    return {
      uniforms,
      strands: strandGeometry(quality === 'high' ? half * 4 : half * 3, quality === 'high' ? 6 : 4, half),
      flowers: flowerGeometry(half * 2),
      strandMaterial: new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }),
      flowerMaterial: new THREE.ShaderMaterial({ uniforms, vertexShader: FLOWER_VERTEX, fragmentShader: FLOWER_FRAGMENT, side: THREE.DoubleSide }),
    }
  }, [half, quality])

  useEffect(
    () => () => {
      res.strands.dispose()
      res.flowers.dispose()
      res.strandMaterial.dispose()
      res.flowerMaterial.dispose()
    },
    [res],
  )

  useFrame(() => {
    const t = story.t
    if (group.current) group.current.visible = t > 2.86 && t < 4.15
    res.uniforms.uGrow.value = smooth(2.86, 3.1, t)
    res.uniforms.uStage.value = smooth(3.13, 3.28, t) + smooth(3.34, 3.49, t) + smooth(3.55, 3.71, t)
  })

  return (
    <group ref={group} position={FLAX}>
      <mesh geometry={res.strands} material={res.strandMaterial} frustumCulled={false} />
      <mesh geometry={res.flowers} material={res.flowerMaterial} frustumCulled={false} />
    </group>
  )
}
