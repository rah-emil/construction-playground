# 12-systems-energy-design

- `envelope.ts`: layers of the wall and the roof with catalogue-like conductivities, shared by `scene.ts` and `tasks.ts`.
  U-values come from `uValue` of `@/construction`.
- `wall-layers` is an enlarged stand-alone wall; the temperature line is calculated from the current parameters.
- The target 0.4 W/(m2K) is the Cyprus limit of 2017 for new walls and slabs, used as history. The limits in force were not verified.
- `clash` compares two stand-alone beams, no hole sizes are given on purpose.

Details of every system: stages 25-28. Gaps: `manifest.json` → `progress`.
