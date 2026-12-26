import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { lighting } from '../config'

const FLOOR_Y = -0.78

/** Softboxes that metal parts reflect. Rendered once into a small cubemap. */
function Softboxes() {
  return (
    <Environment resolution={512} frames={1}>
      <Lightformer form="rect" intensity={3.2} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[7, 2.4, 1]} />
      <Lightformer form="rect" intensity={4} position={[-5, 1.2, 2]} rotation-y={Math.PI / 2} scale={[1.6, 6, 1]} />
      <Lightformer form="rect" intensity={1.4} position={[5, 1, 3]} rotation-y={-Math.PI / 2} scale={[3, 5, 1]} />
      <Lightformer form="rect" intensity={6} color={lighting.rimColor} position={[4, 1.5, -5]} scale={[1.2, 6, 1]} />
      <Lightformer form="rect" intensity={5} color={lighting.rimColor} position={[-4, 1.5, -5]} scale={[0.9, 6, 1]} />
      <Lightformer form="rect" intensity={0.5} position={[0, 0.5, 7]} rotation-y={Math.PI} scale={[6, 3, 1]} />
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
  varying vec2 vFloor;
  void main() {
    float glow = pow(smoothstep(1.0, 0.0, length(vFloor / vec2(3.0, 1.9))), 2.2);
    // the reflective floor only shows in a pool around the model, then fades to pure black
    float cover = smoothstep(0.1, 1.0, length((vFloor + vec2(0.0, 0.7)) / vec2(2.6, 2.7)));
    // tiny dither hides banding on black
    float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
    gl_FragColor = vec4(uColor * max(glow * uOpacity + grain * step(0.001, glow), 0.0), cover);
    #include <colorspace_fragment>
  }
`

function Floor() {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(lighting.floorGlow) },
      uOpacity: { value: lighting.floorGlowOpacity },
    }),
    [],
  )
  return (
    <group position-y={FLOOR_Y}>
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
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
        <planeGeometry args={[30, 30]} />
        <shaderMaterial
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

export function Studio() {
  const rimTarget = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    rimTarget.position.set(0, 0.2, 0)
    rimTarget.updateMatrixWorld()
  }, [rimTarget])

  return (
    <>
      <Softboxes />
      <primitive object={rimTarget} />
      <spotLight
        target={rimTarget}
        position={[-2.6, 3.4, -3.6]}
        color={lighting.rimColor}
        intensity={lighting.rimIntensity}
        angle={0.5}
        penumbra={1}
      />
      <spotLight
        target={rimTarget}
        position={[3, 2.8, -3.4]}
        color={lighting.rimColor}
        intensity={lighting.rimIntensity * 0.6}
        angle={0.5}
        penumbra={1}
      />
      <spotLight target={rimTarget} position={[0, 6, 1.5]} intensity={70} angle={0.42} penumbra={1} />
      <Floor />
    </>
  )
}
