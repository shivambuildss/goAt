import { useEffect, useRef, useState } from 'react'
import { everyday } from '../config'
import { useReducedMotion } from '../lib/useMediaQuery'
import { useReveal } from '../lib/useReveal'

function Arrow({ label, flip, disabled, onClick }: { label: string; flip?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      // stays focusable at the ends, so keyboard focus is not lost
      aria-disabled={disabled}
      onClick={onClick}
      className="grid size-12 cursor-pointer place-items-center rounded-full bg-white/12 transition-[background-color,opacity] duration-200 hover:bg-white/20 aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-white/12"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-5 fill-none stroke-current stroke-2 ${flip ? '-scale-x-100' : ''}`}>
        <path d="m9 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

/** Five tall cards in a row that scrolls sideways when they do not fit. */
export function Everyday() {
  const root = useRef<HTMLElement>(null)
  const row = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState({ start: true, end: false })
  const reduced = useReducedMotion()
  useReveal(root)

  useEffect(() => {
    const el = row.current!
    const update = () => {
      const start = el.scrollLeft < 8
      const end = el.scrollLeft > el.scrollWidth - el.clientWidth - 8
      setEnds((old) => (old.start === start && old.end === end ? old : { start, end }))
    }
    const resize = new ResizeObserver(update)
    resize.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      resize.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [])

  const move = (direction: 1 | -1) => {
    const el = row.current!
    const card = el.firstElementChild!.getBoundingClientRect().width + 16
    const count = Math.max(1, Math.floor(el.clientWidth / card) - 1)
    el.scrollBy({ left: direction * card * count, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <section ref={root} aria-labelledby="everyday-title" className="overflow-x-clip bg-bg py-24 md:py-36">
      <h2
        id="everyday-title"
        data-rise
        className="px-5 text-center text-[clamp(2.5rem,5vw,5rem)] leading-[0.98] font-semibold tracking-[-0.05em] whitespace-pre-line"
      >
        {everyday.headline}
      </h2>
      <ul
        ref={row}
        tabIndex={0}
        aria-labelledby="everyday-title"
        className="mt-14 flex snap-x snap-mandatory scroll-px-(--side) gap-4 overflow-x-auto px-(--side) py-2 [--side:max(1.25rem,calc((100vw-1320px)/2))] [scrollbar-width:none] md:mt-20 md:[--side:max(2.5rem,calc((100vw-1320px)/2))]"
      >
        {everyday.cards.map((card) => (
          <li key={card.label} data-rise className="w-[min(78vw,19rem)] shrink-0 snap-start">
            <div
              className="group relative aspect-[400/624] overflow-hidden rounded-[1.75rem]"
              style={{ background: `linear-gradient(${card.background.join()})` }}
            >
              <img
                src={card.image}
                alt=""
                width={card.photo ? 920 : 600}
                height={card.photo ? 1080 : 936}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={`absolute inset-x-0 bottom-0 w-full origin-bottom transition-transform duration-700 ease-out group-hover:scale-105 ${card.photo ? '[mask-image:linear-gradient(transparent,#000_22%)]' : ''}`}
              />
              <h3 className="absolute inset-x-5 top-7 text-center text-[1.85rem] leading-[1.02] font-semibold tracking-[-0.04em] whitespace-pre-line">
                {card.headline}
              </h3>
            </div>
            <p className="mt-4 px-2 text-[15px] leading-snug text-muted">
              <span className="font-semibold text-fg">{card.label}</span> {card.text}
            </p>
          </li>
        ))}
      </ul>
      <div className="mx-auto mt-8 flex max-w-[1400px] justify-end gap-3 px-5 md:px-10">
        <Arrow label={everyday.previous} flip disabled={ends.start} onClick={() => move(-1)} />
        <Arrow label={everyday.next} disabled={ends.end} onClick={() => move(1)} />
      </div>
    </section>
  )
}
