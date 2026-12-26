import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { colorways, finishImage, picker, product } from '../config'
import { formattedPrice } from '../lib/format'
import { useInView } from '../lib/useInView'
import { useIsCompact } from '../lib/useMediaQuery'
import { useReveal } from '../lib/useReveal'
import { BuyButton } from './BuyButton'
import { ErrorBoundary } from './ErrorBoundary'

const PickerScene = lazy(() => import('../three/PickerScene'))

/** Live 3D headphone in the chosen color, with price and Buy. */
export function ColorPicker() {
  const root = useRef<HTMLElement>(null)
  const [color, setColor] = useState(colorways[0])
  const near = useInView(root, '100% 0px')
  const onScreen = useInView(root)
  const compact = useIsCompact()
  // Built once when first needed, then kept
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    if (near) setWanted(true)
  }, [near])
  useReveal(root)

  return (
    <section ref={root} id="buy" aria-labelledby="picker-title" className="bg-bg pt-12 md:pt-20">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div
          data-rise
          className="grid items-center overflow-hidden rounded-[1.75rem] bg-[#111113] md:min-h-[clamp(28rem,40vw,36rem)] md:grid-cols-[1.15fr_1fr]"
        >
          <div className="relative h-[22rem] md:h-full" role="img" aria-label={`${product.name}, ${color.name}`}>
            {/* Phones fade between ready-made pictures: a second 3D scene made scrolling stutter */}
            {wanted &&
              compact &&
              colorways.map((option) => (
                <img
                  key={option.id}
                  src={finishImage(option.id)}
                  alt=""
                  decoding="async"
                  className={`absolute inset-0 size-full object-contain transition duration-500 ease-out motion-reduce:transition-none ${option.id === color.id ? '' : 'scale-95 opacity-0'}`}
                />
              ))}
            {wanted && !compact && (
              <ErrorBoundary
                fallback={<img src={finishImage(color.id)} alt="" className="absolute inset-0 size-full object-contain" />}
              >
                <Suspense fallback={null}>
                  <PickerScene color={color} active={onScreen} />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
          <div className="px-7 pt-2 pb-10 md:px-10 md:py-12">
            <h2 id="picker-title" className="text-[clamp(2.25rem,3.8vw,3.75rem)] leading-none font-semibold tracking-[-0.05em]">
              {product.name}
            </h2>
            <p className="mt-4 max-w-[32ch] text-lg leading-snug text-muted">{picker.text}</p>
            <fieldset className="mt-8">
              <legend className="sr-only">{picker.legend}</legend>
              <div className="-ml-1.5 flex">
                {colorways.map((option) => (
                  <label key={option.id} className="relative grid size-12 cursor-pointer place-items-center">
                    <input
                      type="radio"
                      name="color"
                      value={option.id}
                      checked={option.id === color.id}
                      onChange={() => setColor(option)}
                      className="peer absolute inset-0 cursor-pointer appearance-none rounded-full outline-none"
                    />
                    <span className="pointer-events-none absolute size-9 rounded-full ring-1 ring-white/20 transition-shadow duration-200 peer-checked:ring-2 peer-checked:ring-accent-hover peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-fg" />
                    <span
                      className="pointer-events-none size-7 rounded-full transition-transform duration-200 peer-checked:scale-90"
                      style={{ background: option.swatch }}
                    />
                    <span className="sr-only">{option.name}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 font-medium" aria-hidden="true">
                {color.name}
              </p>
            </fieldset>
            <div className="mt-8 flex items-center gap-6">
              <p className="text-3xl font-medium tracking-[-0.03em] tabular-nums">{formattedPrice}</p>
              <BuyButton />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
