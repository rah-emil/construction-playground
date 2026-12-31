# 02-building-physics

Forces, heat, water and air as real schemes (topic 1).

- `physics.ts`: pure formulas (layer temperatures, dew point by Magnus). Conductivities come from the catalogue.
- `scene.ts`: `specimens` and `bending` stand on the empty plot; other overlays lie in the cut planes from `cuts.ts`.
  Overlay bodies are clipped by a section and hidden by the cut face, so schemes on a cut use arrows only: arrows are not clipped.
- `wall-profile`, `dew-point`: arrows shifted along the wall in proportion to temperature = a temperature graph.

Gaps: see `manifest.json` → `progress`.
