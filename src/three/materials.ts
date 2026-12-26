import * as THREE from 'three'
import { finishes, type Part, type PartColors } from '../config'
import { addBrushed } from './brushed'
import { addFuzz, addKnit } from './knit'

const white = new THREE.Color('#ffffff')

type Metal = THREE.MeshPhysicalMaterial

/** Four recolorable parts, plus extras whose colors are worked out from them. */
export type HeadphoneMaterials = Record<Part, Metal> & {
  /** Polished edge around the cup face. Follows the cups. */
  trim: Metal
  /** Loose fibres and sewing thread. Follow the cushions. */
  fuzz: THREE.MeshStandardMaterial
  thread: THREE.MeshStandardMaterial
  /** Rubber cord and microphone holes. */
  dark: THREE.MeshStandardMaterial
}

/** Call after changing the color of a part. */
export function syncColors({ cups, cushions, trim, fuzz, thread }: HeadphoneMaterials) {
  trim.color.copy(cups.color).lerp(white, 0.28)
  cushions.sheenColor.copy(cushions.color).lerp(white, 0.3)
  fuzz.color.copy(cushions.color).lerp(white, 0.1)
  thread.color.copy(cushions.color).lerp(white, 0.35)
}

export function createMaterials(colors: PartColors, light = false): HeadphoneMaterials {
  const part = (name: Part) =>
    new THREE.MeshPhysicalMaterial({ name, color: colors[name], ...finishes[name] })

  const cushions = part('cushions')
  cushions.vertexColors = true
  cushions.sheen = 0.5
  cushions.sheenRoughness = 0.6
  addKnit(cushions)
  const [headband, cups, rods] = (['headband', 'cups', 'rods'] as const).map(part)
  for (const metal of [headband, cups]) addBrushed(metal)
  // small curved parts look better with nearly round highlights
  addBrushed(rods, 0.15)

  const fuzz = new THREE.MeshStandardMaterial({ name: 'fuzz', roughness: 1, vertexColors: true, transparent: true, depthWrite: false })
  addFuzz(fuzz, light)

  const materials: HeadphoneMaterials = {
    headband,
    cushions,
    cups,
    rods,
    trim: new THREE.MeshPhysicalMaterial({ name: 'trim', roughness: 0.3, metalness: 1 }),
    fuzz,
    thread: new THREE.MeshStandardMaterial({ name: 'thread', roughness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ name: 'dark', color: '#0b0b0c', roughness: 0.8 }),
  }
  syncColors(materials)
  return materials
}
