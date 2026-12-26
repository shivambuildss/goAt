/**
 * The goAt icon: a goat head whose horns form a headphone band, with ear cups for ears.
 * One color, symmetrical. `public/favicon.svg` holds the same shape; change both together.
 */
export const ICON_SIZE = 64

const face = [
  [30.3, 62.5], [30.3, 16], [24, 2.5], [12, 6.5], [3.5, 17.5], [3.5, 30.5], [10.5, 30.5], [10.5, 20.5],
  [15.5, 14], [18.5, 14], [20, 31], [28, 36], [28, 40.5], [21.5, 36.8], [25.5, 53],
]
const cup = [[6.5, 33.5], [16, 33.5], [16, 51.5], [6.5, 51.5], [2.5, 47.5], [2.5, 37.5]]

const outline = (points: number[][]) => `M${points.map(([x, y]) => `${x} ${y}`).join('L')}Z`
const mirror = (points: number[][]) => points.map(([x, y]) => [ICON_SIZE - x, y])

export const iconPath = [face, cup, mirror(face), mirror(cup)].map(outline).join('')
