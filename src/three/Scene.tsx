import { useProgress } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BrandWord } from './BrandWord'
import { Headphone } from './Headphone'
import { ModelRig } from './ModelRig'
import { Studio } from './Studio'

export interface SceneProps {
  ready: boolean
  /** The page opened mid-story, so the intro is not played. */
  skipIntro: boolean
  /** Called once the full scene has really been drawn, not just loaded. */
  onReady: () => void
  /** 0 to 1 */
  onProgress: (progress: number) => void
  /** Called when the particles have formed the brand name. */
  onFormed: () => void
}

function ReadySignal({ onReady }: Pick<SceneProps, 'onReady'>) {
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 4) onReady()
  })
  return null
}

/** Everything that needs three.js. Loaded as its own chunk, after the page shell. */
export default function Scene({ ready, skipIntro, onReady, onProgress, onFormed }: SceneProps) {
  const [settled, setSettled] = useState(false)
  const handleSettled = useCallback(() => setSettled(true), [])
  const progress = useProgress((s) => s.progress)
  useEffect(() => onProgress(progress / 100), [progress, onProgress])

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0.35, 6.2], fov: 32 }}>
      <Suspense fallback={null}>
        <Studio />
        <BrandWord play={settled} skipIntro={skipIntro} onFormed={onFormed} />
        <ModelRig play={ready} skipIntro={skipIntro} onSettled={handleSettled}>
          <Headphone />
        </ModelRig>
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
