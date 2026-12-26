import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { knit } from '../config'
import { createEngraving } from './engraving'
import {
  brushBox,
  gridGeometry,
  roundProfile,
  smoothProfile,
  superellipse,
  thin,
  sweep,
  turned,
  type SweepRow,
} from './geometry'
import type { HeadphoneMaterials } from './materials'

/*
 * The goAt One, built entirely in code.
 * x: towards the wearer's right, y: up, z: forwards. The left half mirrors the right.
 * Cup space: x = 0 is where metal meets cushion, +x is the outer face.
 */

const { lerp, degToRad, smoothstep } = THREE.MathUtils

/* ------------------------------------------------------------------ Cups */

/** Teardrop oval: a little wider at the top. */
const CUP = { ry: 0.54, rz: 0.425, egg: 0.045, power: 2.12 }
const FACE = { x: 0.15, radius: 0.905, dome: 0.062 }
const CUP_AT = new THREE.Vector3(0.645, -0.6, 0)
const CUP_TILT = -18
const CUP_TOE = 3

/** Angle 0 is the top, positive angles go forwards. */
function cupOutline(angle: number, scale = 1): [y: number, z: number] {
  const [c, s] = superellipse(angle, 1, 1, CUP.power)
  return [c * CUP.ry * scale, s * CUP.rz * (1 + CUP.egg * c) * scale]
}

const domeHeight = (r: number) => FACE.x + FACE.dome * (1 - (r / FACE.radius) ** 2.3)

/** Lofts a side profile around the cup outline. */
function loft(
  profile: THREE.Vector2[],
  options: { segments?: number; flat?: boolean; soften?: (p: THREE.Vector3) => void } = {},
) {
  const { segments = 160, flat = false, soften } = options
  const angles = Array.from({ length: segments + 1 }, (_, j) => (j / segments) * Math.PI * 2)
  const rows = profile.map(({ x, y: scale }) =>
    angles.map((angle) => {
      const [y, z] = cupOutline(angle, scale)
      const p = new THREE.Vector3(x, y, z)
      soften?.(p)
      return p
    }),
  )
  // Flat faces are brushed in straight lines, everything else around the cup
  let across = 0
  const lean = degToRad(12)
  const uvs = rows.map((row, i) => {
    if (i > 0) across += row[0].distanceTo(rows[i - 1][0])
    return row.map((p, j): [number, number] =>
      flat
        ? [p.z * Math.cos(lean) + p.y * Math.sin(lean), p.y * Math.cos(lean) - p.z * Math.sin(lean)]
        : [angles[j] * 0.48, across],
    )
  })
  return gridGeometry(rows, uvs)
}

const shellGeometry = () =>
  loft(
    roundProfile([
      [-0.02, 0.9],
      [-0.02, 0.985, 0.008],
      [0.0, 1, 0.01],
      // fine seam around the wall
      [0.05, 0.998, 0.004],
      [0.056, 0.99, 0.004],
      [0.064, 0.988, 0.004],
      [0.07, 0.993, 0.004],
      [0.141, 0.945, 0.004],
      [0.144, 0.938],
    ]),
  )

/** The thin polished edge around the face. */
const rimGeometry = () =>
  loft(
    roundProfile([
      [0.138, 0.944],
      [0.147, 0.941, 0.004],
      [0.157, 0.916, 0.005],
      [0.148, 0.9],
    ]),
  )

const faceGeometry = () =>
  loft(
    Array.from({ length: 28 }, (_, i) => {
      const r = FACE.radius * Math.cos(((i / 27) * Math.PI) / 2)
      return new THREE.Vector2(domeHeight(r), r)
    }),
    { flat: true },
  )

/** Barely visible lumps, so the padding looks stuffed instead of machined. */
function plump(p: THREE.Vector3) {
  const lump = Math.sin(p.y * 9 + 1) * Math.sin(p.z * 11 + 2) + 0.6 * Math.sin(p.y * 17 - p.z * 13)
  p.x += lump * 0.004
  p.multiply(new THREE.Vector3(1, 1 + lump * 0.004, 1 + lump * 0.004))
}

const cushionGeometry = () => {
  const outer = smoothProfile(
    [
      [0.0, 0.9],
      [-0.012, 1.02],
      [-0.07, 1.105],
      [-0.16, 1.135],
      [-0.26, 1.1],
      [-0.345, 0.99],
      [-0.375, 0.84],
      [-0.355, 0.67],
      [-0.295, 0.555],
      [-0.21, 0.51],
    ],
    64,
  )
  // Ribbed wall down to the speaker
  const wall = Array.from({ length: 40 }, (_, i) => {
    const t = (i + 1) / 40
    return new THREE.Vector2(lerp(-0.21, -0.05, t), 0.51 + 0.013 * (Math.cos(t * Math.PI * 12) - 1) * 0.5)
  })
  const profile = [...outer, ...wall]
  const geometry = loft(profile, { segments: 192, soften: plump })
  // Light hardly reaches into the ear opening, or the fold beside the metal
  const color = geometry.getAttribute('color')
  profile.forEach(({ x }, i) => {
    const inside = i >= 44 ? smoothstep(x, -0.35, -0.12) : 0
    const fold = i < 20 ? smoothstep(x, -0.06, 0) : 0
    const light = (1 - 0.86 * inside) * (1 - 0.6 * fold)
    for (let j = 0; j <= 192; j++) color.setXYZ(i * 193 + j, light, light, light)
  })
  return geometry
}

const speakerGeometry = () => {
  const geometry = loft([0, 0.2, 0.4, 0.53].map((r) => new THREE.Vector2(-0.07, r)))
  const color = geometry.getAttribute('color')
  for (let i = 0; i < color.count; i++) color.setXYZ(i, 0.16, 0.16, 0.16)
  return geometry
}

/** Cord where the cushion meets the metal. */
const pipingGeometry = () =>
  loft(
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      return new THREE.Vector2(-0.016 + Math.cos(a) * 0.012, 1.0 + Math.sin(a) * 0.024)
    }),
  )

/* -------------------------------------------------------------- Headband */

const BAND = { rx: 0.92, ry: 1, y: 0.1, from: 7 }
const bandWidth = (t: number) => lerp(0.165, 0.2, Math.sin(t * Math.PI))
const PAD = { drop: 0.1, half: 0.088 }
const STITCH = 0.62
/** Slimmer at both ends, where the pad slides into the metal caps. */
const padHalf = (t: number) => PAD.half - 0.02 * (1 - smoothstep(Math.min(t, 1 - t), 0.03, 0.14))

function bandFrame(degrees: number) {
  const angle = degToRad(degrees)
  return {
    center: new THREE.Vector3(Math.cos(angle) * BAND.rx, BAND.y + Math.sin(angle) * BAND.ry, 0),
    up: new THREE.Vector3(Math.cos(angle) / BAND.rx, Math.sin(angle) / BAND.ry, 0).normalize(),
  }
}

/** Rows of a bar that follows the headband, `drop` below its center line. */
function bandRows(drop: number, half: (t: number) => number, thickness: (t: number) => number) {
  const steps = 140
  return Array.from({ length: steps + 1 }, (_, i): SweepRow => {
    const t = i / steps
    const { center, up } = bandFrame(lerp(BAND.from, 180 - BAND.from, t))
    return {
      center: center.addScaledVector(up, -drop),
      up,
      side: new THREE.Vector3(0, 0, 1),
      halfWidth: half(t),
      halfThickness: thickness(t),
    }
  })
}

const PAD_POWER = 3.2
const padWidth = (t: number) => bandWidth(t) + 0.004 - 0.02 * (1 - smoothstep(Math.min(t, 1 - t), 0.03, 0.12))
const bandGeometry = () =>
  sweep(bandRows(0, bandWidth, () => 0.015), {
    power: 7,
    around: 64,
    // gently crowned across its width
    shape: (up, side, row) => [up - 0.012 * (side / row.halfWidth) ** 2, side],
  })

/** Polished line along each side of the band. */
const bandEdgeGeometry = (sign: number) =>
  sweep(
    bandRows(0.013, () => 0.004, () => 0.0115).map((row, i, all) => ({
      ...row,
      center: row.center.setZ(sign * (bandWidth(i / (all.length - 1)) + 0.002)),
    })),
    { power: 2.5, around: 16 },
  )

const padGeometry = () =>
  sweep(bandRows(PAD.drop, padWidth, padHalf), {
    power: PAD_POWER,
    around: 112,
    // the seam pulls the padding in
    shape: (up, side, row) => {
      const seam = Math.exp(-(((Math.abs(side) / row.halfWidth - STITCH) / 0.07) ** 2))
      return [up < 0 ? up + seam * 0.016 : up, side]
    },
  })

/** Two rows of thread along the inside of the pad. */
function stitchGeometry() {
  const thread = new THREE.CapsuleGeometry(0.0045, 0.02, 3, 6)
  const count = 72
  const parts: THREE.BufferGeometry[] = []
  const basis = new THREE.Matrix4()
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const { center, up } = bandFrame(lerp(BAND.from + 2, 178 - BAND.from, t))
    const along = new THREE.Vector3(-up.y, up.x, 0)
    const depth = padHalf(t) * (1 - STITCH ** PAD_POWER) ** (1 / PAD_POWER) - 0.009
    for (const sign of [-1, 1]) {
      basis.makeBasis(up, along, new THREE.Vector3(0, 0, 1).multiplyScalar(-1))
      basis.setPosition(
        center
          .clone()
          .addScaledVector(up, -PAD.drop - depth)
          .setZ(sign * STITCH * padWidth(t)),
      )
      parts.push(thread.clone().applyMatrix4(basis))
    }
  }
  return mergeGeometries(parts)
}

/* ---------------------------------------------------------- Hinge + yoke */

const HINGE = new THREE.Vector3(0.866, 0.062, 0)

/** Bar in cup space that keeps its flat side facing outwards (+x). */
function strap(
  points: THREE.Vector3[],
  halfWidth: (t: number) => number,
  halfThickness: (t: number) => number,
  steps = 90,
) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  return sweep(
    Array.from({ length: steps + 1 }, (_, i): SweepRow => {
      const t = i / steps
      const tangent = curve.getTangentAt(t)
      const up = new THREE.Vector3(1, 0, 0).addScaledVector(tangent, -tangent.x).normalize()
      return {
        center: curve.getPointAt(t),
        up,
        side: new THREE.Vector3().crossVectors(tangent, up),
        halfWidth: halfWidth(t),
        halfThickness: halfThickness(t),
      }
    }),
    { power: 5, around: 40 },
  )
}

/** Point just outside the cup wall, behind the ear. */
function besideCup(degrees: number, gap: number, x: number) {
  const [y, z] = cupOutline(degToRad(-degrees))
  const p = new THREE.Vector3(0, y, z)
  return p.setLength(p.length() + gap).setX(x)
}

const yokeGeometry = (hinge: THREE.Vector3) =>
  strap(
    [
      hinge.clone(),
      hinge.clone().add(new THREE.Vector3(0.01, -0.07, 0)),
      new THREE.Vector3(0.065, 0.6, -0.008),
      new THREE.Vector3(0.118, 0.535, -0.065),
      new THREE.Vector3(0.128, 0.477, -0.17),
      ...[38, 52, 66, 80, 94, 106].map((d) => besideCup(d, 0.004, 0.118)),
    ],
    (t) => lerp(0.06, 0.034, smoothstep(t, 0.05, 0.6)),
    (t) => lerp(0.026, 0.02, t),
  )

const strutGeometry = (hinge: THREE.Vector3) =>
  strap(
    [
      hinge.clone().add(new THREE.Vector3(-0.01, 0, -0.092)),
      hinge.clone().add(new THREE.Vector3(0.0, -0.08, -0.098)),
      besideCup(20, 0.07, 0.04),
      besideCup(36, 0.03, 0.105),
    ],
    () => 0.014,
    () => 0.018,
    40,
  )

/** Pin, two barrels and the lugs that hold them under the end cap. */
function hingeGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const barrel = turned([
    [-0.036, 0],
    [-0.036, 0.046, 0.007],
    [0.036, 0.046, 0.007],
    [0.036, 0],
  ])
  const pin = turned([
    [-0.158, 0],
    [-0.158, 0.027, 0.005],
    [0.158, 0.027, 0.005],
    [0.158, 0],
  ])
  const knuckle = turned([
    [-0.056, 0],
    [-0.056, 0.041, 0.004],
    [0.056, 0.041, 0.004],
    [0.056, 0],
  ])
  for (const part of [barrel, pin, knuckle]) part.rotateX(Math.PI / 2)
  for (const z of [-0.108, 0.108]) {
    parts.push(barrel.clone().translate(0, 0, z))
    parts.push(simple(new RoundedBoxGeometry(0.05, 0.1, 0.05, 3, 0.008)).translate(-0.004, 0.05, z))
  }
  parts.push(pin, knuckle)
  return mergeGeometries(parts.map(plain))
}

/** Boxes: real distances as uvs. */
const simple = (geometry: THREE.BufferGeometry) => brushBox(geometry)

/** Same attributes and no index, so shapes can be merged. */
function plain(geometry: THREE.BufferGeometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('color')
  g.deleteAttribute('aKnit')
  g.deleteAttribute('aKnitNormal')
  g.clearGroups()
  return g
}

/* ------------------------------------------------------------------ Dial */

function dialGeometry() {
  const height = 0.072
  const radius = 0.058
  const knurl = (h: number, angle: number) => {
    const inside = smoothstep(h, 0.012, 0.016) * (1 - smoothstep(h, height - 0.016, height - 0.012))
    const a = angle * 26
    const b = h * 420
    return inside * 0.0032 * (Math.abs(Math.sin((a + b) / 2)) + Math.abs(Math.sin((a - b) / 2)) - 1)
  }
  const side = Array.from({ length: 34 }, (_, i): ProfileRow => [
    lerp(0.01, height - 0.01, i / 33),
    radius,
  ])
  return turned(
    [[0, 0], [0, 0.04], [0.004, radius], ...side, [height - 0.004, radius], [height, radius - 0.007], [height + 0.001, 0]],
    208,
    knurl,
  )
}
type ProfileRow = [number, number]

/* -------------------------------------------------------------- Assembly */

/** `light` has fewer triangles and fibre layers, for phones. */
export function createHeadphone(materials: HeadphoneMaterials, light = false) {
  const { headband, cushions, cups, rods, trim, thread, fuzz, dark } = materials

  const layers = knit.fuzz.layers[light ? 'mobile' : 'desktop']
  const around = (geometry: THREE.BufferGeometry) => (light ? thin(geometry, 'columns') : geometry)
  const lengthwise = (geometry: THREE.BufferGeometry) => (light ? thin(geometry, 'rows') : geometry)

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
  /** Fabric with a layer of loose fibres on top. */
  const addPlush = (parent: THREE.Object3D, name: string, geometry: THREE.BufferGeometry) => {
    add(parent, name, geometry, cushions)
    const fibres = new THREE.InstancedMesh(geometry, fuzz, layers)
    const still = new THREE.Matrix4()
    for (let i = 0; i < layers; i++) fibres.setMatrixAt(i, still)
    fibres.name = `${name}-fuzz`
    // Drawn over the brand word (2, 3), and left out of the floor reflection
    fibres.renderOrder = 4
    fibres.layers.set(1)
    fibres.frustumCulled = false
    parent.add(fibres)
  }

  add(root, 'headband', lengthwise(bandGeometry()), headband)
  for (const sign of [-1, 1]) add(root, 'headband-edge', bandEdgeGeometry(sign), trim)
  addPlush(root, 'headband-pad', lengthwise(padGeometry()))
  add(root, 'stitches', stitchGeometry(), thread)

  const cupMatrix = new THREE.Matrix4().compose(
    CUP_AT,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, degToRad(CUP_TOE), degToRad(CUP_TILT), 'ZYX')),
    new THREE.Vector3(1, 1, 1),
  )
  const hingeInCup = HINGE.clone().applyMatrix4(cupMatrix.clone().invert())
  const shapes = {
    shell: around(shellGeometry()),
    rim: around(rimGeometry()),
    face: faceGeometry(),
    cushion: around(cushionGeometry()),
    speaker: around(speakerGeometry()),
    piping: pipingGeometry(),
    yoke: yokeGeometry(hingeInCup),
    strut: strutGeometry(hingeInCup),
    hinge: hingeGeometry(),
    endCap: simple(new RoundedBoxGeometry(0.208, 0.165, 0.36, 4, 0.014)),
    hole: new THREE.SphereGeometry(0.0065, 12, 8),
  }

  for (const side of [1, -1]) {
    const half = new THREE.Group()
    half.name = side === 1 ? 'right' : 'left'
    half.scale.x = side
    root.add(half)

    const cup = new THREE.Group()
    cup.applyMatrix4(cupMatrix)
    half.add(cup)
    add(cup, 'cup', shapes.shell, cups)
    add(cup, 'cup-face', shapes.face, cups)
    add(cup, 'cup-rim', shapes.rim, trim)
    add(cup, 'speaker', shapes.speaker, cushions)
    add(cup, 'piping', shapes.piping, dark)
    addPlush(cup, 'cushion', shapes.cushion)
    add(cup, 'yoke', shapes.yoke, rods)
    add(cup, 'strut', shapes.strut, rods)

    // Microphone holes in the wall
    for (const degrees of [14, 19, 152]) {
      const [y, z] = cupOutline(degToRad(degrees), 0.966)
      add(cup, 'mic', shapes.hole, dark).position.set(0.105, y, z)
    }

    const { center, up } = bandFrame(BAND.from - 1)
    const cap = add(half, 'end-cap', shapes.endCap, headband)
    cap.position.copy(center).addScaledVector(up, -0.086)
    cap.rotation.z = Math.atan2(up.y, up.x)
    add(half, 'hinge', shapes.hinge, rods).position.copy(HINGE)

    if (side === 1) {
      const [y, z] = cupOutline(degToRad(133))
      const outwards = new THREE.Vector3(0, y / CUP.ry ** 2, z / CUP.rz ** 2).normalize()
      const dial = add(cup, 'dial', dialGeometry(), rods)
      dial.position.set(0.066, y, z).addScaledVector(outwards, -0.008)
      dial.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outwards)

      cup.add(
        createEngraving((y, z) => {
          // distance from the middle of the face, as a share of the outline
          let r = 0.3
          for (let i = 0; i < 6; i++) {
            const width = CUP.rz * (1 + (CUP.egg * y) / CUP.ry / Math.max(r, 0.05))
            r = Math.hypot(y / CUP.ry, z / width)
          }
          return domeHeight(r)
        }),
      )
    }
  }

  return root
}

