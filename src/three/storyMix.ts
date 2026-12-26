import * as THREE from 'three'
import { heroColors, lighting, poses, story, type Part, type Pose } from '../config'

const { lerp, clamp, euclideanModulo } = THREE.MathUtils

function segment(step: number, count: number) {
  const from = Math.min(Math.floor(step), count - 1)
  return { from, to: Math.min(from + 1, count - 1), t: step - from }
}

/* ----------------------------------------------------------------- Poses */

const poseList = {
  desktop: [poses.hero.desktop, ...story.steps.map((s) => s.desktop)],
  mobile: [poses.hero.mobile, ...story.steps.map((s) => s.mobile)],
}

export function mixPose(out: Pose, step: number, layout: 'desktop' | 'mobile') {
  const list = poseList[layout]
  const { from, to, t } = segment(step, list.length)
  const [a, b] = [list[from], list[to]]
  for (let i = 0; i < 3; i++) {
    out.position[i] = lerp(a.position[i], b.position[i], t)
    out.rotation[i] = lerp(a.rotation[i], b.rotation[i], t)
  }
  out.scale = lerp(a.scale, b.scale, t)
  return out
}

/* ---------------------------------------------------------------- Colors */

/** Lightness, chroma, hue (radians) in OKLCH. */
type Lch = [number, number, number]

function toLch(hex: string): Lch {
  const { r, g, b } = new THREE.Color(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(A, B),
    Math.atan2(B, A),
  ]
}

function setLch(out: THREE.Color, L: number, C: number, h: number) {
  const A = C * Math.cos(h)
  const B = C * Math.sin(h)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  out.r = clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, 0, 1)
  out.g = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, 0, 1)
  out.b = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s, 0, 1)
}

/**
 * Blends around the color wheel instead of straight through it, so two colorful
 * shades never pass through grey. The hero is neutral, with no hue to travel around,
 * so leaving it (`fromNeutral`) simply fades the color in.
 */
function mixLch(out: THREE.Color, a: Lch, b: Lch, t: number, fromNeutral: boolean) {
  const lightness = lerp(a[0], b[0], t)
  if (fromNeutral) {
    const A = lerp(a[1] * Math.cos(a[2]), b[1] * Math.cos(b[2]), t)
    const B = lerp(a[1] * Math.sin(a[2]), b[1] * Math.sin(b[2]), t)
    setLch(out, lightness, Math.hypot(A, B), Math.atan2(B, A))
    return
  }
  const turn = euclideanModulo(b[2] - a[2] + Math.PI, Math.PI * 2) - Math.PI
  setLch(out, lightness, lerp(a[1], b[1], t), a[2] + turn * t)
}

const stops = [
  { colors: heroColors, glow: lighting.floorGlow, glowOpacity: lighting.floorGlowOpacity },
  ...story.steps,
]
const partStops = Object.fromEntries(
  (Object.keys(heroColors) as Part[]).map((part) => [part, stops.map((s) => toLch(s.colors[part]))]),
) as Record<Part, Lch[]>
const glowStops = stops.map((s) => toLch(s.glow))

export function mixPartColor(out: THREE.Color, part: Part, step: number) {
  const { from, to, t } = segment(step, stops.length)
  mixLch(out, partStops[part][from], partStops[part][to], t, from === 0)
}

/** Sets the glow color and returns its opacity. */
export function mixGlow(out: THREE.Color, step: number) {
  const { from, to, t } = segment(step, stops.length)
  mixLch(out, glowStops[from], glowStops[to], t, from === 0)
  return lerp(stops[from].glowOpacity, stops[to].glowOpacity, t)
}
