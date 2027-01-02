import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { smooth, story } from '../animations/story'
import type { Quality } from '../hooks/useDevice'
import { CAMERA, FLOOR_Y, PHOTO, shared, WALL_Z } from './shared'
import { WIND, wind } from './wind'

/**
 * The courtyard is the brand photograph itself, projected onto a real wall and floor
 * from the spot where the photo's camera stood. Seen from there it matches the photo
 * exactly; as the camera moves, wall and floor shift with true depth.
 */
const VERTEX = /* glsl */ `
  varying vec3 vW;
  void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`

const FRAGMENT = /* glsl */ `
  ${WIND}
  uniform sampler2D uEmpty, uWoman, uMan;
  uniform float uToWoman, uToMan, uTime, uZoom, uShown;
  uniform vec2 uShift;
  varying vec3 vW;
  const vec3 P = vec3(${CAMERA.x.toFixed(3)}, ${CAMERA.y.toFixed(3)}, ${CAMERA.z.toFixed(3)});
  void main() {
    vec3 d = vW - P;
    vec2 px = vec2(${PHOTO.cx.toFixed(1)}, ${PHOTO.cy.toFixed(1)}) + vec2(d.x, -d.y) / max(-d.z, .05) * ${PHOTO.focal.toFixed(1)} / uZoom + uShift;
    // A light breeze in the olive branches and in the shade they throw.
    float side = abs(px.x);
    float leaves = (1. - smoothstep(300., 360., side)) * (1. - smoothstep(520., 600., px.y));
    float shade = smoothstep(150., 260., side) * (1. - smoothstep(600., 820., side)) * (1. - smoothstep(900., 1020., px.y));
    px += vec2(sin(uTime * .9 + px.y * .012), cos(uTime * .7 + px.x * .014) * .6) * (leaves * 3.2 * (1. - px.y / 700.) + shade * 3.6);
    // A gust bends the branches and their shade, and lets them shake.
    float gust = gustAt(vW.x);
    px -= vec2(1., .25) * gust * (leaves * max(0., 1. - px.y / 560.) * (16. + 7. * sin(uTime * 9. + px.y * .03)) + shade * (15. + 7. * sin(uTime * 7. + px.y * .02)));
    vec2 uv = vec2((px.x + 1500.) / 3450., 1. - (px.y + 250.) / 2252.);
    vec3 c = texture2D(uEmpty, uv).rgb;
    if (uToWoman > .001) c = mix(c, texture2D(uWoman, uv).rgb, uToWoman);
    if (uToMan > .001) c = mix(c, texture2D(uMan, uv).rgb, uToMan);
    gl_FragColor = vec4(c, uShown);
    #include <colorspace_fragment>
  }`

export function Courtyard({ quality }: { quality: Quality }) {
  const suffix = quality === 'high' ? '' : '-small'
  const [empty, woman, man] = useTexture([`/images/set-empty${suffix}.webp`, `/images/set-woman${suffix}.webp`, `/images/set-man${suffix}.webp`])
  const floor = useRef<THREE.Mesh>(null)
  const shadow = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShadowMaterial>>(null)

  const root = useRef<THREE.Group>(null)
  const [material, ground] = useMemo(() => {
    for (const t of [empty!, woman!, man!]) {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
    }
    const wall = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uEmpty: { value: empty },
        uWoman: { value: woman },
        uMan: { value: man },
        uToWoman: { value: 0 },
        uToMan: { value: 0 },
        uZoom: { value: 1 },
        uShift: { value: new THREE.Vector2() },
        uTime: shared.uTime,
        uGust: wind.uGust,
        uTouch: wind.uTouch,
        uShown: { value: 1 },
      },
    })
    const ground = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, uniforms: { ...wall.uniforms, uShown: { value: 0 } } })
    return [wall, ground]
  }, [empty, woman, man])
  useEffect(() => () => { material.dispose(); ground.dispose() }, [material, ground])

  useFrame(({ size }) => {
    const t = story.t
    // Hero and closing look at the courtyard from further back, so the picture is scaled to fill.
    // Going from the home screen to the looks it glides from one to the other.
    const near = t < 4.15 ? smooth(0.5, 1.8, t) : 0
    // The closing scene has its own place: the rings of prints.
    if (root.current) root.current.visible = t < 4.2
    const u = material.uniforms
    u.uZoom!.value = PHOTO.heroZoom + (1 - PHOTO.heroZoom) * near
    ;(u.uShift!.value as THREE.Vector2).set((size.width / size.height < 0.95 ? PHOTO.heroShiftTall : PHOTO.heroShift[0]) * (1 - near), PHOTO.heroShift[1] * (1 - near))
    u.uToWoman!.value = smooth(1.4, 1.9, t)
    u.uToMan!.value = smooth(2.41, 2.53, t)
    ground.uniforms.uShown!.value = near
    if (floor.current) floor.current.visible = near > 0.001
    if (shadow.current) {
      shadow.current.visible = t < 1.5
      shadow.current.material.opacity = 0.34 * (1 - smooth(0.8, 1.45, t))
    }
  })

  return (
    <group ref={root}>
      <mesh material={material} position={[0, 0, WALL_Z]} renderOrder={-2}>
        <planeGeometry args={[44, 26]} />
      </mesh>
      <mesh ref={floor} material={ground} rotation-x={-Math.PI / 2} position={[0, FLOOR_Y, WALL_Z + 5.1]} renderOrder={-1}>
        <planeGeometry args={[44, 10.2]} />
      </mesh>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position={[2, FLOOR_Y + 0.01, -1.5]} receiveShadow>
        <planeGeometry args={[18, 7.5]} />
        <shadowMaterial transparent color="#4a2f1c" opacity={0.34} />
      </mesh>
    </group>
  )
}
