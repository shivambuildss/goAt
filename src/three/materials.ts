import * as THREE from 'three'
import { finishes, weave, type Part, type PartColors } from '../config'

export type PartMaterials = Record<Part, THREE.MeshPhysicalMaterial>

/**
 * Woven surface as a tileable normal map. Unlike a bump map, its mipmaps average
 * out to a flat surface, so the weave fades with distance instead of shimmering.
 */
function createWeaveNormals() {
  const size = 256
  const threads = 4 // per tile, in each direction
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  const k = Math.PI * 2 * (threads / 2)
  const normal = new THREE.Vector3()
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // slope of the height field sin(u) * sin(v)
      const u = (x / size) * k * 2
      const v = (y / size) * k * 2
      normal.set(-Math.cos(u) * Math.sin(v), Math.sin(u) * Math.cos(v), 1).normalize()
      image.data.set(
        [normal.x * 127.5 + 127.5, normal.y * 127.5 + 127.5, normal.z * 127.5 + 127.5, 255],
        (y * size + x) * 4,
      )
    }
  }
  ctx.putImageData(image, 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  // three.js lowers this to the highest value the GPU supports
  texture.anisotropy = 16
  return texture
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
    material.sheenColor.set(colors[part]).lerp(new THREE.Color('#ffffff'), 0.35)
  }
  return material
}

/** The four recolorable materials of the headphone. */
export function createPartMaterials(colors: PartColors): PartMaterials {
  const cushions = createPartMaterial('cushions', colors)
  cushions.normalMap = createWeaveNormals()
  cushions.normalScale.setScalar(weave.strength)
  return {
    headband: createPartMaterial('headband', colors),
    cushions,
    cups: createPartMaterial('cups', colors),
    rods: createPartMaterial('rods', colors),
  }
}
