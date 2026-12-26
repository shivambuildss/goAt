import * as THREE from 'three'
import { model, type Part, type PartColors } from '../config'
import { createPartMaterial, PARTS, type PartMaterials } from './materials'

/** Centers any object on the origin and scales it to the configured height. */
export function fitModel(object: THREE.Object3D) {
  const [x, y, z] = model.rotationFix.map(THREE.MathUtils.degToRad)
  const oriented = new THREE.Group()
  oriented.rotation.set(x, y, z)
  oriented.add(object)

  oriented.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(oriented, true)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const scale = size.y > 0 ? model.height / size.y : 1

  const fitted = new THREE.Group()
  fitted.name = 'headphone'
  fitted.scale.setScalar(scale)
  fitted.add(oriented)
  oriented.position.copy(center).negate()
  return fitted
}

const findPart = (name: string): Part | undefined =>
  PARTS.find((part) =>
    model.materialNames[part].some((n) => n.toLowerCase() === name.toLowerCase()),
  )

/**
 * Replaces the mapped GLB materials with recolorable part materials.
 * Surface detail (normal, roughness, AO) is kept; baked color maps are dropped so
 * the config colors show true. Unmapped materials are left exactly as authored.
 */
export function mapGltfMaterials(scene: THREE.Object3D, colors: PartColors) {
  const parts: PartMaterials = { headband: [], cushions: [], cups: [], rods: [] }
  const replaced = new Map<THREE.Material, THREE.Material>()
  const unmapped = new Set<string>()

  const swap = (source: THREE.Material) => {
    const existing = replaced.get(source)
    if (existing) return existing
    const part = findPart(source.name)
    if (!part) {
      unmapped.add(source.name || '(unnamed)')
      return source
    }
    const material = createPartMaterial(part, colors)
    if (source instanceof THREE.MeshStandardMaterial) {
      material.normalMap = source.normalMap
      material.normalScale.copy(source.normalScale)
      material.roughnessMap = source.roughnessMap
      material.aoMap = source.aoMap
      material.side = source.side
    }
    replaced.set(source, material)
    parts[part].push(material)
    return material
  }

  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    node.material = Array.isArray(node.material) ? node.material.map(swap) : swap(node.material)
  })

  if (import.meta.env.DEV && unmapped.size) {
    console.info(
      `[model] GLB materials not mapped in src/config.ts: ${[...unmapped].join(', ')}`,
    )
  }
  return parts
}
