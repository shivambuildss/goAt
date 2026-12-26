import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { lighting } from '../config'
import { useIsCompact, useReducedMotion } from '../lib/useMediaQuery'
import { currentStep } from '../lib/storyState'
import { mixGlow } from './storyMix'

const FLOOR_Y = -0.78

/** Softboxes that metal parts reflect. Rendered once into a small cubemap. */
export function Softboxes() {
  return (
    <Environment resolution={512} frames={1}>
      {/* a dim grey room, so dark metal never reflects pure black */}
      <color attach="background" args={[lighting.room]} />
      {/* overhead, broad and calm so the headband never burns out */}
      <Lightformer form="rect" intensity={1.7} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
      {/* large soft panels beside the cups: these give the brushed faces their grey */}
      <Lightformer form="rect" intensity={0.65} position={[6, 2.2, -1]} rotation-y={-Math.PI / 2} scale={[9, 3.4, 1]} />
      <Lightformer form="rect" intensity={0.34} position={[6, -1.2, -1]} rotation-y={-Math.PI / 2} scale={[9, 3.4, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[-5, 1.4, 1.6]} rotation-y={Math.PI / 2} scale={[1.8, 6, 1]} />
      <Lightformer form="rect" intensity={0.4} position={[-6, 0, -0.5]} rotation-y={Math.PI / 2} scale={[6, 6, 1]} />
      {/* narrow strips behind: thin bright edges */}
      <Lightformer form="rect" intensity={7} color={lighting.rimColor} position={[4, 1.5, -5]} scale={[1, 7, 1]} />
      <Lightformer form="rect" intensity={7} color={lighting.rimColor} position={[-4, 1.5, -5]} scale={[1, 7, 1]} />
      {/* faint fill from the front */}
      <Lightformer form="rect" intensity={0.75} position={[0, 2.4, 7]} rotation-y={Math.PI} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={0.45} position={[0, -0.8, 7]} rotation-y={Math.PI} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={0.6} position={[-4, -1.4, 4.5]} rotation-y={Math.PI * 0.75} scale={[4, 3, 1]} />
    </Environment>
  )
}

const glowVertex = /* glsl */ `
  varying vec2 vFloor;
  void main() {
    vFloor = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uCenter;   // the pool of light follows the model sideways
  varying vec2 vFloor;
  void main() {
    vec2 spot = vFloor - vec2(uCenter, 0.0);
    // y points away from the viewer; the glow reaches further that way to soften its back edge
    float depth = spot.y > 0.0 ? 5.5 : 1.9;
    float d = length(spot / vec2(3.2, depth));
    float glow = exp(-4.5 * d * d) * smoothstep(1.6, 0.6, d);
    // the reflective floor only shows in a pool around the model, then fades to pure black
    vec2 pool = spot + vec2(0.0, 0.7);
    float cover = smoothstep(0.1, 1.0, length(pool / vec2(2.6, pool.y > 0.0 ? 3.6 : 2.7)));
    // tiny dither hides banding on black
    float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
    gl_FragColor = vec4(uColor * max(glow * uOpacity + grain * smoothstep(0.0, 0.05, glow), 0.0), cover);
    #include <colorspace_fragment>
  }
`

function Floor() {
  // On compact screens the text sits where the reflection would be, so only the glow is drawn
  const reflective = !useIsCompact()
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(lighting.floorGlow) },
      uOpacity: { value: lighting.floorGlowOpacity },
      uCenter: { value: 0 },
    }),
    [],
  )
  const glow = useRef<THREE.ShaderMaterial>(null)
  const reduced = useReducedMotion()
  useFrame(({ scene }) => {
    if (!glow.current) return
    const { uColor, uOpacity, uCenter } = glow.current.uniforms
    uOpacity.value = mixGlow(uColor.value, currentStep(reduced))
    uCenter.value = scene.getObjectByName('model-rig')?.position.x ?? 0
  })
  return (
    <group position-y={FLOOR_Y}>
      {reflective && (
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[30, 30]} />
          <MeshReflectorMaterial
            resolution={1024}
            blur={[260, 90]}
            mixBlur={0.8}
            mixStrength={42}
            mirror={1}
            depthScale={1}
            minDepthThreshold={0.2}
            maxDepthThreshold={1.3}
            color="#1a1b1e"
            roughness={0.85}
            metalness={0}
            depthWrite={false} // the icon behind the headphone reaches below the horizon
          />
        </mesh>
      )}
      <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
        <planeGeometry args={[30, 30]} />
        <shaderMaterial
          ref={glow}
          uniforms={uniforms}
          vertexShader={glowVertex}
          fragmentShader={glowFragment}
          transparent
          depthWrite={false}
          // adds the glow and hides the floor in one pass
          premultipliedAlpha
          blending={THREE.CustomBlending}
          blendSrc={THREE.OneFactor}
          blendDst={THREE.OneMinusSrcAlphaFactor}
        />
      </mesh>
    </group>
  )
}

/** Rim and top lights. They follow the model sideways so every pose is lit alike. */
export function Spots() {
  const group = useRef<THREE.Group>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ scene }) => {
    const model = scene.getObjectByName('model-rig')
    if (group.current && model) group.current.position.x = model.position.x
  })
  return (
    <group ref={group}>
      <primitive object={target} position={[0, 0.2, 0]} />
      <spotLight
        target={target}
        position={[-2.6, 3.4, -3.6]}
        color={lighting.rimColor}
        intensity={lighting.rimIntensity}
        angle={0.5}
        penumbra={1}
      />
      <spotLight
        target={target}
        position={[3, 2.8, -3.4]}
        color={lighting.rimColor}
        intensity={lighting.rimIntensity * 0.6}
        angle={0.5}
        penumbra={1}
      />
      <spotLight target={target} position={[0, 6, 1.5]} intensity={lighting.topIntensity} angle={0.42} penumbra={1} />
    </group>
  )
}

export function Studio() {
  return (
    <>
      <Softboxes />
      <Spots />
      <Floor />
    </>
  )
}
