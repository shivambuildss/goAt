import { lazy, Suspense, useRef, type ReactNode } from 'react'
import { storyScreens, useStory } from '../lib/useStory'
import type { SceneProps } from '../three/Scene'
import { useInView } from '../lib/useInView'
import { ErrorBoundary } from './ErrorBoundary'
import { StorySteps } from './StorySteps'

const Scene = lazy(() => import('../three/Scene'))

interface Props extends Omit<SceneProps, 'active'> {
  /** The 3D scene could not run, e.g. no WebGL. */
  onError: () => void
  /** The hero (and its Buy button) has faded out, or is back. */
  onHeroGone: (gone: boolean) => void
  children: ReactNode
}

/**
 * Hero and scroll story. The tall outer box sets the scroll length; the inner box
 * is pinned with CSS sticky, so it cannot jump and releases into the next section.
 */
export function Stage({ children, onError, onHeroGone, ...scene }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const onScreen = useInView(root, '20% 0px')
  useStory(root, scene.ready, onHeroGone)

  return (
    <div ref={root} id="top" className="relative" style={{ height: `${(storyScreens + 1) * 100}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" aria-hidden="true">
          <ErrorBoundary fallback={null} onError={onError}>
            <Suspense fallback={null}>
              <Scene {...scene} active={onScreen} />
            </Suspense>
          </ErrorBoundary>
          {/* The floor ends in black, so there is no line when the canvas scrolls away */}
          <div className="absolute inset-x-0 bottom-0 h-[14%] bg-linear-to-t from-bg to-transparent" />
        </div>
        <div data-story-hero className="absolute inset-0">
          {children}
        </div>
        <StorySteps />
      </div>
    </div>
  )
}
