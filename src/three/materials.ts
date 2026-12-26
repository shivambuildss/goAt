import * as THREE from 'three'
import { finishes, type Part, type PartColors } from '../config'
import { addKnit } from './knit'

const white = new THREE.Color('#ffffff')

export type PartMaterials = Record<Part, THREE.MeshPhysicalMaterial>

/** Sheen is a lighter version of the fabric. Call again after changing the color. */
export function setSheen(material: THREE.MeshPhysicalMaterial) {
  material.sheenColor.copy(material.color).lerp(white, 0.35)
}

function createPartMaterial(part: Part, colors: PartColors) {
  const material = new THREE.MeshPhysicalMaterial({
    name: part,
    color: colors[part],
    ...finishes[part],
  })
  if (part === 'cushions' || part === 'headband') {
    material.sheen = 0.6
    material.sheenRoughness = 0.5
    setSheen(material)
  }
  return material
}

/** The four recolorable materials of the headphone. */
export function createPartMaterials(colors: PartColors): PartMaterials {
  const cushions = createPartMaterial('cushions', colors)
  addKnit(cushions)
  return {
    headband: createPartMaterial('headband', colors),
    cushions,
    cups: createPartMaterial('cups', colors),
    rods: createPartMaterial('rods', colors),
  }
}
