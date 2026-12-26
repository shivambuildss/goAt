import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import media from 'virtual:media-manifest'
import { heroColors, model } from '../config'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { fitModel, mapGltfMaterials } from './fitModel'
import { createPlaceholderMaterials } from './materials'
import { createPlaceholder } from './placeholder'

const url = `${import.meta.env.BASE_URL}${model.file}`
const hasModel = media.includes(model.file)

function PlaceholderHeadphone() {
  const object = useMemo(
    () => fitModel(createPlaceholder(createPlaceholderMaterials(heroColors))),
    [],
  )
  useEffect(
    () => () => {
      object.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return
        node.geometry.dispose()
        node.material.bumpMap?.dispose()
        node.material.dispose()
      })
    },
    [object],
  )
  return <primitive object={object} dispose={null} />
}

function GltfHeadphone() {
  const { scene } = useGLTF(url)
  const { object, parts } = useMemo(() => {
    const copy = scene.clone(true)
    const parts = mapGltfMaterials(copy, heroColors)
    return { object: fitModel(copy), parts }
  }, [scene])
  // Geometry and textures belong to the useGLTF cache; only our materials are ours to free
  useEffect(() => () => Object.values(parts).flat().forEach((m) => m.dispose()), [parts])
  return <primitive object={object} dispose={null} />
}

export function Headphone() {
  if (!hasModel) return <PlaceholderHeadphone />
  return (
    <ErrorBoundary fallback={<PlaceholderHeadphone />}>
      <GltfHeadphone />
    </ErrorBoundary>
  )
}

if (hasModel) useGLTF.preload(url)
