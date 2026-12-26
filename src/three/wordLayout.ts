import { brand, particles } from '../config'

export interface WordLayout {
  /** Sharp text, drawn at screen resolution. */
  canvas: HTMLCanvasElement
  /** Box of the canvas in CSS pixels, relative to the screen center, y up. */
  box: { x: number; y: number; width: number; height: number }
  /** Vertical range of the gradient, same space as the box. */
  top: number
  bottom: number
  /** x, y pairs spread evenly over the letters, same space as the box. */
  points: Float32Array
}

const font = (px: number) => `${particles.text.weight} ${px}px "Geist Variable", system-ui, sans-serif`

export const loadWordFont = () => document.fonts.load(font(100), brand.name)

/**
 * Places the letters around the headphone and returns both the sharp text and the
 * points the particles fly to. Both come from one layout, so they line up exactly.
 */
export function layoutWord(
  screen: { width: number; height: number; dpr: number },
  compact: boolean,
  count: number,
): WordLayout {
  const { groups, gradient, letterSpacing } = particles.text
  const { size, screenWidth, maxScreenWidth, minGap, maxGap, x, baseline } =
    particles.text[compact ? 'mobile' : 'desktop']

  // Measure visible ink per letter group at 100px, then work in em
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font(100)
  measure.letterSpacing = `${letterSpacing * 100}px`
  const ink = groups.map((text) => {
    const m = measure.measureText(text)
    return {
      text,
      left: -m.actualBoundingBoxLeft / 100,
      width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100,
      ascent: m.actualBoundingBoxAscent / 100,
      descent: m.actualBoundingBoxDescent / 100,
    }
  })
  const lettersEm = ink.reduce((sum, g) => sum + g.width, 0)
  const joins = Math.max(1, groups.length - 1)

  let em = size * screen.height
  let gap = (screenWidth * screen.width - lettersEm * em) / joins
  gap = Math.min(maxGap * em, Math.max(minGap * em, gap))
  const natural = lettersEm * em + gap * (groups.length - 1)
  const shrink = Math.min(1, (maxScreenWidth * screen.width) / natural)
  em *= shrink
  gap *= shrink

  const pad = Math.ceil(em * 0.03)
  const ascent = Math.max(...ink.map((g) => g.ascent)) * em
  const descent = Math.max(...ink.map((g) => g.descent)) * em
  const width = natural * shrink + pad * 2
  const height = ascent + descent + pad * 2
  const box = {
    x: x * screen.height,
    y: screen.height * (0.5 - baseline) + (ascent - descent) / 2,
    width,
    height,
  }

  const draw = (scale: number, fill: (ctx: CanvasRenderingContext2D) => string | CanvasGradient) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.scale(canvas.width / width, canvas.height / height)
    ctx.font = font(em)
    ctx.letterSpacing = `${letterSpacing * em}px`
    ctx.fillStyle = fill(ctx)
    let cursor = pad
    for (const g of ink) {
      ctx.fillText(g.text, cursor - g.left * em, pad + ascent)
      cursor += g.width * em + gap
    }
    return { canvas, ctx }
  }

  const { canvas } = draw(Math.min(screen.dpr, 4096 / width), (ctx) => {
    const g = ctx.createLinearGradient(0, pad, 0, pad + ascent + descent)
    g.addColorStop(0, gradient.top)
    g.addColorStop(1, gradient.bottom)
    return g
  })

  // Collect every filled pixel, then pick evenly spaced ones
  const sample = draw(Math.min(1, 900 / width), () => '#fff')
  const { width: sw, height: sh } = sample.canvas
  const pixels = sample.ctx.getImageData(0, 0, sw, sh).data
  const filled: number[] = []
  for (let i = 0; i < sw * sh; i++) if (pixels[i * 4 + 3] > 140) filled.push(i)
  const points = new Float32Array(count * 2)
  for (let i = 0; i < count && filled.length; i++) {
    const p = filled[Math.floor(((i + Math.random()) / count) * filled.length)]
    points[i * 2] = box.x + (((p % sw) + Math.random()) / sw - 0.5) * width
    points[i * 2 + 1] = box.y + (0.5 - (Math.floor(p / sw) + Math.random()) / sh) * height
  }

  return {
    canvas,
    box,
    top: box.y + height / 2 - pad,
    bottom: box.y - height / 2 + pad,
    points,
  }
}
