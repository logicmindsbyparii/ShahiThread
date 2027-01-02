import * as THREE from 'three'

export type Dress = { look: 'woman' | 'man'; /** null keeps the photographed colour. */ shirt: string | null; trouser: string | null }

const SIZE = { woman: [724 / 2224, 0.547], man: [776 / 2184, 0.455] } as const

const VERTEX = /* glsl */ `
  uniform sampler2D uDepth; uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += texture2D(uDepth, uv).r * .085;
    float hem = smoothstep(.95, .1, uv.y) * smoothstep(.0, .12, uv.y);
    p.x += sin(uTime * 1.3 + uv.y * 7.) * .0035 * hem;
    p.z += sin(uTime * 1.05 + uv.y * 9. + uv.x * 5.) * .007 * hem;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`

/* Each part keeps its old and new colour. The new one runs down the cloth like dye soaking in. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap, uMask;
  uniform vec4 uShirtA, uShirtB, uTrouserA, uTrouserB; // rgb, and 0 for the photographed colour
  uniform float uShirtRun, uTrouserRun, uRef, uTime;
  varying vec2 vUv;
  const vec3 Y = vec3(.2126, .7152, .0722);
  vec3 dye(vec3 c, vec4 to, float ref, float deep, float pale) {
    float lum = dot(to.rgb, Y);
    vec3 d = mix(vec3(lum), to.rgb, .85) * pow(max(dot(c, Y), .0012) / ref, mix(deep, pale, smoothstep(.05, .45, lum)));
    return mix(c, min(d, vec3(.93)), to.a);
  }
  float soak(float run, float top, float bottom) {
    float y = (top - vUv.y) / (top - bottom) + sin(vUv.x * 23. + uTime) * .025 + sin(vUv.x * 61.) * .012;
    return 1. - smoothstep(run * 1.25 - .14, run * 1.25, y);
  }
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < .02) discard;
    float shirt = texture2D(uMask, vec2(vUv.x * .5, vUv.y)).r, trouser = texture2D(uMask, vec2(.5 + vUv.x * .5, vUv.y)).r;
    vec3 s = mix(dye(c.rgb, uShirtA, .052, .74, .3), dye(c.rgb, uShirtB, .052, .74, .3), soak(uShirtRun, 1., .6));
    vec3 l = mix(dye(c.rgb, uTrouserA, uRef, 1.25, .9), dye(c.rgb, uTrouserB, uRef, 1.25, .9), soak(uTrouserRun, .72, .03));
    // Weighed together, so no pale cloth shows through where the two parts meet.
    gl_FragColor = vec4(c.rgb * max(0., 1. - shirt - trouser) + s * min(shirt, 1. - trouser) + l * trouser, c.a);
    #include <colorspace_fragment>
  }`

/** One outfit that can be turned by hand and dyed. Throws when WebGL is missing. */
export function startOutfit(host: HTMLElement, reduced: boolean) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.domElement.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%'
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20)
  const turn = new THREE.Group()
  scene.add(turn)

  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const ink = shade.getContext('2d')!
  const fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, 'rgb(52 24 10 / .6)')
  fade.addColorStop(1, 'rgb(52 24 10 / 0)')
  ink.fillStyle = fade
  ink.fillRect(0, 0, 128, 128)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false }))
  shadow.position.set(0.02, -0.485, -0.02)
  scene.add(shadow)

  const loader = new THREE.TextureLoader()
  const colour = () => ({ value: new THREE.Vector4() })
  const build = async (look: Dress['look']) => {
    const [map, depth, mask] = await Promise.all([`${look}-large`, `${look}-depth`, `${look}-dye`].map((f) => loader.loadAsync(`/images/${f}.webp`)))
    map!.colorSpace = THREE.SRGBColorSpace
    map!.anisotropy = 8
    const uniforms = { uMap: { value: map }, uDepth: { value: depth }, uMask: { value: mask }, uTime: { value: 0 }, uRef: { value: SIZE[look][1] }, uShirtA: colour(), uShirtB: colour(), uTrouserA: colour(), uTrouserB: colour(), uShirtRun: { value: 1 }, uTrouserRun: { value: 1 } }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE[look][0], 1, 40, 110), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, side: THREE.DoubleSide }))
    mesh.visible = false
    return mesh
  }
  type Figure = Awaited<ReturnType<typeof build>>
  const figures: Partial<Record<Dress['look'], Figure>> = {}
  const loading: Partial<Record<Dress['look'], Promise<void>>> = {}

  let want: Dress | null = null
  let shown: Dress['look'] | null = null
  const worn: Partial<Record<Dress['look'], Dress>> = {}
  const tint = new THREE.Color()
  const put = (v: THREE.Vector4, hex: string | null) => { if (hex) { tint.set(hex); v.set(tint.r, tint.g, tint.b, 1) } else v.set(0, 0, 0, 0) }
  const apply = (now: boolean) => {
    const fig = want && figures[want.look]
    if (!want || !fig) return
    const before = worn[want.look]
    const u = fig.material.uniforms as unknown as Record<string, { value: THREE.Vector4 }> & Record<'uShirtRun' | 'uTrouserRun', { value: number }>
    for (const [part, A, B, run] of [['shirt', 'uShirtA', 'uShirtB', 'uShirtRun'], ['trouser', 'uTrouserA', 'uTrouserB', 'uTrouserRun']] as const) {
      if (before && before[part] === want[part]) continue
      u[A]!.value.copy(u[B]!.value)
      put(u[B]!.value, want[part])
      u[run].value = before && !now && !reduced ? 0 : 1
    }
    worn[want.look] = want
  }

  let spin = 0 // Extra turn while one figure takes the other's place.
  let angle = 0
  let pull = 0
  let drag = -1
  let x = 0
  const down = (e: PointerEvent) => { drag = e.pointerId; x = e.clientX; host.setPointerCapture(drag) }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== drag) return
    pull = THREE.MathUtils.clamp(pull + (e.clientX - x) * 0.006, -0.75, 0.75)
    x = e.clientX
  }
  const up = () => { drag = -1 }
  host.addEventListener('pointerdown', down)
  host.addEventListener('pointermove', move)
  host.addEventListener('pointerup', up)
  host.addEventListener('pointercancel', up)

  const fit = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // The whole figure, head to shoe, whatever the shape of the stage.
    const tall = Math.max(1.12, 0.5 / camera.aspect)
    camera.position.z = tall / 2 / Math.tan((camera.fov * Math.PI) / 360)
    // The shoes stay on the floor of a tall stage.
    camera.position.y = tall / 2 - 0.5 - tall * 0.05
    camera.updateProjectionMatrix()
  })
  fit.observe(host)

  let last = 0
  renderer.setAnimationLoop((ms) => {
    const dt = Math.min((ms - last) / 1000, 0.05)
    last = ms
    const time = ms / 1000
    if (want && want.look !== shown && figures[want.look]) {
      spin = reduced || !shown ? Math.PI / 2 : spin + dt * 8
      if (spin >= Math.PI / 2) {
        if (shown) figures[shown]!.visible = false
        shown = want.look
        figures[shown]!.visible = true
        spin = reduced ? 0 : -Math.PI / 2
      }
    } else spin = THREE.MathUtils.damp(spin, 0, 7, dt)
    if (drag < 0) pull = THREE.MathUtils.damp(pull, 0, 1.6, dt)
    angle = THREE.MathUtils.damp(angle, pull + (reduced || drag >= 0 ? 0 : Math.sin(time * 0.7) * 0.2), 9, dt)
    turn.rotation.y = angle + spin
    shadow.scale.x = 0.35 + 0.65 * Math.abs(Math.cos(turn.rotation.y))
    shadow.visible = shown !== null
    const fig = shown && figures[shown]
    if (fig) {
      const u = fig.material.uniforms
      u.uTime!.value = reduced ? 0 : time
      u.uShirtRun!.value = Math.min(1, u.uShirtRun!.value + dt * 1.5)
      u.uTrouserRun!.value = Math.min(1, u.uTrouserRun!.value + dt * 1.2)
    }
    renderer.render(scene, camera)
  })

  return {
    /** Answers once the figure is ready to be seen. */
    async wear(next: Dress): Promise<void> {
      want = next
      loading[next.look] ??= build(next.look).then((m) => { figures[next.look] = m; turn.add(m) })
      await loading[next.look]
      apply(shown !== next.look)
    },
    stop() {
      renderer.setAnimationLoop(null)
      fit.disconnect()
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('pointercancel', up)
      for (const m of Object.values(figures)) {
        for (const k of ['uMap', 'uDepth', 'uMask']) (m.material.uniforms[k]!.value as THREE.Texture).dispose()
        m.geometry.dispose()
        m.material.dispose()
      }
      shadow.material.map!.dispose()
      shadow.material.dispose()
      shadow.geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
