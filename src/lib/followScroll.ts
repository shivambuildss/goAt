import gsap from 'gsap'
import type { ScrollTrigger } from 'gsap/ScrollTrigger'
import { story } from '../config'

/**
 * Plays a paused timeline from a ScrollTrigger's progress, trailing slightly behind
 * with a speed limit, so jumps play as movement. Timeline time is measured in screen
 * heights, same as the scroll distance. Returns a function that stops it.
 */
export function followScroll(
  timeline: gsap.core.Timeline,
  trigger: ScrollTrigger,
  /** True to match the scroll position at once, without trailing. */
  instant: () => boolean,
  /** Fastest it may play, in screen heights per second. */
  maxSpeed = story.scroll.maxSpeed,
) {
  const follow = (_time: number, deltaMs: number) => {
    const target = trigger.progress * timeline.duration()
    const now = timeline.time()
    const left = target - now
    if (left === 0) return
    if (instant() || Math.abs(left) < 0.0005) {
      timeline.time(target)
      return
    }
    const delta = Math.min(deltaMs / 1000, 0.1)
    const ease = left * (1 - Math.exp(-delta / story.scroll.smoothing))
    const limit = maxSpeed * delta
    timeline.time(now + gsap.utils.clamp(-limit, limit, ease))
  }
  gsap.ticker.add(follow)
  return () => gsap.ticker.remove(follow)
}
