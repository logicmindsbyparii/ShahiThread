import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { lockScroll, useScroll } from './animations/useScroll'
import { Closing } from './components/Closing'
import { Collection } from './components/Collection'
import { Fabric } from './components/Fabric'
import { FlaxStory } from './components/FlaxStory'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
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
  const onFail = useCallback(() => setFailed(true), [])

  useScroll(reduced, webgl)
  useEffect(() => lockScroll(!done), [done, reduced, webgl])

  return (
    <div className={webgl ? undefined : 'static-world'}>
      {webgl && (
        <SceneGuard onFail={onFail}>
          <Suspense fallback={null}>
            <Experience quality={quality} onReady={onReady} onProgress={setProgress} />
          </Suspense>
        </SceneGuard>
      )}
      <Loader done={done} progress={progress} />
      <Header />
      <main key={webgl ? '3d' : 'static'}>
        <Hero reduced={reduced} webgl={webgl} />
        <Fabric reduced={reduced} />
        <Looks reduced={reduced} webgl={webgl} />
        <FlaxStory reduced={reduced} />
        <Collection reduced={reduced} webgl={webgl} />
        <Closing webgl={webgl} />
      </main>
      <Footer webgl={webgl} reduced={reduced} quality={quality} />
      <Needle />
      {view && <Shop view={view} />}
    </div>
  )
}
