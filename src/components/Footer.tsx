import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'
import { brand, footer } from '../config'
import { useReducedMotion } from '../lib/useMediaQuery'
import { BrandIcon } from './BrandIcon'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/** The brand name across the whole screen. Its letters rise one after another. */
export function Footer() {
  const root = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      if (reduced) return
      gsap.from('[data-letter]', {
        yPercent: 45,
        opacity: 0,
        duration: 1.1,
        ease: 'power4.out',
        stagger: 0.09,
        scrollTrigger: { trigger: '[data-word]', start: 'top 85%', once: true },
      })
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  )

  return (
    <footer ref={root} className="relative overflow-hidden bg-bg pt-10">
      <p
        data-word
        aria-hidden="true"
        className="flex justify-center text-[41vw] leading-[0.95] font-bold tracking-[-0.055em] whitespace-nowrap select-none"
      >
        {[...brand.name].map((letter, i) => (
          <span
            key={i}
            data-letter
            // side padding keeps the tight spacing from cutting the letters' edges
            className="-mx-[0.06em] bg-clip-text px-[0.06em] pb-[0.12em] text-transparent"
            style={{ backgroundImage: `linear-gradient(${footer.gradient.top} 38%, ${footer.gradient.bottom} 88%)` }}
          >
            {letter}
          </span>
        ))}
      </p>
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-8 md:px-10">
        <a href="#top" className="flex min-h-11 items-center gap-2 text-xl font-semibold tracking-[-0.04em]">
          <BrandIcon className="size-7" />
          {brand.name}
        </a>
        <p className="text-sm text-muted">{footer.note}</p>
      </div>
    </footer>
  )
}
