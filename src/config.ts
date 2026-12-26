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
  headband: '#75726f',
  cushions: '#514e4b',
  cups: '#716e6b',
  rods: '#93908c',
}

/** Surface feel of each part. 0 = mirror / plastic, 1 = matte / metal. */
export const finishes: Record<Part, { roughness: number; metalness: number }> = {
  headband: { roughness: 0.4, metalness: 1 },
  cushions: { roughness: 0.95, metalness: 0 },
  cups: { roughness: 0.4, metalness: 1 },
  rods: { roughness: 0.36, metalness: 1 },
}

/* ----------------------------------------------------------------- Model */

export const model = {
  /** Final height in scene units. */
  height: 2.3,
}

/** Rendering sharpness. It drops towards `min` when a device runs below the first fps value. */
export const quality = {
  pixelRatio: { min: 1, max: 1.75 },
  fps: [40, 200] as [number, number],
}

/** Knit fabric on the ear cushions and headband pad. */
export const knit = {
  /** Lower = larger stitches. */
  stitchesPerUnit: 32,
  /** How raised the stitches are. 0 = flat. */
  depth: 0.1,
  /** How dark the gaps between stitches are. 0 to 1. */
  shade: 0.3,
  /** Wool fibres: size of the largest ones, and how speckled they look. */
  fibresPerUnit: 48,
  heather: 1.15,
  /** Loose fibres standing up from the surface. More layers look softer but cost speed. */
  fuzz: { layers: 4, length: 0.013, perUnit: 60, opacity: 0.5 },
}

/** Hairlines on the metal parts. */
export const brushed = {
  /** Lower = wider lines. */
  linesPerUnit: 120,
  depth: 0.05,
  contrast: 0.45,
  /** How far reflections stretch across the lines. 0 to 1. */
  stretch: 0.6,
}

/** Brand name on the outer right cup, in model units from the middle of the face. */
export const engraving = { width: 0.2, y: -0.3, opacity: 0.7 }

/* ----------------------------------------------------------------- Poses */

export const poses = {
  hero: {
    desktop: { position: [0, 0.35, 0], rotation: [4, -40, 0], scale: 0.87 },
    mobile: { position: [0, 0.4, 0], rotation: [4, -40, 0], scale: 0.52 },
  },
} satisfies Record<string, { desktop: Pose; mobile: Pose }>

/* ---------------------------------------------------------------- Motion */

/** float.resumeAfter: seconds without scrolling before floating starts again */
export const motion = {
  /**
   * settledAt: when the particles start, as a share of the entrance duration
   * iconScale: size of the headphone while the goat icon is behind it. It grows as the word forms.
   */
  entrance: { duration: 2.4, spinDegrees: 200, rise: 0.5, settledAt: 0.1, iconScale: { desktop: 0.7, mobile: 0.52 } },
  float: { height: 0.045, tiltDegrees: 1.6, swayDegrees: 5, seconds: 7, resumeAfter: 0.3 },
}

/* -------------------------------------------------------------- Lighting */

export const lighting = {
  /** Brightness of the studio around the model, as seen in the metal. */
  room: '#2c2c2e',
  /** Overall reflection strength: graphite hero, and the lighter colors in the steps. */
  studio: { hero: 1, steps: 1.55 },
  rimColor: '#eef2ff',
  rimIntensity: 60,
  topIntensity: 40,
  floorGlow: '#8c97ad',
  floorGlowOpacity: 0.058,
}

/* ------------------------------------------------------- Particles + word */

export const particles = {
  count: { desktop: 8000, mobile: 2500 },
  /** 1 = normal. 2 = twice as fast. */
  speed: 1,
  /**
   * form: dots gather into the goat icon. hold: the icon stands still.
   * morph: icon becomes the word. crossfade: dots become sharp text.
   * Keep the total under 3.7 so the whole intro stays under 4 seconds.
   */
  seconds: { form: 1.2, hold: 0.8, morph: 0.95, crossfade: 0.5 },
  /** Goat icon. size and center (from the top) are shares of the screen height; it never passes maxScreenWidth. */
  icon: {
    desktop: { size: 0.88, center: 0.48, maxScreenWidth: 0.9 },
    mobile: { size: 0.5, center: 0.31, maxScreenWidth: 0.92 },
  },
  /** Dot size in pixels. */
  size: 3,
  /** Share of particles that stay behind as drifting dust. */
  looseShare: 0.016,
  text: {
    weight: 700,
    /**
     * Optical kerning. 0 = equal distance between letter edges,
     * 1 = equal empty area between letters. In between looks most even.
     */
    kerning: 0.9,
    gradient: { top: '#ffffff', bottom: '#77777d' },
    /** Distance from the camera. Must stay behind the headphone (about 7.5 or more). */
    distance: 8,
    /**
     * size: letter size as a share of screen height, so it scales with the headphone
     * screenWidth: target width of the whole word; letter spacing flexes to reach it
     * maxScreenWidth: the word shrinks rather than pass this
     * minGap / maxGap: limits for the spacing, as a share of the letter size
     * x: sideways shift, share of screen height. baseline: from the top, share of screen height
     */
    desktop: { size: 0.53, screenWidth: 0.7, maxScreenWidth: 0.88, minGap: 0.1, maxGap: 0.6, x: 0, baseline: 0.46 },
    mobile: { size: 0.24, screenWidth: 0.88, maxScreenWidth: 0.88, minGap: 0.1, maxGap: 0.14, x: 0, baseline: 0.235 },
  },
}

/* ---------------------------------------------------------- Scroll story */

export interface StoryStep {
  id: string
  /** Side the text is on. The model goes on the other side. */
  side: 'left' | 'right'
  /** \n starts a new line */
  headline: string
  body: string
  colors: PartColors
  /** Floor glow */
  glow: string
  glowOpacity: number
  desktop: Pose
  mobile: Pose
}

export const story = {
  /** Scroll distances, in screen heights. */
  scroll: {
    heroFade: 0.6,
    /** moving from one pose to the next */
    travel: 1,
    /** pose and text stand still */
    hold: 0.7,
    /** last text fades before the page moves on */
    outro: 0.3,
    /** Seconds the scene trails behind the scrollbar. */
    smoothing: 0.12,
    /** Fastest the story may play, in screen heights per second, however hard you scroll. */
    maxSpeed: 4,
  },
  /** Room kept between the model and the screen edge, in scene units. */
  edgeSpace: 1.25,
  steps: [
    {
      id: 'peach',
      side: 'left',
      headline: 'One dial.\nTotal control.',
      body: 'Volume, calls and tracks, all under your thumb.',
      colors: { headband: '#ffcdb2', cushions: '#f0ab8a', cups: '#ffd2b9', rods: '#e9ebee' },
      glow: '#ff9466',
      glowOpacity: 0.075,
      desktop: { position: [1.4, 0.36, 0.9], rotation: [8, -66, 0], scale: 0.84 },
      mobile: { position: [0, 0.6, 0], rotation: [8, -62, 0], scale: 0.6 },
    },
    {
      id: 'lilac',
      side: 'right',
      headline: 'Hours in.\nStill comfy.',
      body: 'Soft knit cushions that rest lightly around your ears.',
      colors: { headband: '#c5b3ec', cushions: '#a994da', cups: '#d2c0fa', rods: '#e9ebee' },
      glow: '#9b7dff',
      glowOpacity: 0.085,
      desktop: { position: [-1.4, 0.34, 0.6], rotation: [2, -20, 0], scale: 0.88 },
      mobile: { position: [0, 0.6, 0], rotation: [2, -20, 0], scale: 0.58 },
    },
    {
      id: 'cream',
      side: 'left',
      headline: 'Barely there.',
      body: 'A padded band that spreads the weight evenly.',
      colors: { headband: '#f3e6cc', cushions: '#ead7b6', cups: '#fbe8c8', rods: '#e9ebee' },
      glow: '#ffdf9e',
      glowOpacity: 0.065,
      desktop: { position: [1.45, 0.4, 0.4], rotation: [32, 32, -6], scale: 0.9 },
      mobile: { position: [0, 0.6, 0], rotation: [34, 32, -6], scale: 0.58 },
    },
  ] satisfies StoryStep[] as StoryStep[],
}

/** Stand-in below the story until Phase 4. */
export const nextSection = { label: 'Next section' }
