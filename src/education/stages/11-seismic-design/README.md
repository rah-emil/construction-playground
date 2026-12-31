# 11-seismic-design

- Comparison models (`layers: []`): `zones`, `soil-rhythm`, `plan-shape`, `soft-storey`, `short-column`, `infill`, `damage-order`, `old-house`.
- On the house: `inertia` (bare frame), `hoop-zones` (column cages before the formwork), `loose-things`, `after-quake` (finished house).
- Experiment `src/education/experiments/15-ground-shaking.ts`: elastic Type 1 spectrum of the Cyprus annex (`shared/seismic.ts`).
- Zone values 0.15 / 0.20 / 0.25 g come from the Cyprus national annex. The map of 2004 is under review: re-check it.
- `tasks.ts` → `mass`: force = weight x ground acceleration. No amplification, no ductility: a comparison, not a design.

Reinforcement and joints in detail are stage 19. Gaps: `manifest.json` → `progress`.
