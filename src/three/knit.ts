import type * as THREE from 'three'
import { knit } from '../config'

/**
 * Soft knit, calculated per pixel instead of read from a texture.
 * It is projected straight onto the surface, so stitches keep one size and never
 * pinch, and it fades to plain fabric before stitches get too small to draw
 * (far away) or too squashed (steep angles). That is what prevents moire.
 */
const declarations = /* glsl */ `
  varying vec3 vKnit;
  varying vec3 vKnitNormal;

  float knitStitch(vec2 p) {
    float across = abs(fract(p.x) - 0.5) * 2.0;           // 0 in the middle of a column
    float column = 0.5 + 0.5 * cos(3.14159265 * across);  // rounded, soft valleys
    float strands = 0.5 + 0.5 * cos(6.2831853 * (p.y * 1.25 + 0.42 * across));
    return column * (0.5 + 0.5 * strands);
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
    vec3 p = vKnit * ${knit.stitchesPerUnit.toFixed(2)};
    vec3 px = dFdx(p);
    vec3 py = dFdy(p);
    vec3 w = pow(abs(normalize(vKnitNormal)), vec3(5.0));
    w /= w.x + w.y + w.z;

    float stitchesPerPixel = max(length(px), length(py));
    float facing = abs(dot(normal, normalize(vViewPosition)));
    float visible = (1.0 - smoothstep(0.07, 0.2, stitchesPerPixel)) * smoothstep(0.2, 0.75, facing);

    float h = knitHeight(p, w);
    vec2 slope = vec2(knitHeight(p + px, w) - h, knitHeight(p + py, w) - h);
    normal = knitBump(-vViewPosition, normal, slope * ${(knit.depth / knit.stitchesPerUnit).toFixed(5)} * visible, faceDirection);
    // valleys are a little darker; fades to the average so brightness never shifts
    diffuseColor.rgb *= 1.0 - ${knit.shade.toFixed(2)} * mix(0.62, 1.0 - h, visible);
  }
`

/** Geometry must carry `aKnit` (position on the flat fabric) and `aKnitNormal`. */
export function addKnit(material: THREE.MeshPhysicalMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aKnit;
        attribute vec3 aKnitNormal;
        varying vec3 vKnit;
        varying vec3 vKnitNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vKnit = aKnit;
        vKnitNormal = aKnitNormal;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${declarations}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${apply}`)
  }
  material.customProgramCacheKey = () => 'knit'
}
