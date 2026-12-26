import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { heroColors, lighting, type Part, type PartColors } from '../config'
import { useIsCompact, useReducedMotion } from '../lib/useMediaQuery'
import { fitModel } from './fitModel'
import { createHeadphone } from './headphoneModel'
import { createMaterials, syncColors, type HeadphoneMaterials } from './materials'
import { currentStep } from '../lib/storyState'
import { mixPartColor } from './storyMix'

type Built = { object: THREE.Object3D; materials: HeadphoneMaterials }
const models = new Map<boolean, Built>()

/** Building the shapes takes a moment, so it happens once and every scene shares them. */
function sharedModel(light: boolean) {
  let model = models.get(light)
  if (!model) {
    const materials = createMaterials(heroColors, light)
    model = { object: fitModel(createHeadphone(materials, light)), materials }
    models.set(light, model)
  }
  return model
}

/** One headphone with its own materials, so each scene can color it. Shapes are shared. */
export function useHeadphone(colors: PartColors) {
  const [initial] = useState(colors)
  // Decided once, so turning a phone does not rebuild the model
  const [light] = useState(useIsCompact())
  const { object, materials } = useMemo(() => {
    const model = sharedModel(light)
    const materials = createMaterials(initial, light)
    const own = new Map<THREE.Material, THREE.Material>(
      (Object.keys(materials) as (keyof HeadphoneMaterials)[]).map((name) => [model.materials[name], materials[name]]),
    )
    const object = model.object.clone()
    object.traverse((node) => {
      if (node instanceof THREE.Mesh) node.material = own.get(node.material) ?? node.material
    })
    return { object, materials }
  }, [initial, light])

  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  return { object, materials }
}

export function Headphone() {
  const { object, materials } = useHeadphone(heroColors)
  const reduced = useReducedMotion()
  const painted = useRef(-1)
  useFrame(({ scene }) => {
    const step = currentStep(reduced)
    // light shades need a brighter studio than graphite
    const { hero, steps } = lighting.studio
    scene.environmentIntensity = THREE.MathUtils.lerp(hero, steps, Math.min(1, step))
    if (step === painted.current) return
    painted.current = step
    for (const part of Object.keys(heroColors) as Part[]) {
      mixPartColor(materials[part].color, part, step)
    }
    syncColors(materials)
  })

  return <primitive object={object} dispose={null} />
}
