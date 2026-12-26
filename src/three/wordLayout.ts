import { brand, particles } from '../config'
import { ICON_SIZE, iconPath } from '../lib/brandIcon'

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
 * How much empty space each side of a letter has, in em: the average distance from
 * the letter's edge, over the height it shares with its neighbour. An "o" has a little,
 * the slope of an "A" a lot. Deep notches count only up to a limit.
 */
function sideSpace(letter: string, left: number, width: number, sharedHeight: number) {
  const px = 200
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * px) + 2
  canvas.height = Math.ceil(sharedHeight * px)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.font = font(px)
  ctx.fillText(letter, 1 - left * px, canvas.height)
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const limit = 0.3 * px
  const total = [0, 0]
  for (let y = 0; y < canvas.height; y++) {
    const filled = (x: number) => data[(y * canvas.width + x) * 4 + 3] > 128
    let a = 0
    while (a < limit && !filled(a)) a++
    let b = 0
    while (b < limit && !filled(canvas.width - 1 - b)) b++
    total[0] += a
    total[1] += b
  }
  return total.map((sum) => sum / canvas.height / px)
}

/**
 * Points spread evenly over everything drawn on a canvas, ordered left to right.
 * That order pairs up nearby points when one shape morphs into another.
 */
function samplePoints(ctx: CanvasRenderingContext2D, box: WordLayout['box'], count: number) {
  const { width: w, height: h } = ctx.canvas
  const pixels = ctx.getImageData(0, 0, w, h).data
  const filled: number[] = []
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) if (pixels[(y * w + x) * 4 + 3] > 140) filled.push(y * w + x)
  }
  const points = new Float32Array(count * 2)
  for (let i = 0; i < count && filled.length; i++) {
    const p = filled[Math.floor(((i + Math.random()) / count) * filled.length)]
    points[i * 2] = box.x + (((p % w) + Math.random()) / w - 0.5) * box.width
    points[i * 2 + 1] = box.y + (0.5 - (Math.floor(p / w) + Math.random()) / h) * box.height
  }
  return points
}

/** Points of the goat icon, in the same space as the word. */
export function layoutIcon(screen: { width: number; height: number }, compact: boolean, count: number) {
  const { size, center, maxScreenWidth } = particles.icon[compact ? 'mobile' : 'desktop']
  const side = Math.min(size * screen.height, maxScreenWidth * screen.width)
  const box = { x: 0, y: screen.height * (0.5 - center), width: side, height: side }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 640
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(canvas.width / ICON_SIZE, canvas.height / ICON_SIZE)
  ctx.fill(new Path2D(iconPath))
  return { points: samplePoints(ctx, box, count), top: box.y + side / 2, bottom: box.y - side / 2 }
}

/**
 * Places the letters around the headphone and returns both the sharp text and the
 * points the particles fly to. Both come from one layout, so they line up exactly.
 */
export function layoutWord(
  screen: { width: number; height: number; dpr: number },
  compact: boolean,
  count: number,
): WordLayout {
  const { gradient, kerning } = particles.text
  const { size, screenWidth, maxScreenWidth, minGap, maxGap, x, baseline } =
    particles.text[compact ? 'mobile' : 'desktop']

  // Measure the visible ink of each letter at 100px, then work in em
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font(100)
  const ink = [...brand.name].map((text) => {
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

  // Optical kerning: open sides (like the slope of an "A") pull the next letter closer
  const pull = ink.slice(1).map((b, i) => {
    const a = ink[i]
    const shared = Math.min(a.ascent, b.ascent)
    const [, afterA] = sideSpace(a.text, a.left, a.width, shared)
    const [beforeB] = sideSpace(b.text, b.left, b.width, shared)
    return (afterA + beforeB) * kerning
  })
  const pullEm = pull.reduce((sum, p) => sum + p, 0)

  let em = size * screen.height
  const fit = (screenWidth * screen.width) / em - lettersEm + pullEm
  const space = Math.min(maxGap, Math.max(minGap, fit / Math.max(1, pull.length)))
  const gapsEm = pull.map((p) => Math.max(0.02, space - p))
  const wordEm = lettersEm + gapsEm.reduce((sum, g) => sum + g, 0)
  em *= Math.min(1, (maxScreenWidth * screen.width) / (wordEm * em))
  const gaps = gapsEm.map((g) => g * em)

  const pad = Math.ceil(em * 0.03)
  const ascent = Math.max(...ink.map((g) => g.ascent)) * em
  const descent = Math.max(...ink.map((g) => g.descent)) * em
  const width = wordEm * em + pad * 2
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
    ctx.fillStyle = fill(ctx)
    let cursor = pad
    ink.forEach((g, i) => {
      ctx.fillText(g.text, cursor - g.left * em, pad + ascent)
      cursor += g.width * em + gaps[i]
    })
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
  const points = samplePoints(sample.ctx, box, count)

  return {
    canvas,
    box,
    top: box.y + height / 2 - pad,
    bottom: box.y - height / 2 + pad,
    points,
  }
}
