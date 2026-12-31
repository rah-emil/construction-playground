# 12-systems-energy-design

- `envelope.ts`: layers of the wall and the roof with catalogue-like conductivities, shared by `scene.ts` and `tasks.ts`.
  U-values come from `uValue` of `@/construction`.
- `wall-layers` is an enlarged stand-alone wall; the temperature line is calculated from the current parameters.
- The target 0.4 W/(m2K) is the limit for walls and roofs of new buildings in Cyprus decree KDP 121/2020. Later changes were not checked.
- The task `u-value` counts the facade up to the top of the parapet, like the estimate, and forces ETICS + EPS + hollow block.
- `clash` compares two stand-alone beams, no hole sizes are given on purpose.

Details of every system: stages 25-28. Gaps: `manifest.json` → `progress`.
