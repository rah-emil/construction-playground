# 10-structural-loads

- On the house: `load-types`, `load-path`, `tributary` (axes are derived from `params`, see `axisX`, `axisZ`).
- Stand-alone schemes (`layers: []`): `bending`, `moment`, `spans`, `section-shape`, `sway`. Sagging is exaggerated on purpose.
- `tasks.ts` → `span-height`: simply supported beam, uniform load. The stiffness of cracked concrete (10 GPa) and the
  limit L/300 are teaching values and say so in the task.

Seismic design is stage 11, reinforcement in detail is stage 19. Gaps: `manifest.json` → `progress`.
