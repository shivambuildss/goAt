import type * as THREE from 'three'
import { brushed } from '../config'
import { noiseGlsl, safeOutputGlsl } from './noise'

const declarations = /* glsl */ `
  ${noiseGlsl}
  // Hairlines: long along u, thin across v. Finer ones fade out first when small on screen.
  float hairlines(vec2 uv) {
    float total = 0.0;
    float lines = ${brushed.linesPerUnit.toFixed(1)};
    float weight = 0.3;
    for (int i = 0; i < 4; i++) {
      vec2 p = uv * vec2(2.5, lines);
      total += (noise3(vec3(p, float(i) * 7.0)) - 0.5) * weight * drawable(length(vec2(dFdx(p.y), dFdy(p.y))));
      lines *= 2.1;
      weight *= 1.1;
    }
    return total;
  }
`
const apply = /* glsl */ `
  {
    float line = hairlines(vUv);
    normal = normalize(normal + tbn[1] * line * ${brushed.depth.toFixed(3)});
    roughnessFactor = clamp(roughnessFactor + line * 0.1, 0.05, 1.0);
    diffuseColor.rgb *= 1.0 + line * ${brushed.contrast.toFixed(3)};
  }
`

/** Brushed metal. Lines run along the geometry's u, reflections stretch across them. */
export function addBrushed(material: THREE.MeshPhysicalMaterial, stretch = brushed.stretch) {
  material.anisotropy = stretch
  material.anisotropyRotation = Math.PI / 2
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${declarations}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${apply}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${safeOutputGlsl}`)
  }
  material.customProgramCacheKey = () => 'brushed'
}
