# Stage development guide

A stage is one folder in `src/education/stages/<NN-slug>/`. It is discovered automatically. You never edit the app core
to add or deepen a stage.

## Files
| File | Content |
|---|---|
| `manifest.json` | `StageManifest`: titles, goal, outcomes, topics, dependencies, status, honest `progress`. Loaded at start, keep it small |
| `theory.md` | Main lesson, Russian Markdown, 5–12 thousand characters, `##` sections, split between the steps by markers (see below). Glossary terms are linked automatically |
| `index.ts` | `export default defineStage({...})`: default view, tasks, quality, economics, key claims |
| `substages.ts` | `Substage[]` in teaching order, each with its own `StageView` |
| `scene.ts` | `StageOverlays`: arrows, labels, schemes, zones. Depends on the current model and environment |
| `mistakes.json` | `Record<substage id, MistakeNote[]>`: an explanation for every entry of `commonMistakes`, same text, same order |
| `quiz.json` | `QuizQuestion[]`, at least 3, one explanation per option |
| `bank.json` | `BankQuestion[]`, at least 24, other ones than in `quiz.json`: questions for the test at the end of the part. Rules: `docs/part-tests.md` |
| `references.json` | Ids of shared sources from `src/education/references/*.json`, or full `Reference` objects used only here |
| `README.md` | For the next developer: what is here, decisions, gaps |

Types: `src/domain/education.ts`. Example of a deep stage: `17-foundation`. Empty starting point: `docs/stage-template/`.

## Theory structure
1. What it is and what for, with a picture in words tied to the 3D scene ("синяя линия на разрезе — ...").
2. How it works: the physical principle, one idea at a time.
3. Options and why one is chosen: a comparison table when there are 3+ options.
4. Links with earlier and later stages.
5. What happens when it is skipped or done badly.
6. What a professional must calculate or check, and what the owner can ask them.

The lesson is read page by page: overview, steps, summary. A step page goes in one order: its theory, the work with
materials and tools, mistakes, cost. So the text about a step must be marked as its own:
```
Introduction to the stage.

<!-- step: gravel -->

Theory of the step `gravel`.

<!-- step: summary -->

What closes the stage: who checks it, what to ask, what comes next.
```
- A marker stands on its own line between blank lines. Its id is a substage id, `overview` or `summary`; a test checks it.
  Pieces of one step are joined in their order, so the text may come back to a step.
- Give every substage some theory. A piece starts with a sentence that is clear without the previous page.
- `operations` of a substage names the work it is about: the page shows its cost and new elements. Leave it out of steps
  that only explain or check. An operation belongs to one step; a test checks it.
- Never tell the reader to switch a step, a view or a tab: the text is already next to its picture.
- General checks, tasks, questions, the estimate and sources are shown on the summary page by themselves.

Mark non-obvious statements at the end of a sentence with a source: `[[ref:source-id]]`. Mark kind of statement with
`{{physics}}`, `{{common-practice}}`, `{{regional-practice}}`, `{{regulation}}`, `{{manufacturer}}`, `{{demo-assumption}}`
at the start of a paragraph where it matters. The UI turns both into small badges.

## Mistakes and real cases
The learner must be able to answer a person on site who says "you are wrong". Every `commonMistakes` entry therefore has
a note in `mistakes.json`:
- `who`: 1–3 roles from `src/education/roles.ts` that typically make it. A role is a habit of the trade, not an accusation.
- `says`: the argument the learner will hear, as a phrase. It is invented and the UI says so.
- `why`, `right`: the answer in plain words. `check`: what to look at, measure or ask for on site.
- `unless`: when the other person may be right. Write it whenever more than one answer is valid.
- `example`: optional, invented, with numbers that add up. Never write it as if it had happened.
- `referenceIds`: only sources of this stage whose `supports` covers the statement. No source is better than a decorative one.

Changed the text of a mistake in `substages.ts`? Change `mistake` in the note too and reread the note. A test compares them.

Real cases are in `src/education/cases.json`, their sources in `src/education/references/cases.json`. Add one only after
opening the source. `steps` lists the `stage/substage` places where it is shown; `limits` says what the case does not
prove. An event abroad is an illustration, not a Cypriot rule.

## Tight budget
`src/catalog/tools/budget.ts` says for every tool who has it, how to manage without it, what goes wrong and where to stop.
`moments` puts one sentence into a step that lists the tool. A shortcut that endangers people or the structure gets the
verdict `never` and no workaround. A fact from an opened source is wrapped in `from(...)`; a plain string is shown as
general practice. `mistakes` repeats the text of `commonMistakes`: a test compares them.

## Views
`at` chooses the state of the house (`'empty-plot'`, `'complete'` or `{ operation }` = right after that operation).
Then narrow the picture: `layers`, `ghost`, `highlight`, `section`, `camera`, `overlays`, `params`. Every substage must
look different and show what its text says. Ids of elements and positions: `docs/house-spec.md`. For theoretical stages
build schemes with overlays next to or on the house; do not reuse the same scene with another title.

`camera` object: Babylon ArcRotate angles in radians. Target in model coordinates; alpha -PI/2 looks from the south
(-z) to the north, 0 looks from the east; beta 0 = from above, PI/2 = horizontal; radius in metres (house ~22, detail 3–8).

A sample that stands for a real thing (another wall type, a cut node) gets a `part` in its overlay item: name, purpose and
material. Then a click opens its card, as with the house. Leave `part` out for arrows, zones and marks.

Need a new permanent thing in the house (not a teaching mark)? It belongs to `src/construction` with an operation and
takeoff lines, not to an overlay.

## Tasks
Use the six existing types before inventing a new one. A good task makes the learner decide something a homeowner really
decides or checks. `compute` in a parameter task must be a real formula with the inputs visible; the start position must
not be solved; `limits` says what the demonstration ignores.

## Money
Costs come from the takeoff of the elements of the stage. `economics` only explains the drivers and alternatives.

## Checks
```bash
STAGE=17-foundation npx vitest run tests/integration/stages.test.ts
STAGE=17-foundation npx vitest run tests/integration/bank.test.ts
npm run typecheck && npm run lint && npm run docs:progress
```
Then open `/#/learn/<stage-id>` and walk through every substage, task and quiz question in a browser.

Then the independent fact check and review: mandatory for every change, see "Fact check and review" in `AGENTS.md`.
After it, merge and update localhost yourself: "Merge and update localhost" in the same file.

## Status
`draft` structure only · `basic` complete lesson, simplified · `detailed` deep lesson, calculations and several tasks ·
`reviewed` checked by a named reviewer, scope recorded in `progress.reviews`. AI review is recorded as such and is not a
professional engineering review.
