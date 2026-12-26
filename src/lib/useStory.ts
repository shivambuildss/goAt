import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, type RefObject } from 'react'
import { story } from '../config'
import { storyState } from './storyState'
import { useReducedMotion } from './useMediaQuery'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const { heroFade, travel, hold, outro } = story.scroll

/** Scroll distance of the whole story, in screen heights. */
export const storyScreens = heroFade + story.steps.length * (travel + hold) + outro

/**
 * One timeline for the whole story, driven by one ScrollTrigger. Every value is
 * a pure function of scroll, so it plays the same down, up, or after a refresh.
 * The timeline trails the scrollbar with a speed limit (a plain `scrub` has none),
 * so even a jump to the end plays as movement.
 * Expects [data-story-hero] and [data-story-step] inside `root`.
 */
export function useStory(
  root: RefObject<HTMLElement | null>,
  /** False while the loader covers the page: the story then follows scroll instantly. */
  visible: boolean,
  onHeroGone: (gone: boolean) => void,
) {
  const visibleRef = useRef(visible)
  useEffect(() => {
    visibleRef.current = visible
  }, [visible])
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const texts = gsap.utils.toArray<HTMLElement>('[data-story-step]')
      const rise = reduced ? 0 : 48
      gsap.set(texts, { opacity: 0, y: rise })

      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: 'none' },
        onUpdate: () => onHeroGone(timeline.time() >= heroFade),
      })

      timeline
        .fromTo('[data-story-hero]', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -rise, duration: heroFade * 0.7 }, 0)
        .fromTo(storyState, { word: 1 }, { word: 0, duration: heroFade * 0.75 }, heroFade * 0.25)

      texts.forEach((text, i) => {
        const start = heroFade + i * (travel + hold)
        const leave = start + travel + hold
        const leaveFor = i === texts.length - 1 ? outro : travel * 0.28
        // The first move starts while the hero is still fading, so scrolling responds at once
        const early = i === 0 ? heroFade * 0.5 : 0
        timeline
          .fromTo(
            storyState,
            { step: i },
            { step: i + 1, duration: travel + early, ease: 'sine.inOut', immediateRender: false },
            start - early,
          )
          .fromTo(
            text,
            { opacity: 0, y: rise },
            { opacity: 1, y: 0, duration: travel * 0.34, ease: 'sine.out', immediateRender: false },
            start + travel * 0.66,
          )
          .fromTo(
            text,
            { opacity: 1, y: 0 },
            { opacity: 0, y: -rise, duration: leaveFor, ease: 'sine.in', immediateRender: false },
            leave,
          )
      })

      const trigger = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
      })
      // Timeline time is measured in screen heights, same as the scroll distance
      const follow = (_time: number, deltaMs: number) => {
        const target = trigger.progress * timeline.duration()
        const now = timeline.time()
        const left = target - now
        if (left === 0) return
        if (reduced || !visibleRef.current || Math.abs(left) < 0.0005) {
          timeline.time(target)
          return
        }
        const delta = Math.min(deltaMs / 1000, 0.05)
        const ease = left * (1 - Math.exp(-delta / story.scroll.smoothing))
        const limit = story.scroll.maxSpeed * delta
        timeline.time(now + gsap.utils.clamp(-limit, limit, ease))
      }
      gsap.ticker.add(follow)

      return () => {
        gsap.ticker.remove(follow)
        storyState.step = 0
        storyState.word = 1
      }
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  )
}
