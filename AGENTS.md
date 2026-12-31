# AGENTS.md — Construction Playground

Personal interactive simulator that teaches, in a browser, how a house is built: from choosing the plot to living in the
finished house. One reference house (near Limassol, Cyprus) is assembled step by step in 3D. No backend, no accounts,
static build. The interface and lessons are in **Russian**; code, file names and identifiers are in **English**.

Read next: `docs/architecture.md`, `docs/contracts.md`. To work on one stage: `docs/stage-development-guide.md`
and `prompts/deepen-stage.md`.

## Commands
`npm run dev` · `npm run typecheck` · `npm run lint` · `npm test` · `npm run build` · `npm run test:e2e` (needs a build)

## Architecture rules
1. The domain model is the source of truth. `src/domain` and `src/construction` never import Vue, Pinia or Babylon.
2. `src/engine` is the only place that imports Babylon. It draws a model; it never stores building data.
3. The estimate is calculated only from `takeoff` lines of building elements. Never type a quantity by hand.
4. An element has one `addedBy` operation, an operation has one stage: nothing is counted twice.
5. State that is saved is plain JSON with a `version`. Changing its shape needs a migration in `src/services`.
6. Same input, same output: no `Math.random()` and no dates in generators.
7. Adding a stage must not require edits outside its folder, except new catalogue ids or operations.
8. Import a module from its entry file (`@/construction`, `@/catalog`, ...), not from its internals.

## Coordinates and units
Metres, degrees, kg, °C, EUR. x = east, y = up, z = north; y = 0 is the top of the structural ground slab. Details:
`src/domain/geometry.ts`. Millimetres are only a display format.

## 3D scene
- Parametric geometry from primitives; no external models. Bodies must not overlap: stop layers at each other's faces.
- Everything created must be disposed. Mesh, material and texture counts must return to the same value when a stage is reopened.
- Many equal parts (bars, blocks, tiles) belong in one mesh, never one mesh each.

## Educational content
- Write for an adult without building education: short sentences, a term is explained at first use, Russian + English name.
- Answer: what is it, what for, how does it work, why this one, alternatives, what if it is skipped, how is it checked, cost.
- Give the cause, not only the rule. No filler and no repeated warnings: one contextual note where the risk is.
- Every task has a real decision, a visible result and an explanation of right AND wrong answers.
- Correct quiz answers must not be recognisable by length or position.

## Facts and sources
- Never invent sources, standard numbers, clause numbers, legal requirements, prices or material properties.
- Open a source before citing it; record it in `src/education/references` with the date. Standards behind a paywall are
  cited with `access: "abstract"` and only for what the public abstract says.
- Mark statements with `ClaimKind`. Unknown value: leave it out. Demo price or assumption: say so.
- Teaching calculations are not engineering design. Never state that a plot, foundation or structure is suitable or safe.

## Tests
New calculation: unit test with a hand-checked number. New stage: `npm test` validates its structure automatically.
Before finishing: typecheck, lint, tests, build, and look at the result in a real browser.

## Done means
Works in the browser, tests pass, docs updated (`docs/stage-progress.md` is generated: `npm run docs:progress`),
manifest `status` and `progress` are honest. `reviewed` needs a named reviewer and scope in `progress.reviews`.
