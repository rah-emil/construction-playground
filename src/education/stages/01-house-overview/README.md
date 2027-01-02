# 01-house-overview

First lesson: the house as systems, four building technologies, participants (topics 0, 3, 4).

- `scene.ts`: labels follow `model.rooms` and house size; the exploded view labels repeat the lift of `src/engine/rules.ts`
  (`LIFT`), so check them if that table changes.
- `technologies` overlay: four corner models on the empty plot, drawn from primitives. Sizes are for the eye only.
  Each body has a `part` (name, purpose, material), so a click opens its card. The sheet on the timber frame stands for OSB;
  it is drawn with the plain wood pattern, half transparent.
- Sources used only here: two Designing Buildings pages (load-bearing wall, timber frame), opened 2026-12-31;
  seven pages about OSB, plywood and chipboard, opened 2027-01-02. Of EN 300 and EN 312 only the public preview was read.
- `skeleton` worked example (not code): cantilever wall 2 x 0.25 m, h = 3 m, with shear (G = E / 2.4, factor 1.2) against a
  0.30 x 0.30 m column fixed at both ends (12EI/h³) gives a stiffness ratio of 46.8, rounded to 45. Uncracked, rigid base.
  The moment of inertia ratio alone is 247: do not use it as the ratio of forces. `tests/unit/education` checks the numbers.

Gaps: see `manifest.json` → `progress`.
