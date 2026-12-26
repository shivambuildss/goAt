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
  /** Path inside /public. A placeholder is shown while this file is missing. */
  file: 'models/headphone.glb',
  /** Final height in scene units. Any model is auto-scaled to this and centered. */
  height: 2.3,
  /** Degrees. Use this if the real GLB does not face the viewer. */
  rotationFix: [0, 0, 0] as Vec3,
  /**
   * Material names found in the GLB, per part. Case-insensitive; list as many as you need.
   * In dev, the browser console prints any GLB material names that are not mapped.
   */
  materialNames: {
    headband: ['headband'],
    cushions: ['cushions'],
    cups: ['cups'],
    rods: ['rods'],
  } as Record<Part, string[]>,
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
  entrance: { duration: 2.4, spinDegrees: 200, rise: 0.5 },
  float: { height: 0.045, tiltDegrees: 1.6, swayDegrees: 5, seconds: 7 },
}

/* -------------------------------------------------------------- Lighting */

export const lighting = {
  rimColor: '#dfe8ff',
  rimIntensity: 60,
  floorGlow: '#8c97ad',
  floorGlowOpacity: 0.09,
}
