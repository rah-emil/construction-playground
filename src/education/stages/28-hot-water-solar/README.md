# 28-hot-water-solar

- `scene.ts`: sun paths and the tilt scheme are calculated with `@/services/sun` (the paths follow
  `params.orientation`). Tank, thermosiphon, tilt and day chart are free-standing schemes (z = -4, `layers: []`).
- `scene.ts`, `cut-off`: the labels follow the receiver, contactor and breakers of the model (`systems/solar.ts`,
  `METER_CABINET` and `SUPPLY_BOX` in `systems/power-supply.ts`); a house without PV modules gets one note instead.
- `scene.ts`, `water-way` and `heater-line`: labels follow the pipes, cables and devices of `systems/water-heating.ts`.
- `tasks.ts`: parameter (tilt and direction), calculation (heat of a tank), choice (number of panels, changes the model).

The 300 l tank of the model is larger than the typical Cyprus set quoted in the theory. Gaps: `manifest.json`.
