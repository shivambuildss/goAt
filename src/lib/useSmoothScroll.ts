import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef } from 'react'
import { scrolling } from '../config'
import { useReducedMotion } from './useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

/**
 * The only scroll loop in the app. Lenis runs on GSAP's ticker and reports every
 * scroll to ScrollTrigger, so both always read the same position in the same frame.
 */
export function useSmoothScroll(locked: boolean) {
  const reduced = useReducedMotion()
  const lenisRef = useRef<Lenis | null>(null)
  const lockedRef = useRef(locked)

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({
      autoRaf: false,
      anchors: true,
      wheelMultiplier: scrolling.sensitivity,
      lerp: scrolling.response,
    })
    lenisRef.current = lenis
    if (lockedRef.current) lenis.stop()

    const tick = (seconds: number) => lenis.raf(seconds * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [reduced])

  useEffect(() => {
    lockedRef.current = locked
    if (locked) lenisRef.current?.stop()
    else lenisRef.current?.start()
  }, [locked])
}
