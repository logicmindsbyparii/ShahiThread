import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { addLeafShade, CLOTH, shared } from './shared'

const DISPLACE = /* glsl */ `
  uniform float uTime, uWind, uDrape, uSweep;
  uniform vec2 uPointer;
  vec3 clothAt(vec2 uv) {
    float down = 1.0 - uv.y;
    float w = ${CLOTH.w.toFixed(2)}, h = ${CLOTH.h.toFixed(2)};
    float x = (uv.x - 0.5) * w;
    float y = -down * h;
    float hang = smoothstep(0.0, 0.25, down) * (0.35 + 0.65 * down);
    // Heavy hanging folds: broad, uneven, slightly fanned toward the hem.
    float f = x * (2.5 - 0.35 * down);
    float fold = sin(f * 1.55 + 0.6 * sin(f * 0.7)) * 0.55 + sin(f * 3.1 + 1.7) * 0.22 + sin(f * 5.3 + down * 1.4) * 0.08;
    float z = fold * (0.08 + 0.2 * hang) * uDrape;
    // Wind travels across the sheet in slow gusts.
    float gust = 0.65 + 0.35 * sin(uTime * 0.37) * sin(uTime * 0.21 + 1.0);
    float wave = sin(x * 1.15 - uTime * 1.25 + down * 1.6) * 0.5 + sin(x * 2.4 - uTime * 1.9 + down * 2.7) * 0.22 + sin(x * 0.6 + uTime * 0.7) * 0.35;
    z += wave * hang * hang * 0.62 * uWind * gust;
    x += sin(uTime * 0.8 + down * 2.2) * 0.07 * hang * uWind;
    y += abs(wave) * hang * 0.07 * uWind;
    // The pointer presses a soft dent into the cloth.
    vec2 d = uv - uPointer;
    z -= exp(-dot(d, d) * 16.0) * 0.28 * hang * uWind;
    // Sweep: the sheet is drawn aside like a curtain.
    float side = 0.5 * w + 0.2;
    float gathered = mix(x, side + (uv.x - 0.5) * 0.75 * (1.0 + 0.5 * down), uSweep);
    z += sin(uv.x * 58.0) * 0.16 * uSweep + sin(uSweep * 3.1416) * hang * 0.55 * sin(uv.x * 9.0);
    return vec3(gathered + ${CLOTH.x.toFixed(2)}, y + ${CLOTH.top.toFixed(2)}, z);
  }`

const BEGIN = /* glsl */ `
  vec3 transformed = clothAt(uv);
  vClothUv = uv;`

const NORMAL = /* glsl */ `
  float e = 0.004;
  vec3 pC = clothAt(uv);
  vec3 tx = clothAt(uv + vec2(e, 0.0)) - pC;
  vec3 ty = clothAt(uv + vec2(0.0, e)) - pC;
  vec3 objectNormal = normalize(cross(tx, ty));`

export function Cloth({ quality }: { quality: Quality }) {
  const logo = useTexture('/images/logo-mark.png')
  const mesh = useRef<THREE.Mesh>(null)

  const { material, depth, uniforms, geometry } = useMemo(() => {
    const uniforms = {
      uTime: shared.uTime,
      uWind: { value: 1 },
      uDrape: { value: 1 },
      uSweep: { value: 0 },
      uPointer: { value: new THREE.Vector2(-5, -5) },
      uLogo: { value: logo },
    }
    logo.anisotropy = 8
    const material = new THREE.MeshStandardMaterial({
      name: 'linen',
      color: '#f4e7da',
      roughness: 0.95,
      side: THREE.DoubleSide,
      transparent: true,
    })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vClothUv;\n${DISPLACE}`)
        .replace('#include <beginnormal_vertex>', NORMAL)
        .replace('#include <begin_vertex>', BEGIN)
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vClothUv; uniform sampler2D uLogo;
          float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
          float n1(float x) { float i = floor(x), f = fract(x); return mix(h11(i), h11(i + 1.), f * f * (3. - 2. * f)); }
          const vec2 THREADS = vec2(188., 144.);
          vec2 logoUv(vec2 uv) { return (uv - vec2(.5, .5)) / vec2(.5, .5 * ${((CLOTH.w / CLOTH.h) * (879 / 1024)).toFixed(4)}) + .5; }
          float stitch(vec2 uv) {
            vec2 q = logoUv(uv);
            if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.;
            return smoothstep(.35, .65, texture2D(uLogo, q).a);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 th = vClothUv * THREADS;
          float seen = 1. - smoothstep(.07, .2, max(fwidth(th.x), fwidth(th.y)));
          vec2 id = floor(th), fr = fract(th) - .5;
          float over = mod(id.x + id.y, 2.);
          float round_ = mix(cos(fr.x * 3.1416), cos(fr.y * 3.1416), over);
          float gap = smoothstep(.0, .75, round_);
          diffuseColor.rgb *= mix(.93, mix(.62, 1.06, gap), seen);
          // Slubs: linen's uneven threads, visible from any distance.
          float slub = n1(vClothUv.y * 210.) * n1(vClothUv.x * 7. + floor(vClothUv.y * 210.) * 3.7)
                     + n1(vClothUv.x * 260.) * n1(vClothUv.y * 6. + floor(vClothUv.x * 260.) * 5.3);
          diffuseColor.rgb *= .955 + .11 * slub;
          float st = stitch(vClothUv);
          float satin = .5 + .5 * sin((vClothUv.x * 1.3 + vClothUv.y) * 900.);
          float satinSeen = 1. - smoothstep(.8, 2.4, fwidth((vClothUv.x * 1.3 + vClothUv.y) * 900.));
          vec3 silk = vec3(.058, .0035, .0045) * mix(1.1, .6 + satin * .95, satinSeen);
          diffuseColor.rgb = mix(diffuseColor.rgb, silk, st);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, .7, st);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          float ex = .0016;
          float raisedX = stitch(vClothUv + vec2(ex, 0.)) - stitch(vClothUv - vec2(ex, 0.));
          float raisedY = stitch(vClothUv + vec2(0., ex)) - stitch(vClothUv - vec2(0., ex));
          normal = normalize(normal - vec3(raisedX, raisedY, 0.) * .55);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          // Sun glowing through the thinner parts of the sheet.
          totalEmissiveRadiance += vec3(.11, .088, .064) * (.35 + .5 * slub) * (1. - st);`,
        )
    }
    addLeafShade(material, 0.5)
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
    depth.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vClothUv;\n${DISPLACE}`)
        .replace('#include <begin_vertex>', BEGIN)
    }
    const geometry = quality === 'high' ? new THREE.PlaneGeometry(1, 1, 200, 80) : new THREE.PlaneGeometry(1, 1, 120, 48)
    return { material, depth, uniforms, geometry }
  }, [logo, quality])

  useEffect(
    () => () => {
      material.dispose()
      depth.dispose()
      geometry.dispose()
    },
    [material, depth, geometry],
  )

  const ray = useMemo(() => ({ caster: new THREE.Raycaster(), ndc: new THREE.Vector2(), plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit: new THREE.Vector3() }), [])

  useFrame(({ camera }) => {
    const t = story.t
    const ending = t > 4.2
    uniforms.uWind.value = 1 - smooth(0.35, 0.98, t)
    uniforms.uDrape.value = ending ? 1 : 1 - smooth(0.4, 1.02, t) + smooth(1.72, 1.9, t)
    uniforms.uSweep.value = ending ? 0 : Math.max(1 - smooth(0.54, 0.8, t), smooth(1.78, 2.05, t))
    // The cloth is drawn across the stage like a curtain, then the camera flies into it.
    const drawn = smooth(0.5, 0.78, t)
    const visible = drawn > 0.001 && t < 2.3
    if (mesh.current) {
      mesh.current.visible = visible
      const away = smooth(1.12, 1.24, t) * (1 - smooth(1.66, 1.76, t))
      material.opacity = 1 - away
      mesh.current.position.x = (1 - drawn) * 5
      // Passes in front of the outfits, then settles where the camera expects it.
      mesh.current.position.z = (1 - smooth(0.76, 0.9, t)) * 0.75
      mesh.current.castShadow = away < 0.5
      if (away > 0.995) mesh.current.visible = false
    }
    if (story.pointerTarget.x !== 0) {
      ray.caster.setFromCamera(ray.ndc.set(story.pointer.x, story.pointer.y), camera)
      if (ray.caster.ray.intersectPlane(ray.plane, ray.hit)) {
        uniforms.uPointer.value.set((ray.hit.x - CLOTH.x) / CLOTH.w + 0.5, (ray.hit.y - CLOTH.top) / CLOTH.h + 1)
      }
    }
  })

  return (
    <>
      <mesh ref={mesh} geometry={geometry} material={material} customDepthMaterial={depth} castShadow receiveShadow frustumCulled={false} renderOrder={0} />
    </>
  )
}
