import type * as THREE from 'three'
import { knit } from '../config'
import { noiseGlsl, safeOutputGlsl } from './noise'

/**
 * Soft wool knit, calculated per pixel instead of read from a texture.
 * Every layer of detail (stitches, then finer and finer fibres) fades to its average
 * before it gets too small to draw or too squashed at steep angles. That prevents moire.
 */
const declarations = /* glsl */ `
  varying vec3 vKnit;
  varying vec3 vKnitNormal;
  ${noiseGlsl}

  float knitStitch(vec2 p) {
    float across = abs(fract(p.x) - 0.5) * 2.0;           // 0 in the middle of a column
    float column = 0.5 + 0.5 * cos(3.14159265 * across);  // rounded, soft valleys
    float strands = 0.5 + 0.5 * cos(6.2831853 * (p.y * 1.25 + 0.42 * across));
    return column * (0.45 + 0.55 * strands);
  }

  float knitHeight(vec3 p, vec3 w) {
    return w.x * knitStitch(p.zy) + w.y * knitStitch(p.xz) + w.z * knitStitch(p.xy);
  }

  vec3 knitBump(vec3 viewPos, vec3 n, vec2 slope, float side) {
    vec3 sx = normalize(dFdx(viewPos));
    vec3 sy = normalize(dFdy(viewPos));
    float lx = length(dFdx(viewPos));
    float ly = length(dFdy(viewPos));
    vec3 r1 = cross(sy, n);
    vec3 r2 = cross(n, sx);
    float det = dot(sx, r1) * side;
    vec3 gradient = sign(det) * (slope.x / lx * r1 + slope.y / ly * r2);
    return normalize(abs(det) * n - gradient);
  }
`

const apply = /* glsl */ `
  {
    // yarn is never perfectly straight
    vec3 wobble = vec3(noise3(vKnit * 9.0), noise3(vKnit * 9.0 + 40.0), noise3(vKnit * 9.0 + 80.0)) - 0.5;
    vec3 p = (vKnit + wobble * 0.03) * ${knit.stitchesPerUnit.toFixed(2)};
    vec3 px = dFdx(p);
    vec3 py = dFdy(p);
    vec3 w = pow(abs(normalize(vKnitNormal)), vec3(5.0));
    w /= w.x + w.y + w.z;

    float stitchesPerPixel = max(length(px), length(py));
    float facing = abs(dot(normal, normalize(vViewPosition)));
    float steep = smoothstep(0.15, 0.6, facing);
    float visible = (1.0 - smoothstep(0.12, 0.3, stitchesPerPixel)) * steep;

    // fibres: three sizes of soft noise
    float fibre = 0.0;
    float cells = ${knit.fibresPerUnit.toFixed(1)};
    float weight = 0.5;
    for (int i = 0; i < 3; i++) {
      vec3 q = (vKnit + wobble * 0.05) * cells * vec3(1.0, 0.45, 1.0) + float(i) * 13.0;
      fibre += (noise3(q) - 0.5) * weight * drawable(max(length(dFdx(q)), length(dFdy(q))));
      cells *= 2.2;
      weight *= 0.8;
    }

    float h = knitHeight(p, w);
    vec2 slope = vec2(knitHeight(p + px, w) - h, knitHeight(p + py, w) - h) * visible;
    slope += vec2(dFdx(fibre), dFdy(fibre)) * 2.2 * steep;
    normal = knitBump(-vViewPosition, normal, slope * ${(knit.depth / knit.stitchesPerUnit).toFixed(5)}, faceDirection);
    // valleys are a little darker; fades to the average so brightness never shifts
    diffuseColor.rgb *= 1.0 - ${knit.shade.toFixed(2)} * mix(0.64, 1.0 - h, visible);
    diffuseColor.rgb *= max(0.0, 1.0 + fibre * ${knit.heather.toFixed(2)});
  }
`

const vertexDeclarations = /* glsl */ `
  attribute vec3 aKnit;
  attribute vec3 aKnitNormal;
  varying vec3 vKnit;
  varying vec3 vKnitNormal;
`

/** Geometry must carry `aKnit` (position on the flat fabric) and `aKnitNormal`. */
export function addKnit(material: THREE.MeshPhysicalMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexDeclarations}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKnit = aKnit;\nvKnitNormal = aKnitNormal;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${declarations}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${apply}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${safeOutputGlsl}`)
  }
  material.customProgramCacheKey = () => 'knit'
}

/**
 * Loose wool fibres: the fabric drawn again in thin layers, each a little further out
 * and see-through except where a fibre passes. Instance number = layer.
 */
export function addFuzz(material: THREE.MeshStandardMaterial, light: boolean) {
  const layers = knit.fuzz.layers[light ? 'mobile' : 'desktop'].toFixed(1)
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexDeclarations}\nvarying float vLayer;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vKnit = aKnit;
        vKnitNormal = aKnitNormal;
        vLayer = (float(gl_InstanceID) + 1.0) / ${layers};
        transformed += objectNormal * vLayer * ${knit.fuzz.length.toFixed(4)};`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vKnit;\nvarying vec3 vKnitNormal;\nvarying float vLayer;\n${noiseGlsl}`,
      )
      .replace(
        '#include <alphatest_fragment>',
        `{
          // fibres bend as they rise
          vec3 q = (vKnit + sin(vKnit.zxy * 41.0) * vLayer * 0.012) * ${knit.fuzz.perUnit.toFixed(1)};
          float sharp = drawable(max(length(dFdx(q)), length(dFdy(q))) * 0.8);
          // the thin lines where noise crosses its middle value curl around like loose wool
          float strand = 1.0 - min(abs(noise3(q) - 0.5), abs(noise3(q.yzx + 9.0) - 0.5)) * 2.0;
          // and only some of them reach the outer layers
          strand -= 0.25 * vLayer;
          float cover = smoothstep(0.8, 0.97, strand);
          float average = 0.3 * (1.0 - 0.8 * vLayer);
          diffuseColor.a *= mix(average, cover, sharp) * ${knit.fuzz.opacity.toFixed(2)};
          diffuseColor.rgb *= 0.7 + 0.6 * vLayer;
          // skip the lighting where there is no fibre: most of the area
          if (diffuseColor.a < 0.02) discard;
        }`,
      )
  }
  material.customProgramCacheKey = () => `fuzz-${layers}`
}
