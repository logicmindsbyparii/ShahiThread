import { useEffect, useRef, type RefObject } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { story } from '../animations/story'
import { products } from '../data/site'

const COUNT = products.length
const wrap = gsap.utils.wrap(0, COUNT)
/** Seconds each product stands in front, and takes to walk there. */
const REST = 1.3
const WALK = 0.7
/** Garment heights, in hundredths of the screen height. */
const HEIGHT = { look: 66, trouser: 61, shirt: 50 } as const

const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(Math.max((v - a) / (b - a), 0), 1)
  return k * k * (3 - 2 * k)
}

// Colours are written straight to the screen, so they are plain sRGB.
const WALL_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() { vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`

const WALL_FRAGMENT = /* glsl */ `
  uniform vec3 uWall;
  uniform vec2 uGlow;
  varying vec2 vP;
  void main() {
    vec2 d = (vP - vec2(uGlow.x, .62)) / vec2(.9, .75);
    vec3 c = mix(uWall, vec3(1., .973, .91), .72 * smoothstep(.7, 0., length(d)));
    c = mix(c, vec3(.31, .157, .059), .13 * smoothstep(.55, 0., vP.y));
    gl_FragColor = vec4(c, 1.);
  }`

const FLOOR_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() { vP = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const FLOOR_FRAGMENT = /* glsl */ `
  uniform float uSeam;
  uniform float uWords;
  varying vec2 vP;
  void main() {
    float z = vP.y + 400.;
    float side = abs(vP.x) / 100.;
    vec4 c = vec4(1., .98, .933, .82);
    c = mix(vec4(.35, .18, .08, .17), c, smoothstep(1., .94, side));
    float wz = fwidth(z), wx = fwidth(vP.x);
    // Seams across the cloth, drifting towards you as the line moves up.
    float seam = abs(mod(z - uSeam + 19., 38.) - 19.);
    c = mix(c, vec4(.43, .25, .12, 1.), .24 * (1. - smoothstep(.15, .15 + wz * 1.2, seam)) * (1. - smoothstep(3., 12., wz)) * smoothstep(uWords * .85 - 1., uWords, gl_FragCoord.y));
    // Maroon stitches along both edges.
    float stitch = (1. - smoothstep(.5, .5 + wx * 1.2, abs(abs(vP.x) - 90.))) * smoothstep(-.1, .1, sin(z * .9)) * (1. - smoothstep(1.5, 3.5, wz));
    c = mix(c, vec4(.43, .10, .11, 1.), stitch * .75);
    c.a *= smoothstep(20., 480., z);
    gl_FragColor = c;
  }`

function plinthTop() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ecd9be'
  c.fillRect(0, 0, 512, 512)
  const shade = c.createRadialGradient(256, 256, 0, 256, 256, 200)
  shade.addColorStop(0, 'rgba(60,30,10,.5)')
  shade.addColorStop(0.55, 'rgba(60,30,10,.14)')
  shade.addColorStop(1, 'rgba(60,30,10,0)')
  c.fillStyle = shade
  c.fillRect(0, 0, 512, 512)
  c.strokeStyle = '#6d1a1c'
  c.lineWidth = 5
  c.beginPath()
  c.arc(256, 256, 228, 0, Math.PI * 2)
  c.stroke()
  return new THREE.CanvasTexture(canvas)
}

function softShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  const g = c.createRadialGradient(64, 64, 36, 64, 64, 64)
  g.addColorStop(0, 'rgba(60,30,10,.6)')
  g.addColorStop(0.4, 'rgba(60,30,10,.22)')
  g.addColorStop(1, 'rgba(60,30,10,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

interface Props {
  section: RefObject<HTMLElement | null>
  /** The show waits while this is true. */
  held: RefObject<boolean>
  /** -1 is the opening view of the whole line-up. */
  onFront: (index: number) => void
  onFail: () => void
}

/** Garments walk up a linen runway by themselves, one after another and round again. */
export default function RunwayScene({ section, held, onFront, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    const root = section.current
    if (!el || !root) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      onFail()
      return
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 1.25))
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
    el.append(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(27, 1, 10, 1400)
    const trash: { dispose: () => void }[] = []
    const keep = <T extends { dispose: () => void }>(x: T): T => {
      trash.push(x)
      return x
    }
    const flat = (hex: string, more: THREE.MeshBasicMaterialParameters = {}) => {
      const m = keep(new THREE.MeshBasicMaterial({ transparent: true, ...more }))
      m.color.setStyle(hex, THREE.LinearSRGBColorSpace)
      return m
    }

    const uniforms = { uWall: { value: new THREE.Color() }, uGlow: { value: new THREE.Vector2(0.65, 0) }, uSeam: { value: 0 }, /* Height of the words on upright screens, in drawn pixels: no seams run behind them. */ uWords: { value: 0 } }
    const wall = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ uniforms, vertexShader: WALL_VERTEX, fragmentShader: WALL_FRAGMENT, depthTest: false, depthWrite: false })))
    wall.frustumCulled = false
    wall.renderOrder = -10
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(200, 1100)), keep(new THREE.ShaderMaterial({ uniforms, vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT, transparent: true, depthWrite: false })))
    floor.rotation.x = -Math.PI / 2
    floor.position.z = -380
    floor.renderOrder = -9
    scene.add(wall, floor)

    const top = keep(plinthTop())
    const shadow = keep(softShadow())
    top.anisotropy = 4
    const disc = keep(new THREE.CylinderGeometry(25, 25, 1.7, 72, 1))
    const ground = keep(new THREE.PlaneGeometry(68, 68))
    const card = keep(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0))
    const loader = new THREE.TextureLoader()
    let waiting = COUNT
    let live = true

    const models = products.map((p) => {
      const group = new THREE.Group()
      const figure = new THREE.Group()
      const src = `/images/${p.crop === 'look' ? `${p.image}-large` : `${p.crop}-${p.image}`}-run.webp`
      const ready = () => {
        if (live && --waiting === 0) {
          layout()
          pose(0, 0)
          onFront(-1)
        }
      }
      const map = keep(loader.load(src, (t) => {
        figure.scale.x = figure.scale.y * (t.image.width / t.image.height)
        ready()
      }, undefined, ready))
      map.anisotropy = 4
      map.premultiplyAlpha = true
      const h = HEIGHT[p.crop as keyof typeof HEIGHT]
      figure.scale.set(h * 0.5, h, 1)
      const blend = { map, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true }
      const materials = [
        flat('#ffffff', { map: shadow, depthWrite: false }),
        flat('#8a5c3c'),
        flat('#b98a63'),
        flat('#ffffff', { map: top }),
        flat('#7d7d7d', blend),
        flat('#ffffff', blend),
      ] as const
      const under = new THREE.Mesh(ground, materials[0])
      under.rotation.x = -Math.PI / 2
      under.position.y = 0.05
      const low = new THREE.Mesh(disc, materials[1])
      low.position.y = 0.85
      const high = new THREE.Mesh(disc, [materials[2], materials[3], materials[2]])
      high.position.y = 2.5
      // A darker copy just behind gives the cloth its thickness.
      const back = new THREE.Mesh(card, materials[4])
      back.position.z = -0.6
      const front = new THREE.Mesh(card, materials[5])
      figure.add(back, front)
      group.add(under, low, high, figure)
      scene.add(group)
      return { group, figure, materials, parts: [under, low, high, back, front], shirt: p.crop === 'shirt' }
    })

    const view = { spread: 1 }
    const layout = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const tall = w / h < 0.95
      // One unit is a hundredth of the screen height; upright screens draw everything smaller.
      const unit = tall ? Math.min(h * 0.0066, w * 0.0155) : h * 0.01
      const x = w * (tall ? 0.5 : 0.65)
      const horizon = h * 0.34
      const ground = h * (tall ? 0.61 : 0.84)
      // Narrow views draw the line closer together, so the first outfit is never cut by the edge.
      view.spread = tall ? 0.42 : THREE.MathUtils.clamp((35 * (w / h) - 15) / 50, 0.42, 1)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / unit / 2 / 210))
      camera.setViewOffset(w, h, w / 2 - x, h / 2 - horizon, w, h)
      camera.position.set(0, (ground - horizon) / unit, 210)
      camera.updateProjectionMatrix()
      uniforms.uWords.value = tall ? h * 0.33 * renderer.getPixelRatio() : 0
      uniforms.uGlow.value.x = tall ? 0.5 : 0.65
    }

    const walls = products.map((p) => new THREE.Color().setStyle(p.ground, THREE.LinearSRGBColorSpace))
    let px = 0
    let shownFront = NaN
    // Whole numbers of `beat` are products; the fraction is how far through its turn.
    // Upright screens are filled by one outfit at a time, so the far view of the line passes quickly.
    const opening = () => (el.clientWidth / el.clientHeight < 0.95 ? -0.44 : -1)
    let beat = opening()
    const pose = (time: number, dt: number) => {
      const i = Math.floor(beat)
      const part = beat - i
      const rest = REST / (REST + WALK)
      const pos = i + smooth(rest, 1, part)
      // While it rests, the one in front takes a slow step towards you and back.
      const stepIn = Math.sin(Math.min(1, part / rest) * Math.PI) * 13
      px += (story.pointer.x - px) * (1 - Math.exp(-dt * 6))
      models.forEach((m, n) => {
        // Once past the camera, a garment joins the back of the line.
        const d = pos < 0 ? n - pos : gsap.utils.wrap(-0.8, COUNT - 0.8, n - pos)
        const seen = smooth(-0.62, -0.2, d) * (1 - smooth(3.2, 4.2, d))
        m.group.visible = seen > 0.01
        if (!m.group.visible) return
        const side = n % 2 ? -66 : 92
        m.group.position.set((d > 0 ? side * smooth(0, 1, d) : -d * 120) * view.spread, 0, (d > 0 ? -d * 190 : -d * 90) + (Math.abs(d) < 0.01 ? stepIn : 0))
        m.figure.rotation.y = THREE.MathUtils.degToRad(px * 16 + Math.max(-1, Math.min(1, d)) * (n % 2 ? 24 : -24) + Math.sin(time * 0.7 + n) * 3)
        m.figure.position.y = m.shirt ? 15 + Math.sin(time * 1.1 + n * 2) * 1.2 : 3.4
        m.materials.forEach((x) => { x.opacity = seen })
        // Far ones are drawn first, so nearer ones cover them cleanly.
        m.parts.forEach((x, k) => { x.renderOrder = Math.round((10 - d) * 10) * 10 + k })
      })
      uniforms.uSeam.value = ((pos + 1) * 190) % 38
      const k = wrap(pos)
      const a = Math.floor(k)
      uniforms.uWall.value.lerpColors(walls[a]!, walls[(a + 1) % COUNT]!, k - a)
      const next = pos < -0.3 ? -1 : wrap(Math.round(pos + 0.12))
      if (next !== shownFront) {
        shownFront = next
        onFront(next)
      }
      renderer.render(scene, camera)
    }

    let reset = true
    const tick = (time: number, ms: number) => {
      if (waiting > 0 || document.hidden) return
      const r = root.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) {
        // Start again from the whole line-up next time.
        if (!reset) {
          reset = true
          beat = opening()
          pose(time, 0)
        }
        return
      }
      reset = false
      const dt = Math.min(ms, 100) / 1000
      if (r.top < innerHeight * 0.3 && !held.current) beat += dt / (REST + WALK)
      pose(time, dt)
    }
    const watch = new ResizeObserver(() => {
      layout()
      if (waiting === 0) pose(0, 0)
    })
    watch.observe(el)
    gsap.ticker.add(tick)
    return () => {
      live = false
      gsap.ticker.remove(tick)
      watch.disconnect()
      trash.forEach((x) => x.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [section, held, onFront, onFail])

  return <div ref={host} aria-hidden="true" className="absolute inset-0" />
}
