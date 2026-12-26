import { useGSAP } from '@gsap/react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { motion, particles, story, type Pose } from '../config'
import { useIsCompact, useReducedMotion } from '../lib/useMediaQuery'
import { currentStep, storyState } from '../lib/storyState'
import { mixPose } from './storyMix'

const rad = THREE.MathUtils.degToRad

interface Props {
  play: boolean
  /** Start in place, without the entrance. Used when the page opens mid-story. */
  skipIntro: boolean
  onSettled: () => void
  children: ReactNode
}

/**
 * Three nested groups so motions never fight each other:
 * pose (scroll) > entrance (GSAP, once) > float (every frame).
 */
export function ModelRig({ play, skipIntro, onSettled, children }: Props) {
  const layout = useIsCompact() ? 'mobile' : 'desktop'
  const reduced = useReducedMotion()
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const posed = useRef<THREE.Group>(null)
  const entrance = useRef<THREE.Group>(null)
  const float = useRef<THREE.Group>(null)
  const floating = useRef({ amount: 0, time: 0, speed: 1, still: 1, scrollY: 0, step: 0 })
  const pose = useRef<Pose>({ position: [0, 0, 0], rotation: [0, 0, 0], scale: 1 })

  useGSAP(
    () => {
      const group = entrance.current!
      const { duration, spinDegrees, rise, settledAt, iconScale } = motion.entrance
      if (reduced || skipIntro) {
        group.rotation.y = 0
        group.position.y = 0
        group.scale.setScalar(1)
        floating.current.amount = 1
        if (play) onSettled()
        return
      }
      group.rotation.y = rad(-spinDegrees)
      group.position.y = -rise
      group.scale.setScalar(iconScale[layout])
      const { form, hold, morph } = particles.seconds
      if (!play) return
      gsap
        .timeline()
        .to(group.rotation, { y: 0, duration, ease: 'expo.out' })
        .to(group.position, { y: 0, duration: duration * 0.8, ease: 'power3.out' }, 0)
        .to(floating.current, { amount: 1, duration: 2, ease: 'sine.inOut' }, duration * 0.55)
        .to(
          group.scale,
          { x: 1, y: 1, z: 1, duration: (morph * 1.2) / particles.speed, ease: 'power2.inOut' },
          duration * settledAt + (form + hold) / particles.speed,
        )
        .call(onSettled, [], duration * settledAt)
    },
    { dependencies: [play, reduced, skipIntro] },
  )

  useFrame(({ size }, rawDelta) => {
    const outer = posed.current
    const inner = float.current
    if (!outer || !inner) return
    const delta = Math.min(rawDelta, 0.1)

    // 1. Pose from scroll
    const { position, rotation, scale } = mixPose(pose.current, currentStep(reduced), layout)
    // Keep the whole model on screen when the window is narrow
    const halfWidth =
      Math.tan(rad(camera.fov / 2)) * (camera.position.z - position[2]) * (size.width / size.height)
    const limit = Math.max(0, halfWidth - story.edgeSpace * scale)
    outer.position.set(THREE.MathUtils.clamp(position[0], -limit, limit), position[1], position[2])
    outer.rotation.set(rad(rotation[0]), rad(rotation[1]), rad(rotation[2]))
    outer.scale.setScalar(scale)

    // 2. Float. Its clock eases to a stop while scrolling, so it freezes in place
    // and picks up from the same spot.
    const f = floating.current
    const moving = window.scrollY !== f.scrollY || storyState.step !== f.step
    f.scrollY = window.scrollY
    f.step = storyState.step
    f.still = moving ? 0 : f.still + delta
    const running = f.still > motion.float.resumeAfter ? 1 : 0
    f.speed = THREE.MathUtils.damp(f.speed, running, running ? 2 : 12, delta)
    const amount = reduced ? 0 : f.amount
    if (amount > 0) f.time += delta * f.speed

    const phase = (f.time / motion.float.seconds) * Math.PI * 2
    inner.position.y = Math.sin(phase) * motion.float.height * amount
    inner.rotation.z = Math.sin(phase * 0.5) * rad(motion.float.tiltDegrees) * amount
    inner.rotation.y = Math.sin(phase * 0.5) * rad(motion.float.swayDegrees) * amount
  })

  return (
    <group ref={posed} name="model-rig">
      <group ref={entrance}>
        <group ref={float}>{children}</group>
      </group>
    </group>
  )
}
