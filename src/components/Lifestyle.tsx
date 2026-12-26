import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, useState } from 'react'
import { lifestyle } from '../config'
import { followScroll } from '../lib/followScroll'
import { useReducedMotion } from '../lib/useMediaQuery'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const { early, play, textAt, text, hold, maxSpeed } = lifestyle.scroll

/** Upright phones, whose view fits inside the cropped video. */
const isUprightPhone = () => window.matchMedia('(max-width: 767px) and (max-aspect-ratio: 9/13)').matches

/** Full-width video, pinned with CSS sticky. It never plays by itself: scrolling moves it. */
export function Lifestyle({ visible }: { /** False while the loader covers the page. */ visible: boolean }) {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)
  const [source] = useState(() => (isUprightPhone() ? lifestyle.videoMobile : lifestyle.video))
  const reduced = useReducedMotion()
  const visibleRef = useRef(visible)
  useEffect(() => {
    visibleRef.current = visible
  }, [visible])

  useGSAP(
    () => {
      if (reduced) return
      const player = video.current!
      const position = { progress: 0 }
      // One seek at a time: ask for the newest position once the last one is on screen
      const seek = () => {
        if (player.seeking || !(player.duration > 0)) return
        // Just short of the end, where some browsers show an empty frame
        const time = position.progress * (player.duration - 0.03)
        if (Math.abs(player.currentTime - time) > 0.008) player.currentTime = time
      }
      player.addEventListener('seeked', seek)
      player.addEventListener('loadeddata', seek)

      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: seek })
      timeline
        .fromTo(position, { progress: 0 }, { progress: 1, duration: play }, 0)
        .fromTo('[data-headline]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: text, ease: 'sine.out' }, textAt)
        .to({}, { duration: hold }, play)
      const trigger = ScrollTrigger.create({
        trigger: root.current,
        start: `top ${early * 100}%`,
        end: 'bottom bottom',
      })
      const stop = followScroll(timeline, trigger, () => !visibleRef.current, maxSpeed)
      return () => {
        stop()
        player.removeEventListener('seeked', seek)
        player.removeEventListener('loadeddata', seek)
      }
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  )

  // Download shortly before it is needed
  useEffect(() => {
    if (reduced) return
    const player = video.current!
    if (near) {
      // iPhones only load a video once it has been started, so start it and stop at once
      if (navigator.maxTouchPoints > 0) player.play().then(() => player.pause(), () => {})
      return
    }
    const loading = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '250% 0px',
    })
    loading.observe(player)
    return () => loading.disconnect()
  }, [near, reduced])

  return (
    <section
      ref={root}
      aria-labelledby="lifestyle-title"
      className="relative bg-bg"
      style={{ height: reduced ? '100svh' : `${(1 + play + hold - early) * 100}svh` }}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[74svh] wide:h-full">
          <video
            ref={video}
            src={near ? source : undefined}
            poster={lifestyle.poster}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            tabIndex={-1}
            aria-hidden="true"
            className="size-full object-cover object-[60%_30%] wide:object-[45%_30%]"
          />
          <div className="absolute inset-x-0 -bottom-px h-[45%] bg-linear-to-t from-bg from-8% to-transparent" />
        </div>
        {/* Beside his face when there is room, below it when there is not */}
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center px-5 pb-[11svh] text-center wide:items-center wide:justify-start wide:pb-0 wide:pl-[max(2.5rem,min(15.6vw,calc((100vw-1320px)/2)))] wide:text-left">
          <h2
            id="lifestyle-title"
            data-headline
            className="text-[clamp(2.25rem,4.4vw,5rem)] leading-[0.98] font-semibold tracking-[-0.05em] whitespace-pre-line"
          >
            {lifestyle.headline}
          </h2>
        </div>
      </div>
    </section>
  )
}
