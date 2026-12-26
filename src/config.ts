/**
 * Everything you are likely to edit lives here:
 * copy, prices, colors, model settings and model poses.
 */

export type Part = 'headband' | 'cushions' | 'cups' | 'rods'
export type PartColors = Record<Part, string>
export type Vec3 = [number, number, number]

export interface Pose {
  /** x: right, y: up, z: towards the viewer */
  position: Vec3
  /** degrees around x, y, z */
  rotation: Vec3
  scale: number
}

/* ------------------------------------------------------------------ Copy */

export const brand = {
  name: 'goAt',
  title: 'goAt One: wireless over-ear headphones',
  description: 'goAt One. Wireless over-ear headphones, tuned for the greatest of all tones.',
}

export const product = {
  name: 'goAt One',
  price: 14999,
  currency: 'INR',
  locale: 'en-IN',
  /** Where every Buy button goes. Swap for a real checkout URL when you have one. */
  buyUrl: '#buy',
  buyLabel: 'Buy',
}

export const nav = {
  /** e.g. { label: 'Sound', href: '#sound' }. Add links as their sections are built. */
  links: [] as { label: string; href: string }[],
  skipLabel: 'Skip to content',
}

export const hero = {
  headline: 'Greatest of all tones.',
  subline: 'Wireless over-ear headphones.',
}

/* ---------------------------------------------------------------- Colors */

export const theme = {
  background: '#000000',
  text: '#f5f5f7',
  muted: '#a1a1a6',
  accent: '#1d66f5',
  accentHover: '#3a7bff',
}

/** Color of each headphone part in the hero. */
export const heroColors: PartColors = {
  headband: '#4a4c52',
  cushions: '#2b2c30',
  cups: '#b4b7bd',
  rods: '#e9ebee',
}

/** Surface feel of each part. 0 = mirror / plastic, 1 = matte / metal. */
export const finishes: Record<Part, { roughness: number; metalness: number }> = {
  headband: { roughness: 0.62, metalness: 0.1 },
  cushions: { roughness: 0.95, metalness: 0 },
  cups: { roughness: 0.3, metalness: 0.95 },
  rods: { roughness: 0.07, metalness: 1 },
}

/* ----------------------------------------------------------------- Model */

export const model = {
  /** Final height in scene units. */
  height: 2.3,
}

/** Fabric on the ear cushions and headband pad. */
export const weave = {
  /** Repeats per unit. Lower = larger weave. */
  density: 4.4,
  /** 0 = smooth, 1 = deep */
  strength: 0.26,
}

/* ----------------------------------------------------------------- Poses */

export const poses = {
  hero: {
    desktop: { position: [0, 0.42, 0], rotation: [6, -34, 0], scale: 0.92 },
    mobile: { position: [0, 0.6, 0], rotation: [6, -34, 0], scale: 0.58 },
  },
} satisfies Record<string, { desktop: Pose; mobile: Pose }>

/* ---------------------------------------------------------------- Motion */

export const motion = {
  /** settledAt: when the particles start, as a share of the entrance duration */
  entrance: { duration: 2.4, spinDegrees: 200, rise: 0.5, settledAt: 0.7 },
  float: { height: 0.045, tiltDegrees: 1.6, swayDegrees: 5, seconds: 7 },
}

/* -------------------------------------------------------------- Lighting */

export const lighting = {
  rimColor: '#dfe8ff',
  rimIntensity: 60,
  floorGlow: '#8c97ad',
  floorGlowOpacity: 0.058,
}

/* ------------------------------------------------------- Particles + word */

export const particles = {
  count: { desktop: 8000, mobile: 2500 },
  /** 1 = normal. 2 = twice as fast. */
  speed: 1,
  seconds: { form: 2.2, crossfade: 0.8 },
  /** Dot size in pixels. */
  size: 3,
  /** Share of particles that stay behind as drifting dust. */
  looseShare: 0.016,
  text: {
    /** brand.name split at the points where the headband passes in front. */
    groups: ['g', 'oA', 't'],
    weight: 700,
    /** Extra space between letters inside a group, share of the letter size. */
    letterSpacing: 0.05,
    gradient: { top: '#ffffff', bottom: '#77777d' },
    /** Distance from the camera. Must stay behind the headphone (about 7.5 or more). */
    distance: 8,
    /**
     * size: letter size as a share of screen height, so it scales with the headphone
     * screenWidth: target width of the whole word; the gaps around the headband flex to reach it
     * maxScreenWidth: the word shrinks rather than pass this
     * minGap / maxGap: limits for those gaps, as a share of the letter size
     * x: sideways shift, share of screen height. baseline: from the top, share of screen height
     */
    desktop: { size: 0.5, screenWidth: 0.6, maxScreenWidth: 0.88, minGap: 0.03, maxGap: 0.3, x: 0, baseline: 0.395 },
    mobile: { size: 0.24, screenWidth: 0.88, maxScreenWidth: 0.88, minGap: 0.03, maxGap: 0.05, x: 0, baseline: 0.27 },
  },
}
