import * as THREE from 'three'
import type { PartMaterials } from './materials'

/* The goAt One, built entirely in code. */

type ProfilePoint = [x: number, radius: number, corner?: number]

/** Rounds the corners of a polyline so bevels catch the light. */
function roundProfile(points: ProfilePoint[], steps = 10) {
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

/** Point on a soft rounded-rectangle outline (superellipse). */
function outline(angle: number, ry: number, rz: number, power = 2.5): [number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const e = 2 / power
  return [Math.sign(c) * Math.abs(c) ** e * ry, Math.sign(s) * Math.abs(s) ** e * rz]
}

/** Builds a mesh from rows of points. Columns wrap around. */
function gridGeometry(rows: THREE.Vector3[][]) {
  const columns = rows[0].length
  const positions: number[] = []
  const index: number[] = []

  rows.forEach((row, i) => {
    row.forEach((p, j) => {
      positions.push(p.x, p.y, p.z)
      if (i === rows.length - 1) return
      const k = (j + 1) % columns
      const a = i * columns + j
      const b = i * columns + k
      index.push(a, b, a + columns, b, b + columns, a + columns)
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
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // The knit is laid out on these. By default it is projected onto the shape as it is.
  geometry.setAttribute('aKnit', geometry.getAttribute('position'))
  geometry.setAttribute('aKnitNormal', geometry.getAttribute('normal'))
  return geometry
}

const CUP = { ry: 0.6, rz: 0.49 }

/** Lofts a side profile around the oval cup outline. Outer face is +x. */
function loft(profile: ProfilePoint[]) {
  const segments = 128
  const rows = roundProfile(profile).map(({ x, y: radius }) =>
    Array.from({ length: segments }, (_, j) => {
      const [y, z] = outline((j / segments) * Math.PI * 2, CUP.ry, CUP.rz)
      return new THREE.Vector3(x, y * radius, z * radius)
    }),
  )
  return gridGeometry(rows)
}

/** Sweeps a rounded bar over the head along an elliptical arc. */
function arch(options: {
  rx: number
  ry: number
  from: number
  to: number
  width: (t: number) => number
  thickness: (t: number) => number
  /** Moves the bar inwards from the arc, towards the head. */
  inset?: (t: number) => number
}) {
  const { rx, ry, from, to, width, thickness, inset = () => 0 } = options
  const steps = 120
  const around = 48
  const rows: THREE.Vector3[][] = []
  const up: THREE.Vector3[] = []
  const knit: number[] = []
  let travelled = 0
  let previous: THREE.Vector3 | undefined
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(from, to, t))
    const center = new THREE.Vector3(Math.cos(angle) * rx, Math.sin(angle) * ry, 0)
    const normal = new THREE.Vector3(Math.cos(angle) / rx, Math.sin(angle) / ry, 0).normalize()
    travelled += previous?.distanceTo(center) ?? 0
    previous = center
    up.push(normal)
    // round off both ends
    const edge = Math.min(1, Math.min(t, 1 - t) / 0.035)
    const cap = Math.sqrt(1 - (1 - edge) ** 2)
    rows.push(
      Array.from({ length: around }, (_, j) => {
        const [n, z] = outline((j / around) * Math.PI * 2, thickness(t) * cap, width(t) * cap, 3)
        knit.push(travelled, n, z)
        return center.clone().addScaledVector(normal, n - inset(t)).setZ(z)
      }),
    )
  }
  const geometry = gridGeometry(rows)

  // Lay the knit out as if the bar were straight, so stitches follow the curve
  const normals = geometry.getAttribute('normal')
  const flat = new Float32Array(normals.count * 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < normals.count; i++) {
    const n = up[Math.floor(i / around)]
    v.fromBufferAttribute(normals, i)
    flat.set([v.x * n.y - v.y * n.x, v.dot(n), v.z], i * 3)
  }
  geometry.setAttribute('aKnit', new THREE.Float32BufferAttribute(knit, 3))
  geometry.setAttribute('aKnitNormal', new THREE.BufferAttribute(flat, 3))
  return geometry
}

export function createHeadphone(materials: PartMaterials) {
  const { headband, cushions, cups, rods } = materials

  const root = new THREE.Group()
  root.name = 'goat-one'
  const add = (
    parent: THREE.Object3D,
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }

  const bulge = (min: number, max: number) => (t: number) =>
    min + (max - min) * Math.sin(t * Math.PI) ** 1.5

  add(
    root,
    'headband',
    arch({ rx: 0.99, ry: 1.02, from: 10, to: 170, width: bulge(0.11, 0.2), thickness: () => 0.034 }),
    headband,
  )
  // The pad shares the headband's arc. Towards both ends it thins out and sinks
  // into the band, so it tapers to a soft point instead of stopping at an edge.
  const swell = (t: number) => THREE.MathUtils.smootherstep(Math.min(t, 1 - t), 0, 0.36)
  const mix = THREE.MathUtils.lerp
  add(
    root,
    'headband-pad',
    arch({
      rx: 0.99,
      ry: 1.02,
      from: 14,
      to: 166,
      // almost no width where it leaves the band (swell 0.12), full width at the top
      width: (t) => mix(0.006, 0.175, Math.max(0, (swell(t) - 0.1) / 0.9) ** 0.7),
      thickness: (t) => mix(0.01, 0.052, swell(t)),
      inset: (t) => mix(0.012, 0.07, swell(t)),
    }),
    cushions,
  )

  const cupGeometry = loft([
    [-0.15, 0],
    [-0.15, 0.93, 0.02],
    [-0.11, 1, 0.04],
    [0.05, 1, 0.09],
    [0.16, 0.82, 0.07],
    [0.165, 0.64, 0.012],
    [0.14, 0.6, 0.012],
    // shallow dome, so the face reflects as one soft gradient
    ...[0.5, 0.4, 0.3, 0.2, 0.1, 0].map(
      (s): ProfilePoint => [0.14 + 0.028 * (1 - (s / 0.6) ** 2), s],
    ),
  ])
  const cushionGeometry = loft([
    [-0.17, 0.54],
    [-0.34, 0.58, 0.08],
    [-0.4, 0.77, 0.12],
    [-0.35, 0.99, 0.12],
    [-0.13, 0.95, 0.04],
    [-0.12, 0.8],
  ])
  // Fabric over the speaker
  const speakerGeometry = loft([[-0.2, 0], [-0.2, 0.3], [-0.2, 0.64]])
  const ring = new THREE.CatmullRomCurve3(
    Array.from({ length: 96 }, (_, i) => {
      const [y, z] = outline((i / 96) * Math.PI * 2, CUP.ry * 0.622, CUP.rz * 0.622)
      return new THREE.Vector3(0.15, y, z)
    }),
    true,
  )
  const ringGeometry = new THREE.TubeGeometry(ring, 192, 0.011, 12, true)

  // Twin rods that slide out of the band and into the cup
  const rodPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.905, 0.42, 0),
    new THREE.Vector3(0.968, 0.2, 0),
    new THREE.Vector3(0.982, 0, 0),
    new THREE.Vector3(0.965, -0.2, 0),
  ])
  const rodGeometry = new THREE.TubeGeometry(rodPath, 40, 0.021, 20)
  const dialGeometry = new THREE.LatheGeometry(
    roundProfile([
      [0, 0.09],
      [0.06, 0.09, 0.014],
      [0.06, 0],
    ]),
    40,
  )

  for (const side of [1, -1]) {
    const half = new THREE.Group()
    half.name = side === 1 ? 'right' : 'left'
    if (side === -1) half.rotation.y = Math.PI

    const cup = new THREE.Group()
    cup.position.set(0.96, -0.6, 0)
    cup.rotation.z = THREE.MathUtils.degToRad(4)
    add(cup, 'cup', cupGeometry, cups)
    add(cup, 'cushion', cushionGeometry, cushions)
    add(cup, 'speaker', speakerGeometry, cushions)
    add(cup, 'cup-ring', ringGeometry, rods)
    half.add(cup)

    for (const z of [-0.055, 0.055]) add(half, 'rod', rodGeometry, rods).position.z = z
    if (side === 1) add(cup, 'dial', dialGeometry, rods).position.set(-0.02, 0.54, -0.27)
    root.add(half)
  }

  return root
}
