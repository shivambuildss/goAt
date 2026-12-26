import * as THREE from 'three'

/* Small shape-building helpers. Every shape carries:
   uv            distance along and across the brushing direction, for brushed metal
   aKnit(Normal) position on the flat fabric, for the knit
   color         baked shadow, used by the fabric */

export type ProfilePoint = [x: number, radius: number, corner?: number]

/** Rounds the corners of a polyline so bevels catch the light. */
export function roundProfile(points: ProfilePoint[], steps = 6) {
  const out: THREE.Vector2[] = []
  points.forEach(([x, y, corner = 0], i) => {
    const p = new THREE.Vector2(x, y)
    const prev = points[i - 1]
    const next = points[i + 1]
    if (!corner || !prev || !next) {
      out.push(p)
      return
    }
    const toPrev = new THREE.Vector2(prev[0], prev[1]).sub(p)
    const toNext = new THREE.Vector2(next[0], next[1]).sub(p)
    const r = Math.min(corner, toPrev.length() * 0.49, toNext.length() * 0.49)
    const a = p.clone().add(toPrev.setLength(r))
    const b = p.clone().add(toNext.setLength(r))
    out.push(...new THREE.QuadraticBezierCurve(a, p, b).getPoints(steps))
  })
  return out
}

/** Soft curve through profile points. */
export function smoothProfile(points: [x: number, radius: number][], steps: number) {
  const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)))
  return curve.getSpacedPoints(steps)
}

/** Point on a soft rounded-rectangle outline (superellipse). */
export function superellipse(angle: number, a: number, b: number, power: number): [number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const e = 2 / power
  return [Math.sign(c) * Math.abs(c) ** e * a, Math.sign(s) * Math.abs(s) ** e * b]
}

/**
 * Halves the triangles of a grid along its long direction, for phones. Points and
 * normals stay as they are, so the shading keeps its full quality.
 */
export function thin(geometry: THREE.BufferGeometry, along: 'rows' | 'columns') {
  const { columns, flipped } = geometry.userData as { columns: number; flipped: boolean }
  const rowCount = geometry.getAttribute('position').count / columns
  const every = (count: number, halve: boolean) =>
    Array.from({ length: count }, (_, i) => i).filter(
      // both ends, and the rows that close them, always stay
      (i) => !halve || i % 2 === 0 || i === 1 || i >= count - 2,
    )
  const rows = every(rowCount, along === 'rows')
  const cols = every(columns, along === 'columns')
  const index: number[] = []
  for (let r = 0; r < rows.length - 1; r++) {
    for (let k = 0; k < cols.length - 1; k++) {
      const a = rows[r] * columns + cols[k]
      const b = rows[r] * columns + cols[k + 1]
      const c = rows[r + 1] * columns + cols[k]
      const d = rows[r + 1] * columns + cols[k + 1]
      index.push(...(flipped ? [b, a, c, d, b, c] : [a, b, c, b, d, c]))
    }
  }
  geometry.setIndex(index)
  return geometry
}

/** Builds a closed tube-like mesh from rows of points. The last column repeats the first. */
export function gridGeometry(rows: THREE.Vector3[][], uvs?: [number, number][][]) {
  const columns = rows[0].length
  const positions: number[] = []
  const uv: number[] = []
  const index: number[] = []

  let along = 0
  rows.forEach((row, i) => {
    if (i > 0) along += row[0].distanceTo(rows[i - 1][0])
    let around = 0
    row.forEach((p, j) => {
      positions.push(p.x, p.y, p.z)
      if (j > 0) around += p.distanceTo(row[j - 1])
      uv.push(...(uvs ? uvs[i][j] : [along, around]))
      if (i === rows.length - 1 || j === columns - 1) return
      const a = i * columns + j
      index.push(a, a + 1, a + columns, a + 1, a + columns + 1, a + columns)
    })
  })

  // Make sure faces point outwards, whichever way the rows were built
  let volume = 0
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(positions, index[i] * 3)
    b.fromArray(positions, index[i + 1] * 3)
    c.fromArray(positions, index[i + 2] * 3)
    volume += a.dot(b.cross(c))
  }
  if (volume < 0) {
    for (let i = 0; i < index.length; i += 3) {
      ;[index[i], index[i + 1]] = [index[i + 1], index[i]]
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.userData = { columns, flipped: volume < 0 }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  // Baked shadow, white = none
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(positions.length).fill(1), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Hide the seam where the last column meets the first
  const normals = geometry.getAttribute('normal')
  for (let i = 0; i < rows.length; i++) {
    const first = i * columns
    const last = first + columns - 1
    a.fromBufferAttribute(normals, first).add(b.fromBufferAttribute(normals, last)).normalize()
    normals.setXYZ(first, a.x, a.y, a.z)
    normals.setXYZ(last, a.x, a.y, a.z)
  }
  // By default the knit is projected onto the shape as it is
  geometry.setAttribute('aKnit', geometry.getAttribute('position'))
  geometry.setAttribute('aKnitNormal', normals)
  return geometry
}

export interface SweepRow {
  center: THREE.Vector3
  /** Unit vector the bar's thickness is measured along. */
  up: THREE.Vector3
  /** Unit vector the bar's width is measured along. */
  side: THREE.Vector3
  halfWidth: number
  halfThickness: number
}

/** Sweeps a rounded bar along a path. Both ends are closed. */
export function sweep(
  rows: SweepRow[],
  options: {
    around?: number
    /** 2 = ellipse, higher = boxier */
    power?: number
    /** Last touch on each point of the cross-section. */
    shape?: (up: number, side: number, row: SweepRow) => [up: number, side: number]
  } = {},
) {
  const { around = 48, power = 4, shape } = options
  const last = rows.length - 1
  const knit: number[] = []
  const flatNormals: number[] = []
  let travelled = 0
  // Collapse an extra row at each end to close the bar
  const closed = [rows[0], ...rows, rows[last]]
  const points = closed.map((row, i) => {
    const cap = i === 0 || i === closed.length - 1 ? 0 : 1
    if (i > 0) travelled += row.center.distanceTo(closed[i - 1].center)
    return Array.from({ length: around + 1 }, (_, j) => {
      let [u, s] = superellipse((j / around) * Math.PI * 2, row.halfThickness, row.halfWidth, power)
      if (shape) [u, s] = shape(u, s, row)
      knit.push(travelled, u, s)
      return row.center
        .clone()
        .addScaledVector(row.up, u * cap)
        .addScaledVector(row.side, s * cap)
    })
  })
  const geometry = gridGeometry(points)

  // Lay the knit out as if the bar were straight, so stitches follow the curve
  const normals = geometry.getAttribute('normal')
  const v = new THREE.Vector3()
  const along = new THREE.Vector3()
  for (let i = 0; i < normals.count; i++) {
    const row = closed[Math.floor(i / (around + 1))]
    v.fromBufferAttribute(normals, i)
    along.crossVectors(row.up, row.side)
    flatNormals.push(v.dot(along), v.dot(row.up), v.dot(row.side))
  }
  geometry.setAttribute('aKnit', new THREE.Float32BufferAttribute(knit, 3))
  geometry.setAttribute('aKnitNormal', new THREE.Float32BufferAttribute(flatNormals, 3))
  return geometry
}

/** Spins a profile around the y axis. Profile x is height, y is radius. */
export function turned(
  profile: ProfilePoint[],
  segments = 48,
  bump?: (height: number, angle: number) => number,
) {
  const rows = roundProfile(profile, 4).map(({ x: height, y: radius }) =>
    Array.from({ length: segments + 1 }, (_, j) => {
      const angle = (j / segments) * Math.PI * 2
      const r = radius + (bump?.(height, angle) ?? 0)
      return new THREE.Vector3(Math.cos(angle) * r, height, Math.sin(angle) * r)
    }),
  )
  // brushed around the axis, like a part cut on a lathe
  return gridGeometry(
    rows,
    rows.map((row, i) =>
      row.map((_, j) => [(j / segments) * 0.3, roundedLength(rows, i)] as [number, number]),
    ),
  )
}

function roundedLength(rows: THREE.Vector3[][], upTo: number) {
  let length = 0
  for (let i = 1; i <= upTo; i++) length += rows[i][0].distanceTo(rows[i - 1][0])
  return length
}

/** Replaces the uvs of a box with real distances, brushed along x/z faces' long side. */
export function brushBox(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs)
    if (nx >= ny && nx >= nz) uv.setXY(i, z, y)
    else if (nz >= ny) uv.setXY(i, x, y)
    else uv.setXY(i, z, x)
  }
  return geometry
}
