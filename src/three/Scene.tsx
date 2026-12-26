import { PerformanceMonitor, useProgress } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { quality } from '../config'
import { useIsCompact } from '../lib/useMediaQuery'
import { BrandWord } from './BrandWord'
import { Headphone } from './Headphone'
import { ModelRig } from './ModelRig'
import { Studio } from './Studio'

export interface SceneProps {
  ready: boolean
  /** False while scrolled out of view: drawing stops. */
  active: boolean
  /** The page opened mid-story, so the intro is not played. */
  skipIntro: boolean
  /** Called once the full scene has really been drawn, not just loaded. */
  onReady: () => void
  /** 0 to 1 */
  onProgress: (progress: number) => void
  /** Called when the particles leave the icon for the word. */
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
export default function Scene({ ready, active, skipIntro, onReady, onProgress, onFormed }: SceneProps) {
  const [settled, setSettled] = useState(false)
  const handleSettled = useCallback(() => setSettled(true), [])
  // Sharpness adapts: starts high, steps down on devices that cannot keep up
  const [sharpness, setSharpness] = useState(1)
  const { min, max: desktopMax, mobileMax } = quality.pixelRatio
  const max = useIsCompact() ? mobileMax : desktopMax
  const progress = useProgress((s) => s.progress)
  useEffect(() => onProgress(progress / 100), [progress, onProgress])

  return (
    <Canvas
      // Ignore the canvas moving on the page: only a real resize should rebuild anything
      resize={{ scroll: false }}
      // Always draws until ready, so the page can also open further down
      frameloop={active || !ready ? 'always' : 'never'}
      dpr={Math.min(window.devicePixelRatio, min + (max - min) * sharpness)}
      camera={{ position: [0, 0.35, 6.2], fov: 32 }}
    >
      {ready && active && (
        <PerformanceMonitor
          bounds={() => quality.fps}
          onDecline={() => setSharpness((s) => Math.max(0, s - 0.5))}
        />
      )}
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
