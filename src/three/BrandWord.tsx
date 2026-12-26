import { useGSAP } from '@gsap/react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { particles } from '../config'
import { useIsCompact, useReducedMotion } from '../lib/useMediaQuery'
import { storyState } from '../lib/storyState'
import { layoutIcon, layoutWord, loadWordFont } from './wordLayout'

/** The word lives on its own layer so the floor does not mirror it. */
const WORD_LAYER = 1

const vertexShader = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aIcon;   // place in the goat icon; position is the place in the word
  attribute vec4 aSeed;   // x: delay, y: phase, z: size, w: 1 when loose
  uniform float uForm;    // 0 scattered, 1 icon formed
  uniform float uMorph;   // 0 icon, 1 word
  uniform float uTime;
  uniform float uFade;    // opacity of the particles that form the letters
  uniform float uMaster;  // fades everything as the story starts
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uDistance;
  uniform float uUnit;    // 1% of the screen height
  uniform vec2 uRange;    // bottom, top of the letters
  uniform vec2 uIconRange;
  uniform vec3 uTop;
  uniform vec3 uBottom;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = clamp((uForm - aSeed.x * 0.5) / 0.5, 0.0, 1.0);
    float settle = 1.0 - pow(1.0 - t, 3.0);
    float loose = aSeed.w;
    float phase = aSeed.y * 6.2831;

    // icon to word: every dot leaves at its own moment, eases both ways and swings out a little
    float m = clamp((uMorph - aSeed.z * 0.35) / 0.65, 0.0, 1.0);
    float travel = m * m * m * (m * (m * 6.0 - 15.0) + 10.0);
    float air = sin(m * 3.14159265) * (1.0 - loose);
    vec3 place = mix(aIcon, position, travel);
    place += vec3(cos(phase), sin(phase), sin(phase * 2.0)) * air * uUnit * 3.0;

    vec3 p = mix(aStart, place, settle);

    // gusts: neighbours move together, and the push dies out on arrival
    vec3 gust = vec3(
      sin(p.y / (uUnit * 14.0) + uTime * 2.1 + phase * 0.25),
      sin(p.x / (uUnit * 22.0) + uTime * 2.6 + phase * 0.35),
      cos(p.x / (uUnit * 18.0) + uTime * 1.8 + phase)
    );
    p += gust * vec3(5.0, 11.0, 12.0) * uUnit * (1.0 - settle);

    // loose dust keeps wandering
    p.xy += loose * settle * uUnit * vec2(
      sin(uTime * 0.23 + phase) * 2.6 + sin(uTime * 0.11 + phase * 3.0) * 1.8,
      cos(uTime * 0.19 + phase * 2.0) * 2.2
    );

    float height = mix(
      clamp((aIcon.y - uIconRange.x) / (uIconRange.y - uIconRange.x), 0.0, 1.0),
      clamp((position.y - uRange.x) / (uRange.y - uRange.x), 0.0, 1.0),
      travel
    );
    vColor = mix(uBottom, uTop, height);
    float twinkle = 0.5 + 0.3 * sin(uTime * 0.7 + phase * 5.0);
    vAlpha = smoothstep(0.0, 0.2, t) * mix(uFade, twinkle, loose) * uMaster;

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * uPixelRatio * (0.7 + aSeed.z * 0.6 + loose * 0.3)
      * mix(1.45, 1.0, max(travel, loose)) * (uDistance / -view.z);
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.25, d) * vAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`

/** Color values passed through untouched, to match the 2D canvas text exactly. */
const rawColor = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

interface Props {
  play: boolean
  /** Show the finished word at once. */
  skipIntro: boolean
  /** Called when the icon starts turning into the word: time for the hero text. */
  onFormed: () => void
}

export function BrandWord({ play, skipIntro, onFormed }: Props) {
  const compact = useIsCompact()
  const reduced = useReducedMotion()
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  // Separate numbers, so the word is not rebuilt when only the canvas position changes
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const size = useMemo(() => ({ width, height }), [width, height])
  const dpr = useThree((s) => s.viewport.dpr)
  // The word keeps the sharpness it was made with: lowering it mid-scroll must not rebuild it
  const [wordDpr] = useState(dpr)
  const [fontReady, setFontReady] = useState(false)
  const group = useRef<THREE.Group>(null)
  const finished = useRef(false)
  const sharp = useRef({ opacity: 0 })
  const count = particles.count[compact ? 'mobile' : 'desktop']

  useEffect(() => {
    let active = true
    const done = () => active && setFontReady(true)
    loadWordFont().then(done, done)
    return () => {
      active = false
    }
  }, [])

  const [dust, text] = useMemo(
    () => [
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uForm: { value: 0 },
          uMorph: { value: 0 },
          uTime: { value: 0 },
          uFade: { value: 1 },
          uMaster: { value: 1 },
          uSize: { value: particles.size },
          uPixelRatio: { value: 1 },
          uDistance: { value: particles.text.distance },
          uUnit: { value: 1 },
          uRange: { value: new THREE.Vector2() },
          uIconRange: { value: new THREE.Vector2() },
          uTop: { value: rawColor(particles.text.gradient.top) },
          uBottom: { value: rawColor(particles.text.gradient.bottom) },
        },
      }),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    ],
    [],
  )

  const word = useMemo(() => {
    if (!fontReady) return null
    const layout = layoutWord({ ...size, dpr: wordDpr }, compact, count)
    const { box, points } = layout
    const icon = layoutIcon(size, compact, count)
    const looseCount = Math.round(count * particles.looseShare)

    const target = new Float32Array(count * 3)
    const iconTarget = new Float32Array(count * 3)
    const start = new Float32Array(count * 3)
    const seed = new Float32Array(count * 4)
    const between = (min: number, max: number) => min + Math.random() * (max - min)
    for (let i = 0; i < count; i++) {
      // loose ones come first, so the rest can be skipped once the text is sharp
      const loose = i < looseCount
      if (loose) {
        const angle = Math.random() * Math.PI * 2
        const reach = between(0.92, 1.25)
        target[i * 3] = box.x + Math.cos(angle) * box.width * 0.5 * reach
        target[i * 3 + 1] = box.y + Math.sin(angle) * box.height * 0.5 * reach
        iconTarget.set(target.subarray(i * 3, i * 3 + 3), i * 3)
      } else {
        target[i * 3] = points[i * 2]
        target[i * 3 + 1] = points[i * 2 + 1]
        iconTarget[i * 3] = icon.points[i * 2]
        iconTarget[i * 3 + 1] = icon.points[i * 2 + 1]
      }
      start[i * 3] = size.width * between(0.6, 1.15)
      start[i * 3 + 1] = box.y + size.height * between(-0.4, 0.4)
      start[i * 3 + 2] = size.height * between(-0.3, 0.12)
      seed.set([Math.random(), Math.random(), Math.random(), loose ? 1 : 0], i * 4)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(target, 3))
    geometry.setAttribute('aIcon', new THREE.BufferAttribute(iconTarget, 3))
    geometry.setAttribute('aStart', new THREE.BufferAttribute(start, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))

    const texture = new THREE.CanvasTexture(layout.canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
    return { ...layout, icon, geometry, texture, looseCount }
  }, [fontReady, size, wordDpr, compact, count])

  useEffect(
    () => () => {
      word?.geometry.dispose()
      word?.texture.dispose()
    },
    [word],
  )
  useEffect(
    () => () => {
      dust.dispose()
      text.dispose()
    },
    [dust, text],
  )

  // Face the camera at a fixed distance, scaled so 1 unit is 1 CSS pixel
  useLayoutEffect(() => {
    if (!word || !group.current) return
    const { distance } = particles.text
    camera.layers.enable(WORD_LAYER)
    group.current.quaternion.copy(camera.quaternion)
    group.current.position
      .set(0, 0, -distance)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    group.current.scale.setScalar(
      (2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / size.height,
    )
    dust.uniforms.uUnit.value = size.height / 100
    dust.uniforms.uRange.value.set(word.bottom, word.top)
    dust.uniforms.uIconRange.value.set(word.icon.bottom, word.icon.top)
    text.map = word.texture
    text.needsUpdate = true
    if (finished.current) word.geometry.setDrawRange(0, word.looseCount)
  }, [word, camera, size, dust, text])

  useLayoutEffect(() => {
    dust.uniforms.uPixelRatio.value = dpr
  }, [dust, dpr])

  const ready = word !== null
  const geometry = useRef(word)
  useLayoutEffect(() => {
    geometry.current = word
  }, [word])

  useGSAP(
    () => {
      if (!play || !ready || finished.current) return
      const { uForm, uMorph, uFade } = dust.uniforms
      const finish = () => {
        finished.current = true
        geometry.current?.geometry.setDrawRange(0, geometry.current.looseCount)
      }
      if (reduced || skipIntro) {
        sharp.current.opacity = 1
        uForm.value = 1
        uMorph.value = 1
        uFade.value = 0
        finish()
        onFormed()
        return
      }
      const [form, hold, morph, crossfade] = (['form', 'hold', 'morph', 'crossfade'] as const).map(
        (part) => particles.seconds[part] / particles.speed,
      )
      const leave = form + hold
      const arrive = leave + morph
      gsap
        .timeline({ onComplete: finish })
        .fromTo(uForm, { value: 0 }, { value: 1, duration: form, ease: 'none' })
        .call(onFormed, [], leave)
        .fromTo(uMorph, { value: 0 }, { value: 1, duration: morph, ease: 'none' }, leave)
        .to(sharp.current, { opacity: 1, duration: crossfade * 0.7, ease: 'sine.inOut' }, arrive)
        .to(uFade, { value: 0, duration: crossfade * 0.6, ease: 'sine.inOut' }, arrive + crossfade * 0.4)
    },
    { dependencies: [play, ready, reduced, skipIntro] },
  )

  useFrame((_, delta) => {
    if (play) dust.uniforms.uTime.value += Math.min(delta, 0.1)
    dust.uniforms.uMaster.value = storyState.word
    text.opacity = sharp.current.opacity * storyState.word
    if (group.current) group.current.visible = storyState.word > 0.001
  })

  if (!word) return null
  return (
    <group ref={group}>
      <mesh
        position={[word.box.x, word.box.y, 0]}
        material={text}
        renderOrder={2} // after the floor, which would otherwise paint over it
        ref={(mesh) => mesh?.layers.set(WORD_LAYER)}
      >
        <planeGeometry args={[word.box.width, word.box.height]} />
      </mesh>
      {!reduced && (
        <points
          geometry={word.geometry}
          material={dust}
          frustumCulled={false}
          renderOrder={3}
          ref={(points) => points?.layers.set(WORD_LAYER)}
        />
      )}
    </group>
  )
}
