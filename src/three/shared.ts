import * as THREE from 'three'

export const FLOOR_Y = -2
export const WALL_Z = -5.46
export const LOOK_Z = -1.6
/** Where the photo's camera stood, in scene units. */
export const CAMERA = { x: 0, y: -0.08, z: 5.2 } as const
/** Photo pixels: the point straight ahead of the camera, and the focal length. */
export const PHOTO = { cx: 211, cy: 640, focal: 2244, heroZoom: 1.3, heroShift: [-150, 60] as readonly [number, number], heroShiftTall: -40 } as const
/** Photo pixels to scene position, at the depth where the outfits stand. */
export const photoToScene = (px: number, py: number): [number, number] => {
  const unit = (CAMERA.z - LOOK_Z) / PHOTO.focal
  return [CAMERA.x + (px - PHOTO.cx) * unit, CAMERA.y - (py - PHOTO.cy) * unit]
}
export const FLAX = new THREE.Vector3(0.5, 0, -1.6)
export const CLOTH = { x: 1.75, w: 4.9, h: 3.75, top: 2.05 } as const
/** Hero stage: the centre of the turning stage and the size of its outfits. */
export const STAGE = { wide: 2.75, tall: 1.75, scale: 1.1 } as const
export const stageX = (aspect: number) => (aspect < 0.95 ? STAGE.tall : STAGE.wide)
/** The spot on the cloth the camera flies into. */
export const WEAVE = new THREE.Vector3(1.35, 0.3, 0)
export const SUN = new THREE.Vector3(-5, 7, 7.5)
export const MAROON = '#4a0e10'

function leafShadowTexture(): THREE.Texture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, size, size)
  let seed = 11
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const drawLeaf = (x: number, y: number, a: number, l: number) => {
    // Draw wrapped copies so the texture tiles without seams.
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        c.save()
        c.translate(x + ox, y + oy)
        c.rotate(a)
        c.beginPath()
        c.ellipse(l / 2, 0, l / 2, l / 7, 0, 0, Math.PI * 2)
        c.fill()
        c.restore()
      }
  }
  c.fillStyle = 'rgba(0,0,0,.78)'
  for (let b = 0; b < 13; b++) {
    let x = rnd() * size
    let y = rnd() * size
    let a = -0.9 + rnd() * 1.1
    for (let i = 0; i < 20; i++) {
      x += Math.cos(a) * 11
      y += Math.sin(a) * 11
      a += (rnd() - 0.5) * 0.16
      drawLeaf(x, y, a, 12)
      drawLeaf(x, y, a + 0.65 + rnd() * 0.3, 24 + rnd() * 16)
      drawLeaf(x, y, a - 0.65 - rnd() * 0.3, 24 + rnd() * 16)
    }
  }
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export const leafShadow = leafShadowTexture()

/** Uniforms shared by every material. Updated once per frame in Director. */
export const shared = {
  uTime: { value: 0 },
  uGobo: { value: leafShadow },
}

/** Casts moving olive-leaf shade over any lit material. */
export function addLeafShade(material: THREE.Material, strength: number): void {
  const previous = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer)
    Object.assign(shader.uniforms, { uLeafTime: shared.uTime, uGobo: shared.uGobo, uLeaf: { value: strength } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLeafPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLeafPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLeafPos; uniform sampler2D uGobo; uniform float uLeafTime, uLeaf;')
      .replace(
        '#include <opaque_fragment>',
        `vec2 lp = vLeafPos.xy + vLeafPos.z * vec2(0.62, -0.85);
        float lt = uLeafTime;
        vec2 l1 = lp * 0.17 + vec2(sin(lt * .55) * .006 + sin(lt * 1.3 + lp.y) * .0025, cos(lt * .43) * .004);
        vec2 l2 = lp * 0.115 + vec2(.37 + sin(lt * .37 + 1.) * .009, .61 + sin(lt * .5) * .005);
        float leaf = texture2D(uGobo, l1, 1.6).r * mix(1., texture2D(uGobo, l2, 2.8).r, .75);
        float patchy = smoothstep(-.35, .75, sin(lp.x * .55 + .8) * .6 + sin(lp.y * .7 + lp.x * .2) * .5);
        outgoingLight *= mix(vec3(1.), vec3(.72, .64, .58), (1. - leaf) * uLeaf * patchy);
        #include <opaque_fragment>`,
      )
  }
  material.customProgramCacheKey = () => `${material.type}-${material.name}-leaf`
}
