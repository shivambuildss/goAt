import { useCallback, useState } from 'react'
import { Hero } from './components/Hero'
import { Loader } from './components/Loader'
import { Nav } from './components/Nav'
import { Stage } from './components/Stage'
import { useSmoothScroll } from './lib/useSmoothScroll'

export default function App() {
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState(0)
  const handleReady = useCallback(() => setReady(true), [])
  useSmoothScroll(!ready)

  return (
    <>
      <Loader ready={ready} progress={progress} />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        <Stage ready={ready} onReady={handleReady} onProgress={setProgress}>
          <Hero play={ready} />
        </Stage>
      </main>
    </>
  )
}
