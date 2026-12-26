import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'
import { useReducedMotion } from './useMediaQuery'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/** Everything marked [data-rise] inside `root` rises into place once, neighbours one after another. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion()
  useGSAP(
    () => {
      if (reduced) return
      const items = gsap.utils.toArray<HTMLElement>('[data-rise]')
      gsap.set(items, { opacity: 0, y: 64 })
      ScrollTrigger.batch(items, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
      })
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  )
}
