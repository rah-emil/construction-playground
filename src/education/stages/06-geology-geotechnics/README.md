# 06-geology-geotechnics

Ground investigation and all ten soil types (topics 9, 10).

- `scene.ts`: layer names, colours and thicknesses come from `environment.soil.layers`; the ten columns from `SOILS`.
  Depths are counted from the natural surface; the layers follow the slope.
- `columns`: how deep the load block sinks shows the settlement *level* of the profile, not a calculation.
- `ground.ts`: invented blow counts, depth of investigation and one-dimensional consolidation. `investigation.ts` draws
  the penetration test, the laboratory and the settlement in time; `helpers.ts` is shared by both scene files.

Gaps: no real borehole logs (see `manifest.json` → `progress`).
