# goAt: build plan

One phase at a time. Each phase ends with a clean build, a running dev server, a checklist, and a stop.

| Phase | Delivers | Status |
| --- | --- | --- |
| 1. 3D hero | Setup, config file, thin nav, loader, headphone with entrance and float, studio lighting, rim light, floor reflection, price and Buy | Ready for review |
| 2. Particles | ~8,000 GPU particles form the brand name behind the headphone, then crossfade to sharp gradient text | |
| 3. Scroll story | Pinned canvas, three scrubbed steps (Peach, Lilac, Cream), part recoloring, tinted floor glow | |
| 4. Content | Feature slider, video into three columns, ring slot, five tall cards, color picker, service cards, footer | |
| 5. Sound ring | Shader ring, gradient headline, two stats | |
| 6. Mobile, speed, launch | 360px layout, off-screen pausing, GLB compression, accessibility, WebGL fallback, SEO, deploy steps | |

## How it fits together

- **One 3D stage.** `Stage` holds a sticky full-screen canvas; page sections scroll over it. Phases 2 and 3 extend this canvas instead of adding new ones.
- **One model pipeline.** The placeholder and the real GLB both go through the same part materials and the same auto-center / auto-scale step, so swapping them changes nothing else.
- **One config file.** `src/config.ts` holds copy, prices, colors, material names and poses.
- **One clock for scroll.** Lenis runs on GSAP's ticker and drives `ScrollTrigger.update`.
- **Media manifest.** A small Vite plugin lists what is in `public/models` and `public/media`, so missing files show placeholders with no 404 errors.
