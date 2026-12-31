# 30-tiles-floors-paint

- `scene.ts`: layout, adhesive, suspended ceiling and raking light are free-standing schemes (z = -4, `layers: []`).
- `tasks.ts`: calculation (number of tiles, follows `params.tileSize`), parameter (width of cut tiles, changes
  `tileSize` of the model), choice (floor finish, changes `floorFinish`).

The model draws ceilings directly under the slab; the suspended one exists only as a scheme. Gaps: `manifest.json`.
