import { useGSAP } from '@gsap/react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { motion, picker, quality, type Colorway, type Part } from '../config'
import { useReducedMotion } from '../lib/useMediaQuery'
import { useHeadphone } from './Headphone'
import { syncColors } from './materials'
import { Softboxes, Spots } from './Studio'

const rad = THREE.MathUtils.degToRad

function Model({ color }: { color: Colorway }) {
  const { object, materials } = useHeadphone(color.parts)
  const reduced = useReducedMotion()
  const camera = useThree((s) => s.camera)
  const spin = useRef<THREE.Group>(null)
  const float = useRef<THREE.Group>(null)
  const studio = useRef(color.studio)
  const previous = useRef(color.id)
  const target = useMemo(
    () => Object.entries(color.parts).map(([part, hex]) => [part as Part, new THREE.Color(hex)] as const),
    [color],
  )

  // The loose fibres of the fabric are on layer 1
  useEffect(() => camera.layers.enable(1), [camera])

  useGSAP(
    () => {
      if (previous.current === color.id) return
      previous.current = color.id
      if (reduced || !spin.current) return
      const { rotation } = spin.current
      // Finishes the turn it is in, then adds one more
      const turns = Math.ceil(rotation.y / (Math.PI * 2) + 0.5)
      gsap.to(rotation, { y: turns * Math.PI * 2, duration: picker.spinSeconds, ease: 'power3.out', overwrite: true })
    },
    { dependencies: [color, reduced] },
  )

  useFrame(({ scene, clock }, delta) => {
    const ease = reduced ? 1 : 1 - Math.exp(-7 * Math.min(delta, 0.1))
    target.forEach(([part, to]) => materials[part].color.lerp(to, ease))
    syncColors(materials)
    studio.current = THREE.MathUtils.lerp(studio.current, color.studio, ease)
    scene.environmentIntensity = studio.current
    if (float.current && !reduced) {
      const phase = (clock.elapsedTime / motion.float.seconds) * Math.PI * 2
      float.current.position.y = Math.sin(phase) * motion.float.height
      float.current.rotation.y = Math.sin(phase * 0.5) * rad(motion.float.swayDegrees)
    }
  })

  const { position, rotation, scale } = picker.pose
  return (
    <group position={position} rotation={[rad(rotation[0]), rad(rotation[1]), rad(rotation[2])]} scale={scale}>
      <group ref={spin}>
        <group ref={float}>
          <primitive object={object} dispose={null} />
        </group>
      </group>
    </group>
  )
}

/** Prepares the shaders in the background, so the first drawing does not stop the scroll. */
function Prepare({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let active = true
    const done = () => active && onDone()
    gl.compileAsync(scene, camera).then(done, done)
    return () => {
      active = false
    }
  }, [gl, scene, camera, onDone])
  return null
}

/** Second, small canvas for the color picker. Draws only while on screen. */
export default function PickerScene({ color, active }: { color: Colorway; active: boolean }) {
  const [prepared, setPrepared] = useState(false)
  const handleDone = useCallback(() => setPrepared(true), [])
  return (
    <Canvas
      className={`!absolute inset-0 transition-opacity duration-700 ${prepared ? '' : 'opacity-0'}`}
      resize={{ scroll: false }}
      frameloop={active && prepared ? 'always' : 'never'}
      dpr={Math.min(window.devicePixelRatio, quality.pixelRatio.max)}
      camera={{ position: [0, 0.35, 6.2], fov: 32 }}
    >
      <Suspense fallback={null}>
        <Softboxes />
        <Spots />
        <Model color={color} />
        <Prepare onDone={handleDone} />
      </Suspense>
    </Canvas>
  )
}
