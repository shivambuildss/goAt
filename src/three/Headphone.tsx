import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { heroColors } from '../config'
import { fitModel } from './fitModel'
import { createHeadphone } from './headphoneModel'
import { createPartMaterials } from './materials'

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
      materials.cushions.normalMap?.dispose()
      Object.values(materials).forEach((material) => material.dispose())
    },
    [object, materials],
  )

  return <primitive object={object} dispose={null} />
}
