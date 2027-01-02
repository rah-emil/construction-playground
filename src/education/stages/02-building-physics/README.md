# 02-building-physics

Forces, heat, water and air as real schemes (topic 1).

- `physics.ts`: pure formulas (layer temperatures, dew point by Magnus). Conductivities come from the catalogue.
- `scene.ts`: `specimens` and `bending` stand on the empty plot; other overlays lie in the cut planes from `cuts.ts`.
  Overlay bodies are clipped by a section and hidden by the cut face, so schemes on a cut use arrows only: arrows are not clipped.
- `bending`: both beams share sizes and load. The plain one is two straight halves turned about the top of the crack; the
  reinforced one is a parabola, its front cover is left out on the right to show the bars. Cracks are tapered cylinders on
  the face. Sag, crack width, sizes, number of bars and cracks are for the eye only. Solid bodies have a `part` (card on click).
- `layers`: exploded floor (bathroom) and roof. Layers are found in the model by id, sorted by height, and labelled with their
  real thickness; drawn thickness is for the eye only. The film under the screed has no body in the house, only a takeoff line.
- `wall-profile`, `dew-point`: arrows shifted along the wall in proportion to temperature = a temperature graph.

Gaps: see `manifest.json` → `progress`.
