import { useProgress } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { Headphone } from './Headphone'
import { HeroRig } from './HeroRig'
import { Studio } from './Studio'

export interface SceneProps {
  ready: boolean
  /** Called once the full scene has really been drawn, not just loaded. */
  onReady: () => void
  /** 0 to 1 */
  onProgress: (progress: number) => void
}

function ReadySignal({ onReady }: Pick<SceneProps, 'onReady'>) {
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 4) onReady()
  })
  return null
}

/** Everything that needs three.js. Loaded as its own chunk, after the page shell. */
export default function Scene({ ready, onReady, onProgress }: SceneProps) {
  const progress = useProgress((s) => s.progress)
  useEffect(() => onProgress(progress / 100), [progress, onProgress])

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0.35, 6.2], fov: 32 }}>
      <Suspense fallback={null}>
        <Studio />
        <HeroRig play={ready}>
          <Headphone />
        </HeroRig>
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
