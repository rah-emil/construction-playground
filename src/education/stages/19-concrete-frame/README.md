# 19-concrete-frame

Columns, beams and their joints (topics 41-43). The roof slab, props removal and the general structure check are in stage 20.

- Hoop spacing, hooks and joint hoops come from `src/construction/systems/frame.ts` (`HOOPS`, `STIRRUPS`). Overlays `drawing` and `joint-hoops` read the same function `columnHoops`, so the drawing never differs from the model.
- The spacing follows the detailing limits of EN 1998-1 for medium ductility (5.4.3.2.2, 5.4.3.3, 5.6.3). The frame itself is not designed.
- `drawing`, `hoop-compare`, `ticket` and `sway-compare` are separate schemes with the house hidden; shapes after an earthquake are exaggerated.
- The span task compares with a reference beam (5 m, 0.5 m high). The hoop task checks one rule of a drawing. Neither gives design values.
- Experiment: `src/education/experiments/14-storey-height.ts`.

Gaps and next steps: `manifest.json` -> `progress`.
