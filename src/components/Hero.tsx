import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { hero, product } from '../config'
import { formattedPrice } from '../lib/format'
import { useReducedMotion } from '../lib/useMediaQuery'
import { BuyButton } from './BuyButton'

export function Hero({ play, skipIntro }: { play: boolean; skipIntro: boolean }) {
  const root = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      if (reduced || skipIntro) return
      gsap.set('[data-reveal]', { autoAlpha: 0, y: 28 })
      if (!play) return
      gsap.to('[data-reveal]', {
        autoAlpha: 1,
        y: 0,
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.12,
      })
    },
    { scope: root, dependencies: [play, reduced, skipIntro], revertOnUpdate: true },
  )

  return (
    <section ref={root} className="flex h-full flex-col justify-end">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col items-center gap-7 px-5 pb-10 text-center md:flex-row md:items-end md:justify-between md:px-10 md:pb-14 md:text-left">
        <div data-reveal>
          <h1 className="max-w-[9ch] text-[clamp(1.65rem,3.6vw,3.45rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance">
            {hero.headline}
          </h1>
        </div>
        <div
          data-reveal
          className="flex flex-col items-center gap-5 md:items-end md:text-right"
        >
          <p className="text-lg leading-snug text-muted">
            <span className="block font-medium text-fg">{product.name}</span>
            {hero.subline}
          </p>
          <div className="flex items-center gap-6">
            <p className="text-2xl font-medium tracking-[-0.03em] tabular-nums">{formattedPrice}</p>
            <BuyButton />
          </div>
        </div>
      </div>
    </section>
  )
}
