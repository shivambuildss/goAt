import * as THREE from 'three'
import { model } from '../config'

/** Centers an object on the origin and scales it to the configured height. */
export function fitModel(object: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(object, true)
  const size = box.getSize(new THREE.Vector3())
  object.position.sub(box.getCenter(new THREE.Vector3()))

  const fitted = new THREE.Group()
  fitted.name = 'headphone'
  fitted.scale.setScalar(size.y > 0 ? model.height / size.y : 1)
  fitted.add(object)
  return fitted
}
