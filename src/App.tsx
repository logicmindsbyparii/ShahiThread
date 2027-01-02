import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { lockScroll, useScroll } from './animations/useScroll'
import { Closing } from './components/Closing'
import { Collection } from './components/Collection'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { WhatsAppFloat } from './components/WhatsAppFloat'
import { Loader } from './components/Loader'
import { Looks } from './components/Looks'
import { Needle } from './components/Needle'
import { Shop } from './shop/Shop'
import { useShop } from './shop/store'
import { useDevice } from './hooks/useDevice'

const Experience = lazy(() => import('./three/Experience'))

/** If the 3D scene fails for any reason, the page carries on without it. */
class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override componentDidCatch() {
    this.props.onFail()
  }
  override render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  const { quality, webgl: supported, reduced } = useDevice()
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState(0)
  const webgl = supported && !failed
  const { view } = useShop()
  const done = ready || !webgl
  const onReady = useCallback(() => setReady(true), [])
  // The count starts again for each batch of pictures; the line only ever moves forward.
  const onProgress = useCallback((percent: number) => setProgress((p) => Math.max(p, percent)), [])
  const onFail = useCallback(() => setFailed(true), [])

  useScroll(reduced, webgl)
  useEffect(() => lockScroll(!done), [done, reduced, webgl])

  return (
    <div className={webgl ? undefined : 'static-world'}>
      {webgl && (
        <SceneGuard onFail={onFail}>
          <Suspense fallback={null}>
            <Experience quality={quality} onReady={onReady} onProgress={onProgress} />
          </Suspense>
        </SceneGuard>
      )}
      <Loader done={done} progress={progress} />
      <Header />
      <main key={webgl ? '3d' : 'static'}>
        <Hero reduced={reduced} webgl={webgl} />
        <Looks reduced={reduced} webgl={webgl} />
        <Collection reduced={reduced} webgl={webgl} />
        <Closing webgl={webgl} />
      </main>
      <Footer webgl={webgl} reduced={reduced} quality={quality} />
      <Needle />
      <WhatsAppFloat />
      {view && <Shop view={view} />}
    </div>
  )
}
