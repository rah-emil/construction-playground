# 0003 — Toolchain
- TypeScript is pinned to 6.0.x: typescript-eslint 8 supports versions below 6.1.
- Hash routes and relative base: GitHub Pages without server rewrites.
- Babylon meshes merged per element instead of thin instances: simple picking and disposal, enough for a few hundred elements.
- HTML labels over the canvas instead of @babylonjs/gui: crisp text, smaller bundle, accessible.
- Section cuts are closed with generated hatched faces, no CSG library: instant, clickable, reads like a drawing.
- Havok only in a separate stability demo. Construction itself is animated, not simulated.
