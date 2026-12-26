import * as THREE from 'three'
import { brand, engraving } from '../config'
import { loadWordFont } from './wordLayout'

/**
 * The brand name, engraved on the outer face. A small patch follows the dome, with
 * one scale for both directions so letters never stretch. Text runs towards -z,
 * which reads left to right from outside the right cup.
 */
export function createEngraving(surface: (y: number, z: number) => number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const draw = () => {
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 512, 256)
    ctx.font = '600 170px "Geist Variable", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    // a lit lower edge under a dark cut reads as engraved
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.fillText(brand.name, 256, 175)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = '#000'
    ctx.fillText(brand.name, 256, 171)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = 'rgba(0,0,0,0.75)'
    ctx.fillText(brand.name, 256, 171)
    texture.needsUpdate = true
  }
  draw()
  loadWordFont().then(draw, () => {})

  const width = engraving.width
  const geometry = new THREE.PlaneGeometry(width, width / 2, 16, 8)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) + engraving.y
    const z = -position.getX(i)
    position.setXYZ(i, surface(y, z) + 0.0012, y, z)
  }
  geometry.computeVertexNormals()
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: engraving.opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  geometry.addEventListener('dispose', () => {
    texture.dispose()
    material.dispose()
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'engraving'
  mesh.renderOrder = 4
  return mesh
}
