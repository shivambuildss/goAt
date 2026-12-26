import * as THREE from 'three'
import { finishes, type Part, type PartColors } from '../config'

export const PARTS: Part[] = ['headband', 'cushions', 'cups', 'rods']

/** A part can own several materials (a GLB may split one part into many). */
export type PartMaterials = Record<Part, THREE.MeshPhysicalMaterial[]>

/** Soft woven bump, drawn once, so fabric does not look like plastic. */
function createFabricBump() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = Math.sin((x / size) * Math.PI * 8)
      const b = Math.sin((y / size) * Math.PI * 8)
      const v = 128 + a * b * 90 + (Math.random() - 0.5) * 30
      image.data.set([v, v, v, 255], (y * size + x) * 4)
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export function createPartMaterial(part: Part, colors: PartColors) {
  const material = new THREE.MeshPhysicalMaterial({
    name: part,
    color: colors[part],
    ...finishes[part],
  })
  if (part === 'cushions' || part === 'headband') {
    material.sheen = 0.6
    material.sheenRoughness = 0.5
    material.sheenColor.set(colors[part]).lerp(new THREE.Color('#ffffff'), 0.35)
  }
  return material
}

/** The four named materials used by the placeholder. */
export function createPlaceholderMaterials(colors: PartColors): PartMaterials {
  const cushions = createPartMaterial('cushions', colors)
  cushions.bumpMap = createFabricBump()
  cushions.bumpScale = 1.2
  return {
    headband: [createPartMaterial('headband', colors)],
    cushions: [cushions],
    cups: [createPartMaterial('cups', colors)],
    rods: [createPartMaterial('rods', colors)],
  }
}
