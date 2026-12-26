import { lazy, Suspense, type ReactNode } from 'react'
import type { SceneProps } from '../three/Scene'
import { ErrorBoundary } from './ErrorBoundary'

const Scene = lazy(() => import('../three/Scene'))

/** Sticky full-screen canvas with page sections scrolling over it. */
export function Stage({ children, ...scene }: SceneProps & { children: ReactNode }) {
  return (
    <div className="relative">
      <div className="sticky top-0 h-svh" aria-hidden="true">
        <ErrorBoundary fallback={null} onError={scene.onReady}>
          <Suspense fallback={null}>
            <Scene {...scene} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <div className="relative z-10 -mt-[100svh]">{children}</div>
    </div>
  )
}
