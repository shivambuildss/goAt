import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { heroColors, lighting, type Part, type PartColors } from '../config'
import { useReducedMotion } from '../lib/useMediaQuery'
import { fitModel } from './fitModel'
import { createHeadphone } from './headphoneModel'
import { createMaterials, syncColors } from './materials'
import { currentStep } from '../lib/storyState'
import { mixPartColor } from './storyMix'

/** One headphone with its own materials. Frees them when the component goes away. */
export function useHeadphone(colors: PartColors) {
  const [initial] = useState(colors)
  const { object, materials } = useMemo(() => {
    const materials = createMaterials(initial)
    return { object: fitModel(createHeadphone(materials)), materials }
  }, [initial])

  useEffect(
    () => () => {
      object.traverse((node) => {
        if (node instanceof THREE.Mesh) node.geometry.dispose()
      })
      Object.values(materials).forEach((material) => material.dispose())
    },
    [object, materials],
  )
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
