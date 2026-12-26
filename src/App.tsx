import { useCallback, useState } from 'react'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Loader } from './components/Loader'
import { Nav } from './components/Nav'
import { NextSection } from './components/NextSection'
import { Stage } from './components/Stage'
import { useScrollMemory } from './lib/useScrollMemory'
import { useSmoothScroll } from './lib/useSmoothScroll'

export default function App() {
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState(0)
  const [formed, setFormed] = useState(false)
  const [heroGone, setHeroGone] = useState(false)
  const [skipIntro, setSkipIntro] = useState(false)
  const handleReady = useCallback(() => {
    // After a refresh further down, the browser restores the scroll position
    setSkipIntro(window.scrollY > window.innerHeight * 0.1)
    setReady(true)
  }, [])
  const handleFormed = useCallback(() => setFormed(true), [])
  // Without 3D there is no intro to wait for
  const handleError = useCallback(() => {
    setReady(true)
    setFormed(true)
  }, [])
  useScrollMemory()
  useSmoothScroll(!ready)

  return (
    <>
      <Loader ready={ready} progress={progress} />
      <Nav showBuy={heroGone} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Stage
          ready={ready}
          skipIntro={skipIntro}
          onReady={handleReady}
          onProgress={setProgress}
          onFormed={handleFormed}
          onError={handleError}
          onHeroGone={setHeroGone}
        >
          <Hero play={formed} skipIntro={skipIntro} />
        </Stage>
        <NextSection />
      </main>
      <Footer />
    </>
  )
}
