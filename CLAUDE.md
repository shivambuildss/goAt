# goAt product site

Premium one-page 3D website for a fictional headphone brand. See `PLAN.md` for the phases.

## Stack

Vite, React, TypeScript, Three.js, React Three Fiber, drei, GSAP ScrollTrigger, Lenis, Tailwind CSS. No backend.
Use the latest mutually compatible versions. GSAP is the animation library here; do not add another.

## Workflow

- Build one phase at a time, in the order in `PLAN.md`.
- After each phase: run `npm run build`, fix all type and console errors, start the dev server, list exactly what to check, then STOP until the user says "next".
- Do not start work from a later phase early.

## Content rules

- All copy, colors, prices and model poses live in `src/config.ts`. Never hard-code them in components.
- Use original copy and design. Never copy an existing brand's logo, text or assets.
- Very little copy. Short headlines.
- Missing media gets a neat placeholder. List every file the user must supply, with name and size.

## Design rules

- Pure black background, white and grey text, one blue accent used for buttons and focus rings.
- Large, tight sans-serif headlines (Geist). Generous spacing. Rounded dark cards.
- Cinematic studio lighting with soft highlights on metal.
- Icons are SVG, never emoji.

## 3D rules

- The headphone built in `src/three/headphoneModel.ts` (shapes in `geometry.ts`) is the FINAL model, rebuilt after Phase 3 to match the user's reference images. Keep its shape, materials and lighting unless the user asks for a change. There is no GLB.
- Four recolorable parts: `headband` (outer metal, end caps), `cushions` (ear pads, headband pad), `cups`, `rods` (hinges, yokes, dial). Rods stay neutral metal. `syncColors` derives the trim, fibre and thread colors.
- Fabric and brushed metal are per-pixel shaders (`knit.ts`, `brushed.ts`). Every detail must fade out before it gets smaller than a pixel, and keep `safeOutputGlsl`, or the floor reflection shows blocky glitches.
- The loose fibres are on layer 1 and left out of the floor reflection.
- The model goes through `fitModel` (auto-center, auto-scale).
- The brand word lives in the main canvas on layer 1, behind the headphone and hidden from the floor reflection. Particles and sharp text share one layout (`wordLayout.ts`).
- Intro: particles form the goat icon, hold 0.8s, then morph into the word. The whole intro stays under 4 seconds (`particles.seconds`).
- The icon shape lives in `src/lib/brandIcon.ts` (nav, footer, particles). `public/favicon.svg` is a copy: change both.
- The color picker has its own small canvas (`PickerScene.tsx`) on wide screens; compact screens fade between the `finish-*` images instead. Both canvases stop drawing off screen.
- Shapes are built once and shared by both canvases (`sharedModel` in `Headphone.tsx`). Compact screens get the light model: half the triangles (`thin`), 2 fibre layers, pixel ratio up to 1.5.
- Nothing may be rebuilt when the pixel ratio drops during scrolling.
- `feature-*`, `card-*` and `finish-*` WebP files in `public/media` are renders of this model with a transparent background (`card-battery` is a still from the user's video). Re-render them if the model changes.
- No remote HDRIs: lighting is built from Lightformers.
- Do not set React state inside `useFrame`; mutate refs.

## Motion rules

- Lenis and ScrollTrigger stay in sync through `src/lib/useSmoothScroll.ts`. Never start a second Lenis or rAF loop.
- The scroll story is one timeline in `src/lib/useStory.ts`. It writes `storyState`; the scene reads it each frame. The canvas is pinned with CSS sticky. Do not add other scroll-driven values for the 3D scene outside it.
- Other pinned sections (`Lifestyle.tsx`) use their own timeline with the shared `src/lib/followScroll.ts`.
- `lifestyle.mp4` never autoplays: scroll position sets its time. It is 48 fps with a key frame every 4 frames, so seeking stays smooth. Its poster must be its first frame.
- `followScroll.ts` is a soft spring: motion must start and stop gently. To make the story quicker, lower `smoothing` or `travel` a little; never replace the spring with a plain lerp.
- Upright phones load `lifestyle-mobile.mp4`, a crop of `lifestyle.mp4` with the same framing. Replace both together.
- Avoid CSS masks on large moving elements; paint a gradient over them instead.
- Entrances: mark elements `data-rise` and call `useReveal(root)`. The slider timer and slide moves are CSS.
- Wheel sensitivity lives in `scrolling` in config; story speed in `story.scroll`.
- Never import three.js into files used by the page shell; the 3D scene is a separate, lazy chunk.
- Use `useGSAP` so animations clean up. Animate transform and opacity only.
- Scroll-driven motion must be smooth in both directions.
- Respect `prefers-reduced-motion`: show the final state, no float, no Lenis.

## Quality bar

- Works from 360px wide. Touch targets at least 44px. Text contrast at least 4.5:1.
- Everything reachable by keyboard with a visible focus ring.
- No console errors.
