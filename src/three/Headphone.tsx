import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { heroColors, type Part } from '../config'
import { useReducedMotion } from '../lib/useMediaQuery'
import { fitModel } from './fitModel'
import { createHeadphone } from './headphoneModel'
import { createPartMaterials, setSheen } from './materials'
import { currentStep } from '../lib/storyState'
import { mixPartColor } from './storyMix'

export function Headphone() {
  const { object, materials } = useMemo(() => {
    const materials = createPartMaterials(heroColors)
    return { object: fitModel(createHeadphone(materials)), materials }
  }, [])

  useEffect(
    () => () => {
      object.traverse((node) => {
        if (node instanceof THREE.Mesh) node.geometry.dispose()
      })
      Object.values(materials).forEach((material) => material.dispose())
    },
    [object, materials],
  )

  const reduced = useReducedMotion()
  const painted = useRef(-1)
  useFrame(() => {
    const step = currentStep(reduced)
    if (step === painted.current) return
    painted.current = step
    for (const part of Object.keys(materials) as Part[]) {
      mixPartColor(materials[part].color, part, step)
    }
    setSheen(materials.cushions)
    setSheen(materials.headband)
  })

  return <primitive object={object} dispose={null} />
}
