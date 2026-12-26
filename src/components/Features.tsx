import { useRef, useState, type PointerEvent } from 'react'
import { features } from '../config'
import { useInView } from '../lib/useInView'
import { useReducedMotion } from '../lib/useMediaQuery'
import { useReveal } from '../lib/useReveal'

const { slides, seconds } = features
const GAP = 16

/** Wide cards that move on by themselves. The bar of the current card is also the timer. */
export function Features() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const drag = useRef<{ x: number; id: number } | null>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()
  const onScreen = useInView(root)
  useReveal(root)

  const automatic = !paused && !reduced
  const goTo = (i: number) => setIndex((i + slides.length) % slides.length)

  const slide = (pixels: number, animate: boolean) => {
    const el = track.current!
    el.style.transitionDuration = animate ? '' : '0s'
    el.style.setProperty('--drag', `${pixels}px`)
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, id: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (drag.current?.id === e.pointerId) slide(e.clientX - drag.current.x, false)
  }
  const onUp = (e: PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return
    const moved = e.type === 'pointerup' ? e.clientX - drag.current.x : 0
    drag.current = null
    slide(0, true)
    if (moved < -50 && index < slides.length - 1) goTo(index + 1)
    if (moved > 50 && index > 0) goTo(index - 1)
  }

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-labelledby="features-title"
      className="overflow-x-clip bg-bg py-24 md:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id="features-title" data-rise className="text-[clamp(2rem,3.6vw,3.5rem)] leading-none font-semibold tracking-[-0.045em]">
          {features.headline}
        </h2>
        <div data-rise className="mt-10 md:mt-14">
          <ul
            ref={track}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="flex cursor-grab touch-pan-y transition-transform duration-900 ease-[cubic-bezier(0.65,0,0.15,1)] select-none active:cursor-grabbing"
            style={{
              gap: GAP,
              transform: `translate3d(calc(${index * -100}% - ${index * GAP}px + var(--drag, 0px)), 0, 0)`,
            }}
          >
            {slides.map((item, i) => {
              const current = i === index
              return (
                <li
                  key={item.image}
                  aria-label={`${i + 1} / ${slides.length}`}
                  aria-hidden={!current}
                  className="relative h-[clamp(30rem,74svh,36rem)] w-full shrink-0 overflow-hidden rounded-[1.75rem] md:h-[clamp(24rem,40vw,34rem)]"
                  style={{ background: item.background }}
                >
                  <img
                    src={item.image}
                    alt=""
                    width={1350}
                    height={960}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={`absolute right-0 bottom-0 h-[62%] w-auto max-w-none origin-bottom-right transition-transform duration-1200 ease-out md:h-full ${current ? 'scale-100' : 'scale-112'}`}
                  />
                  {/* On phones the picture fades out under the text. Painted over it: a mask is slow there. */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-[37%] h-[25%] md:hidden"
                    style={{ background: `linear-gradient(${item.background}, transparent)` }}
                  />
                  <p
                    className={`absolute inset-x-7 top-8 max-w-[17ch] text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.12] font-semibold tracking-[-0.03em] transition-[opacity,translate] duration-700 ease-out md:inset-x-auto md:top-1/2 md:left-12 md:-translate-y-1/2 ${current ? 'translate-x-0 opacity-100 delay-300' : 'translate-x-8 opacity-0'}`}
                  >
                    {item.text}
                  </p>
                </li>
              )
            })}
          </ul>

          <div className="mt-8 flex items-center justify-center gap-3">
            {!reduced && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play slides' : 'Pause slides'}
                className="grid size-12 cursor-pointer place-items-center rounded-full bg-white/12 transition-colors duration-200 hover:bg-white/20"
              >
                <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden="true">
                  {paused ? <path d="M4 2.2v11.6L13.6 8z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
                </svg>
              </button>
            )}
            <div className="flex h-12 items-center rounded-full bg-white/12 px-2">
              {slides.map((item, i) => (
                <button
                  key={item.image}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Slide ${i + 1}: ${item.text}`}
                  aria-current={i === index}
                  className="grid h-12 w-11 cursor-pointer place-items-center rounded-full"
                >
                  <span className="block h-1 w-7 overflow-hidden rounded-full bg-white/30">
                    {i === index && (
                      <span
                        onAnimationEnd={() => goTo(index + 1)}
                        className="block size-full origin-left rounded-full bg-fg"
                        style={
                          automatic
                            ? {
                                animation: `slide-timer ${seconds}s linear both`,
                                animationPlayState: onScreen ? 'running' : 'paused',
                              }
                            : undefined
                        }
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
