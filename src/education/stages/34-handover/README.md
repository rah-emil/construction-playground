# 34-handover

Testing, acceptance, defects, as-built documents, final cost, commissioning (topics 99–104).

- `scene.ts` reads real element positions (`boxOf`) and rooms, so marks follow a changed house. `costShares` splits the
  estimate of the current model by groups of stages; only percentages are shown because prices are demo prices.
- `substages.ts` 8 views: x-ray of services, plan cuts for air and rooms, facade with defects, cost bars, milestones.
- `tasks.ts` choice (partial acceptance), sort (priority of defects), parameter (air flow = speed × area).

Boundaries: tests before closing the walls = stage 25; ageing and maintenance = stage 35; permits = stage 13.
Gaps: `manifest.json` → `progress`.
