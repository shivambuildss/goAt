import { useGSAP } from '@gsap/react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import { useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { motion, poses } from '../config'
import { useIsCompact, useReducedMotion } from '../lib/useMediaQuery'

const rad = THREE.MathUtils.degToRad

interface Props {
  play: boolean
  onSettled: () => void
  children: ReactNode
}

/**
 * Three nested groups so motions never fight each other:
 * pose (config) > entrance (GSAP, once) > float (every frame).
 */
export function HeroRig({ play, onSettled, children }: Props) {
  const pose = poses.hero[useIsCompact() ? 'mobile' : 'desktop']
  const reduced = useReducedMotion()
  const entrance = useRef<THREE.Group>(null)
  const float = useRef<THREE.Group>(null)
  const floatAmount = useRef({ value: 0, time: 0 })

  useGSAP(
    () => {
      const group = entrance.current!
      const { duration, spinDegrees, rise, settledAt } = motion.entrance
      if (reduced) {
        group.rotation.y = 0
        group.position.y = 0
        if (play) onSettled()
        return
      }
      group.rotation.y = rad(-spinDegrees)
      group.position.y = -rise
      if (!play) return
      gsap
        .timeline()
        .to(group.rotation, { y: 0, duration, ease: 'expo.out' })
        .to(group.position, { y: 0, duration: duration * 0.8, ease: 'power3.out' }, 0)
        .to(floatAmount.current, { value: 1, duration: 2, ease: 'sine.inOut' }, duration * 0.55)
        .call(onSettled, [], duration * settledAt)
    },
    { dependencies: [play, reduced] },
  )

  useFrame((_, delta) => {
    const group = float.current
    if (!group) return
    const f = floatAmount.current
    const amount = reduced ? 0 : f.value
    // Clock only runs while floating, so it always starts from rest
    if (amount > 0) f.time += Math.min(delta, 0.1)
    const phase = (f.time / motion.float.seconds) * Math.PI * 2
    group.position.y = Math.sin(phase) * motion.float.height * amount
    group.rotation.z = Math.sin(phase * 0.5) * rad(motion.float.tiltDegrees) * amount
    group.rotation.y = Math.sin(phase * 0.5) * rad(motion.float.swayDegrees) * amount
  })

  return (
    <group position={pose.position} rotation={pose.rotation.map(rad) as [number, number, number]} scale={pose.scale}>
      <group ref={entrance}>
        <group ref={float}>{children}</group>
      </group>
    </group>
  )
}
