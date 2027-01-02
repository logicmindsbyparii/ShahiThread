import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import { callouts, site } from '../data/site'
import type { Quality } from '../hooks/useDevice'
import { calloutElements, shirtColour } from './live'
import { CUTOUT } from './cutout'
import { WIND, wind } from './wind'
import { FLOOR_Y, LOOK_Z, photoToScene, shared } from './shared'

const [WOMAN_X] = photoToScene(559, 0)
const MODEL_HEIGHT = 3.3

export function makeMaterial(map: THREE.Texture, depth: THREE.Texture, colour: { value: THREE.Color }, mix: { value: number }, far: { value: number }, ground = new THREE.Vector3(0, 1, 0)) {
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const material = new THREE.MeshBasicMaterial({ name: 'garment', map, transparent: true, alphaTest: 0.06, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uDepth: { value: depth }, uColour: colour, uMix: mix, uFar: far, uGround: { value: ground }, uTime: shared.uTime, uGust: wind.uGust, uTouch: wind.uTouch })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDepth; uniform float uTime; uniform vec3 uGround; varying vec2 vG; varying float vWind;' + WIND)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vG = uv;
        transformed.z += texture2D(uDepth, uv).r * .2;
        // Lengthen the trailing leg so its shoe meets the floor.
        transformed.y -= uGround.z * smoothstep(uGround.x, uGround.y, uv.x) * (1. - smoothstep(.12, .55, uv.y));
        float hem = smoothstep(.95, .1, uv.y) * smoothstep(.0, .12, uv.y);
        transformed.x += sin(uTime * 1.3 + uv.y * 7.) * .009 * hem;
        transformed.z += sin(uTime * 1.05 + uv.y * 9. + uv.x * 5.) * .016 * hem;
        // Wind: the gust that is passing, and the pointer. Only a little: the outfit keeps its shape and its stance.
        vec4 seen = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
        vec2 reach = (seen.xy / seen.w - uTouch.xy) * vec2(uTouch.w, 1.);
        vWind = gustAt((modelMatrix * vec4(transformed, 1.)).x) + uTouch.z * exp(-dot(reach, reach) * 5.);
        float loose = smoothstep(.04, .2, uv.y) * smoothstep(.98, .62, uv.y);
        transformed.x += vWind * loose * (.02 + .011 * sin(uv.y * 15. - uTime * 6. + uv.x * 3.));
        transformed.y += abs(vWind) * loose * .007 * sin(uv.x * 9. - uTime * 7.);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uDepth; uniform vec3 uColour; uniform float uMix, uFar, uTime; varying vec2 vG; varying float vWind;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float m = texture2D(uDepth, vG).g * uMix;
        float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        // Re-dye the shirt: keep the photographed folds, swap the colour.
        float target = dot(uColour, vec3(.2126, .7152, .0722));
        // Pale dyes show softer shadows than deep ones.
        vec3 dyed = mix(vec3(target), uColour, .8) * pow(max(lum, .0012) / .052, mix(.74, .3, smoothstep(.05, .45, target)));
        diffuseColor.rgb = mix(diffuseColor.rgb, min(dyed, vec3(.93)), m);
        // Outfits at the back of the stage sink into the warm air.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .5, .37), uFar);
        // Folds run through the cloth with the wind, and it lets a little more sun in.
        float way = vWind < 0. ? -1. : 1.;
        float folds = sin(vG.x * 13. * way + vG.y * 17. - uTime * 8.) * .6 + sin(vG.x * 21. * way - vG.y * 9. - uTime * 11.) * .4;
        float blown = min(abs(vWind), 1.2) * smoothstep(.05, .14, vG.y);
        diffuseColor.rgb *= 1. + blown * (folds * .17 + .07);`,
      )
  }
  return material
}

function Look({ which, quality }: { which: 'woman' | 'man'; quality: Quality }) {
  const [map, depth] = useTexture([`/images/${which}.webp`, `/images/${which}-depth.webp`])
  const mesh = useRef<THREE.Mesh>(null)
  const [px, py, pw, ph] = CUTOUT[which]
  const [left, top] = photoToScene(px, py)
  const [right, bottom] = photoToScene(px + pw, py + ph)
  const width = right - left
  const height = top - bottom

  const { material, geometry, colour, mix } = useMemo(() => {
    const colour = { value: new THREE.Color('#6a1c1e') }
    const mix = { value: 0 }
    const material = makeMaterial(map!, depth!, colour, mix, { value: 0 })
    const geometry = quality === 'high' ? new THREE.PlaneGeometry(width, height, 90, 240) : new THREE.PlaneGeometry(width, height, 48, 130)
    return { material, geometry, colour, mix }
  }, [map, depth, quality, width, height])

  useEffect(
    () => () => {
      material.dispose()
      geometry.dispose()
    },
    [material, geometry],
  )

  const point = useMemo(() => new THREE.Vector3(), [])
  const dye = useMemo(() => new THREE.Color(), [])
  const mine = useMemo(() => callouts.filter((c) => c.look === which), [which])

  useFrame(({ camera, size }, delta) => {
    if (!mesh.current) return
    const t = story.t
    const shown = which === 'woman' ? smooth(1.1, 1.4, t) * (1 - smooth(2.44, 2.53, t)) : smooth(2.41, 2.5, t)
    const visible = t > 1.1 && t < 4 && shown > 0.002
    mesh.current.visible = visible
    material.opacity = shown
    const dt = Math.min(delta, 0.05)
    const target = shirtColour[which]
    if (target) colour.value.lerp(dye.set(target), mix.value < 0.02 ? 1 : 1 - Math.exp(-6 * dt))
    mix.value = THREE.MathUtils.damp(mix.value, target ? 1 : 0, 6, dt)

    const [a, b] = which === 'woman' ? [2.06, 2.42] : [2.46, 2.84]
    const k = smooth(a, b, t)
    mesh.current.rotation.y = (k - 0.5) * -0.2 + story.pointer.x * 0.04
    // She comes forward from the wall as the home screen clears.
    const back = which === 'woman' ? 1 - smooth(1.1, 1.95, t) : 0
    mesh.current.position.z = LOOK_Z - back * 2.4
    mesh.current.updateMatrixWorld()

    const centre = which === 'woman' ? 2.24 : 2.64
    mine.forEach((c, i) => {
      const el = calloutElements.get(c.id)
      if (!el) return
      const on = visible ? smooth(centre - 0.13 + i * 0.025, centre - 0.07 + i * 0.025, t) * (1 - smooth(centre + 0.09, centre + 0.15, t)) : 0
      el.style.opacity = on.toFixed(3)
      el.style.visibility = on < 0.01 ? 'hidden' : 'visible'
      if (on < 0.01) return
      point.set(c.at[0], c.at[1], c.at[2]).applyMatrix4(mesh.current!.matrixWorld).project(camera)
      el.style.transform = `translate3d(${((point.x * 0.5 + 0.5) * size.width).toFixed(1)}px, ${((-point.y * 0.5 + 0.5) * size.height).toFixed(1)}px, 0)`
    })
  })

  return (
    <mesh ref={mesh} geometry={geometry} material={material} position={[(left + right) / 2, (top + bottom) / 2, LOOK_Z]} renderOrder={1} />
  )
}

/** Used when a real scanned or modelled garment is supplied: a full 360° turn with scroll. */
function GarmentModel({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const group = useRef<THREE.Group>(null)
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true)
    object.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true
    })
    const box = new THREE.Box3().setFromObject(object)
    const scale = MODEL_HEIGHT / Math.max(box.max.y - box.min.y, 0.001)
    const centre = box.getCenter(new THREE.Vector3())
    return { object, scale, offset: new THREE.Vector3(-centre.x, -box.min.y, -centre.z) }
  }, [scene])
  useFrame(() => {
    if (!group.current) return
    group.current.visible = story.t > 1.5 && story.t < 2.5
    group.current.rotation.y = smooth(2.04, 2.44, story.t) * Math.PI * 2
  })
  return (
    <group ref={group} position={[WOMAN_X, FLOOR_Y, LOOK_Z]} scale={scale}>
      <primitive object={object} position={offset} />
    </group>
  )
}

export function Garments({ quality }: { quality: Quality }) {
  return (
    <>
      {site.garmentModel ? <GarmentModel url={site.garmentModel} /> : <Look which="woman" quality={quality} />}
      <Look which="man" quality={quality} />
    </>
  )
}
