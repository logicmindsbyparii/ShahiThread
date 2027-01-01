import { useEffect, useRef, type RefObject } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { story } from '../animations/story'

/** One scene unit is 100 CSS pixels, so the logo can sit exactly on its place in the layout. */
const UNIT = 100
const FOV = 30
const LAYERS = 40
const CLOTH_Z = -1.1

const CLOTH_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`

const CLOTH_FRAGMENT = /* glsl */ `
  uniform float uTime, uPress, uTurn;
  uniform vec2 uPointer, uLogo, uLogoSize;
  uniform sampler2D uMark;
  varying vec2 vP;
  float height(vec2 p) {
    float sway = sin(p.y * .32 + uTime * .5) * .35 + sin(p.y * .13 - uTime * .31) * .6;
    float x = p.x + sway;
    float h = sin(x * 1.05 + uTime * .42) * .5 + sin(x * 2.3 - uTime * .6 + p.y * .25) * .21 + sin(x * .47 + p.y * .4 - uTime * .25) * .4;
    vec2 d = p - uPointer;
    float r = length(d);
    return h - uPress * (.75 * exp(-r * r * .42) - .09 * sin(r * 3.2 - uTime * 4.) * exp(-r * .55));
  }
  void main() {
    float h = height(vP);
    vec3 n = normalize(vec3(-dFdx(h) / dFdx(vP.x), -dFdy(h) / dFdy(vP.y), 1.5));
    // Linen threads, faded out before they can shimmer.
    vec2 w = vP * 34.;
    float fine = 1. - smoothstep(.35, 1.1, max(fwidth(w.x), fwidth(w.y)));
    float weave = (sin(w.x * 3.1416) * sin(w.y * 3.1416)) * .07 * fine;
    vec3 light = normalize(vec3(-.55, .5, .62));
    float lit = max(dot(n, light), 0.);
    float sheen = pow(1. - max(n.z, 0.), 2.) * .22;
    vec3 c = mix(vec3(.014, .0015, .002), vec3(.17, .018, .021), smoothstep(.12, .98, lit)) * (1. + weave) + vec3(.16, .03, .03) * sheen * lit;
    // The logo's soft shadow, sliding as it turns.
    vec2 s = (vP - uLogo - vec2(.34, -.38)) / uLogoSize;
    s.x /= max(abs(cos(uTurn)), .12);
    vec2 uv = s + .5;
    float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    c *= 1. - .62 * inside * smoothstep(0., .8, textureLod(uMark, uv, 4.).a);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`

const LOGO_VERTEX = /* glsl */ `
  attribute float aLayer;
  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vN, vT, vB;
  void main() {
    vUv = uv;
    vLayer = aLayer;
    vN = normalize(mat3(modelMatrix) * vec3(0., 0., 1.));
    vT = normalize(mat3(modelMatrix) * vec3(1., 0., 0.));
    vB = normalize(mat3(modelMatrix) * vec3(0., 1., 0.));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, (aLayer - .5) * .07, 1.);
  }`

const LOGO_FRAGMENT = /* glsl */ `
  uniform sampler2D uMark;
  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vN, vT, vB;
  void main() {
    float a = texture2D(uMark, vUv).a;
    float edge = clamp((a - .32) / max(fwidth(a), .02) + .5, 0., 1.);
    if (edge < .05) discard;
    vec2 px = vec2(2. / 1024., 2. / 879.);
    vec2 g = vec2(textureLod(uMark, vUv - vec2(px.x, 0.), 1.5).a - textureLod(uMark, vUv + vec2(px.x, 0.), 1.5).a,
                  textureLod(uMark, vUv - vec2(0., px.y), 1.5).a - textureLod(uMark, vUv + vec2(0., px.y), 1.5).a);
    bool face = vLayer > .97 || vLayer < .03;
    vec3 n = normalize((face ? vN * sign(vLayer - .5) * .55 : vN * .05) + (vT * g.x + vB * g.y) * (face ? 1.1 : 3.));
    vec3 light = normalize(vec3(-.55, .6, .75));
    float lit = max(dot(n, light), 0.);
    float shine = pow(max(dot(reflect(-light, n), vec3(0., 0., 1.)), 0.), 18.);
    vec3 c = face ? mix(vec3(.5, .4, .27), vec3(.93, .86, .74), lit) + shine * .3
                  : mix(vec3(.13, .07, .04), vec3(.62, .44, .24), lit);
    gl_FragColor = vec4(c, edge);
    #include <colorspace_fragment>
  }`

interface Props {
  /** The flat logo in the layout: the 3D one takes its exact place. */
  mark: RefObject<HTMLElement | null>
  high: boolean
  reduced: boolean
  onReady: () => void
}

export default function FooterScene({ mark, high, reduced, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    const footer = el?.parentElement
    if (!el || !footer) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      return // The flat footer stays.
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 1))
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
    el.append(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
    const uMark: { value: THREE.Texture | null } = { value: null }
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: CLOTH_VERTEX,
        fragmentShader: CLOTH_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uPress: { value: 0 },
          uTurn: { value: 0 },
          uPointer: { value: new THREE.Vector2() },
          uLogo: { value: new THREE.Vector2() },
          uLogoSize: { value: new THREE.Vector2(1, 1) },
          uMark,
        },
      }),
    )
    cloth.position.z = CLOTH_Z
    const u = cloth.material.uniforms

    // Thin slices of the logo stacked into a solid with real thickness.
    const plane = new THREE.PlaneGeometry(1, 1)
    const slices = new THREE.InstancedBufferGeometry()
    slices.index = plane.index
    slices.setAttribute('position', plane.getAttribute('position'))
    slices.setAttribute('uv', plane.getAttribute('uv'))
    slices.setAttribute('aLayer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1))
    slices.instanceCount = LAYERS
    const logo = new THREE.Mesh(
      slices,
      new THREE.ShaderMaterial({ vertexShader: LOGO_VERTEX, fragmentShader: LOGO_FRAGMENT, uniforms: { uMark }, side: THREE.DoubleSide, alphaToCoverage: true }),
    )
    logo.frustumCulled = false
    scene.add(cloth, logo)

    const size = { w: 1, h: 1 }
    const layout = () => {
      const box = footer.getBoundingClientRect()
      const at = mark.current?.getBoundingClientRect()
      if (!box.width || !box.height) return
      size.w = box.width / UNIT
      size.h = box.height / UNIT
      renderer.setSize(box.width, box.height, false)
      camera.aspect = box.width / box.height
      camera.position.z = size.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
      camera.updateProjectionMatrix()
      const beyond = 1 - CLOTH_Z / camera.position.z
      cloth.scale.set(size.w * beyond * 1.02, size.h * beyond * 1.02, 1)
      if (at) {
        logo.position.set((at.left + at.width / 2 - box.left) / UNIT - size.w / 2, size.h / 2 - (at.top + at.height / 2 - box.top) / UNIT, 0)
        logo.scale.set(at.width / UNIT, at.height / UNIT, at.width / UNIT)
        ;(u.uLogo!.value as THREE.Vector2).set(logo.position.x, logo.position.y)
        ;(u.uLogoSize!.value as THREE.Vector2).set(logo.scale.x, logo.scale.y)
      }
    }

    const pointer = { x: 0, y: 0, press: 0, over: false }
    const turn = { x: 0, y: -1.1 }
    const render = (time: number, ease: number) => {
      const top = footer.getBoundingClientRect().top
      // Scrolling the footer into view swings the logo round to face you.
      const seen = Math.min(1, Math.max(0, (innerHeight - top) / Math.min(innerHeight, size.h * UNIT)))
      const aim = pointer.over ? pointer : { x: Math.sin(time * 0.55) * 0.35, y: Math.sin(time * 0.4) * 0.25 }
      const wantY = reduced ? -0.32 : (seen - 1) * 1.9 + aim.x * 0.6
      const wantX = reduced ? 0.08 : -aim.y * 0.32
      turn.y += (wantY - turn.y) * ease
      turn.x += (wantX - turn.x) * ease
      pointer.press += ((pointer.over ? 1 : 0) - pointer.press) * ease
      const spot = u.uPointer!.value as THREE.Vector2
      spot.x += ((pointer.x * size.w) / 2 - spot.x) * ease * 1.3
      spot.y += ((pointer.y * size.h) / 2 - spot.y) * ease * 1.3
      u.uTime!.value = time
      u.uPress!.value = pointer.press
      u.uTurn!.value = turn.y
      logo.rotation.set(turn.x, turn.y, 0)
      renderer.render(scene, camera)
    }

    let visible = false
    let loaded = false
    let last = 0
    const tick = (time: number) => {
      if (!visible || !loaded || document.hidden) return
      const delta = Math.min(0.1, time - last)
      last = time
      render(time, 1 - Math.exp(-delta * 5))
    }
    const redraw = () => {
      layout()
      if (loaded && reduced) render(2, 1)
    }

    const move = (e: PointerEvent) => {
      const box = footer.getBoundingClientRect()
      pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1
      pointer.y = 1 - ((e.clientY - box.top) / box.height) * 2
      pointer.over = true
    }
    const leave = () => {
      pointer.over = false
    }

    const watchSize = new ResizeObserver(redraw)
    const watchView = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      story.footer = (entry?.intersectionRatio ?? 0) > 0.2
    }, { threshold: [0, 0.2, 0.21] })
    let live = true
    const texture = new THREE.TextureLoader().load('/images/logo-mark.png', () => {
      if (!live) return
      loaded = true
      redraw()
      // The first drawing is the slow one: do it now, not as the footer scrolls in.
      if (!reduced) render(0, 1)
      onReady()
    })
    texture.anisotropy = 4
    uMark.value = texture
    watchSize.observe(footer)
    if (!reduced) {
      watchView.observe(footer)
      footer.addEventListener('pointermove', move, { passive: true })
      footer.addEventListener('pointerdown', move, { passive: true })
      footer.addEventListener('pointerleave', leave)
      footer.addEventListener('pointercancel', leave)
      gsap.ticker.add(tick)
    }

    return () => {
      live = false
      story.footer = false
      gsap.ticker.remove(tick)
      watchSize.disconnect()
      watchView.disconnect()
      footer.removeEventListener('pointermove', move)
      footer.removeEventListener('pointerdown', move)
      footer.removeEventListener('pointerleave', leave)
      footer.removeEventListener('pointercancel', leave)
      texture.dispose()
      plane.dispose()
      slices.dispose()
      cloth.geometry.dispose()
      cloth.material.dispose()
      logo.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [mark, high, reduced, onReady])

  return <div ref={host} aria-hidden="true" className="absolute inset-0 overflow-hidden" />
}
