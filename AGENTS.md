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

## Fact check and review
Mandatory for every change to this repository, before it is merged or pushed to `master`. The author's own
check and green tests do not replace it.
1. **Independent.** Done by someone who did not write the change: a separate agent with a fresh context, or a person.
   Start a subagent for it; this rule is the request to do so. Give it the diff and the task, not your conclusions.
2. **Fact check.** Every new or changed fact in lessons, questions, labels, the 3D scene, calculations, catalogue and docs:
   open the cited source again and compare the statement, number, unit and region; recalculate the numbers. A fact that
   needs a source (table in `docs/research-guidelines.md`) and has none gets one or is removed; an invented teaching
   value is labelled `demo-assumption`. A source that cannot be opened now: record the fact as unverified.
   No facts in the change: say so and do only the review.
3. **Review.** Read the whole diff for errors, contradictions with other stages and docs, broken rules of this file and
   missing tests. For a visible change, also look at it in a browser.
4. **Fix and repeat.** Fix every confirmed mistake, then have the corrections, and anything else changed after the review,
   checked again the same way.
5. **Record in the pull request:** who checked (AI or a named person), what was checked, what was found and fixed, what
   stays unverified. For a stage, also add an entry to `progress.reviews` (the entry itself needs no new
   check). Until both checks are done, the pull request stays a draft and says which one is missing.

An AI check is not a professional engineering review.

## Merge and update localhost
The owner has approved this in advance: do not ask for approval of each pull request. Finish the work yourself.
1. **Merge** your own pull request, or one handed over to you, into `master` when the fact check and review are done and
   recorded and every confirmed mistake is fixed. Just before merging run `git fetch`: the branch must contain the current
   `origin/master`, and both CI jobs, `check` and `e2e`, must be present and passed on its latest commit. Then
   `gh pr merge <number> --merge --match-head-commit <sha>`. Never force-push `master`.
   After a clean merge of `master` into the branch, check yourself how the changes work together. Conflicts you resolved
   and fixes it needed get an independent check.
2. **Update localhost.** `http://localhost:5180` is the dev server of the owner's main checkout (the first line of
   `git worktree list`), on `master`. Run `git pull --ff-only` there; the server picks the files up itself. If
   `package-lock.json` changed: make sure the process on 5180 runs from this checkout, stop it, run `npm ci`, start
   `npm run dev` there again, detached, so that it outlives your session. Not running: start it the same way.
   If that checkout has local changes, another branch or no fast-forward, leave it as it is. Then, or when you are not
   allowed to restart the server or have no access to this computer, tell the owner that localhost is not updated.
   Never touch port 5173: it belongs to another project.
3. **Keep the learner's progress.** It is stored in the browser for this address: do not change the port or clear the site
   data; a changed shape of saved state needs a migration (architecture rule 5).
4. **Look and report.** Open the changed place on localhost; in the owner's own browser only look, do not tick steps or
   answer questions. Then tell the owner briefly what changed, what the review found and what stays unverified.

Ask the owner before merging only when a decision is really theirs: the goal or scope changes, saved progress would be
lost, or a serious finding cannot be resolved.

## Done means
It works in the browser, tests pass, docs are updated (`docs/stage-progress.md` is generated: `npm run docs:progress`),
the independent fact check and review are done and recorded, the change is in `master` and on localhost (or the owner
knows why not), manifest `status` and `progress` are honest.
`reviewed` needs a named reviewer and scope in `progress.reviews`.
