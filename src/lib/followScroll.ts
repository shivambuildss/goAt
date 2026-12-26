import gsap from 'gsap'
import type { ScrollTrigger } from 'gsap/ScrollTrigger'
import { story } from '../config'

/**
 * Plays a paused timeline from a ScrollTrigger's progress, like a soft spring: it
 * speeds up and slows down gently instead of starting and stopping at once. A speed
 * limit makes jumps play as movement. Timeline time is measured in screen heights,
 * same as the scroll distance. Returns a function that stops it.
 */
export function followScroll(
  timeline: gsap.core.Timeline,
  trigger: ScrollTrigger,
  /** True to match the scroll position at once, without trailing. */
  instant: () => boolean,
  /** Fastest it may play, in screen heights per second. */
  maxSpeed = story.scroll.maxSpeed,
) {
  // Critically damped spring: as quick as it can be without swinging past the target
  const { smoothing } = story.scroll
  const stiffness = 2 / smoothing
  let speed = 0

  const follow = (_time: number, deltaMs: number) => {
    const target = trigger.progress * timeline.duration()
    const now = timeline.time()
    const left = target - now
    if (left === 0 && speed === 0) return
    if (instant() || (Math.abs(left) < 0.0005 && Math.abs(speed) < 0.01)) {
      speed = 0
      timeline.time(target)
      return
    }
    const delta = Math.min(deltaMs / 1000, 0.1)
    if (delta <= 0) return
    // Pulling from no further than this keeps the speed under the limit
    const reach = maxSpeed * smoothing
    const offset = gsap.utils.clamp(-reach, reach, -left)
    const pull = (speed + stiffness * offset) * delta
    const decay = Math.exp(-stiffness * delta)
    let next = now - offset + (offset + pull) * decay
    speed = (speed - stiffness * pull) * decay
    if (left > 0 === next > target) {
      next = target
      speed = 0
    }
    timeline.time(next)
  }
  gsap.ticker.add(follow)
  return () => gsap.ticker.remove(follow)
}
