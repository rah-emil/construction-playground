# Architecture

```mermaid
graph LR
  P[HouseParams + EnvironmentState<br/>Pinia, IndexedDB] --> G[construction<br/>generateBuilding]
  Env[environment<br/>profiles, rules, adjustments] --> G
  G --> M[BuildingModel<br/>elements, rooms, metrics]
  M --> T[elementsAt timeline point]
  T --> E[engine<br/>Babylon scene]
  M --> C[buildEstimate] --> UI[Vue views]
  Cat[catalog] --> C
  Edu[education<br/>stages, experiments] --> UI
  Edu -- StageView, overlays --> E
  E -- element id --> UI
```

## Modules
| Folder | Role | May import |
|---|---|---|
| `src/domain` | Types only: the shared language | – |
| `src/construction` | Parametric house, timeline, take-off, estimate, calculators, validators | domain, catalog, environment |
| `src/environment` | Climates, soils, scenarios, rules, effects on the model | domain |
| `src/catalog` | Materials, tools, works, prices, importer | domain |
| `src/education` | Stages (lazy), experiments, glossary, sources | domain, construction, environment, catalog |
| `src/engine` | The only Babylon code; draws elements and overlays | domain |
| `src/stores`, `services`, `composables`, `components`, `views`, `app` | Vue application | everything above through entry files |

Signatures: `docs/contracts.md`. House geometry and ids: `docs/house-spec.md`.

## Data flow
1. The project store holds `HouseParams` and `EnvironmentState`: plain JSON, the only saved description of the house.
2. `generateBuilding(params, resolvedEnvironment)` is pure and returns all elements of the whole construction, each with
   `addedBy` / `removedBy` operations. Results are memoised in computed values.
3. A screen asks for a moment: `elementsAt(model, point)`. That is why any stage opens directly and going back is free:
   nothing is "played" to reach a state.
4. `HouseScene.setContent` compares ids and content with what is drawn and adds, keeps or disposes meshes.
5. A click returns an element id; the panel reads the element from the model, never from a mesh.
6. `buildEstimate(model, scope)` sums take-off lines. Packs are rounded once per scope, so the sum of stage purchases can
   be slightly higher than the purchase for the whole house; net quantities are always equal.

## Two orders
`OPERATIONS` is the order of work on site. Stage `order` is the order of learning. They differ on purpose: buried pipes
are taught in stage 18 but laid before the slab of stage 17. Stage dependencies form an acyclic graph, checked by tests.

## Lesson pages
A stage is a row of pages (`lesson.steps`): overview, substages, summary. `services/lessonText.ts` splits `theory.md`
between them. `LessonPanel.vue` shows one page as a single text made of `FeedSection` parts and remembers how far every
page was scrolled. Terms, sources and picked elements open over the page and never replace it; links to the catalogue
and the glossary open a new browser tab. Whole-stage material (checks, tasks, quiz, estimate, sources) is on the summary.

## Part tests
Every part ends with a test (`docs/part-tests.md`). `services/partTest.ts` draws and scores an attempt from a seed,
`services/partTestRecord.ts` reads, extends and merges the saved results, `components/part-test/` is the screen. The route
`test` keeps the list of stages and the scene, which shows the finished house, and has no bottom strip.

## State
- `project`: parameters, environment, variants for comparison. `learning`: steps ticked by the learner (opening a
  step never ticks it; progress counts only ticks), task and quiz results, part tests (open attempt, results, seen
  questions), last place.
  `ui` / `scene`: panels, layers, section.
- IndexedDB through `src/services/persistence.ts`: one versioned snapshot, debounced; a chain of migrations upgrades old
  versions; damaged data falls back to defaults. Nothing is written before a load has succeeded: if IndexedDB is
  blocked or slow, the app works in memory, says so, and merges when the database opens.
- Several tabs: every write compares the `revision` in its transaction and merges on a difference (`services/merge.ts`,
  three-way, so resets stay resets); a BroadcastChannel tells the other tabs to reload. Changes made in the last moment
  before closing wait in localStorage for the next start.
- Babylon objects never enter reactive state.

## Life of 3D objects
One `HouseScene` lives as long as the main canvas and is shared by Learn, Explore and Playground. Compare creates a second
one and disposes it on leaving. Per element: one merged mesh; materials and pattern textures are cached per look. Elements that
disappear are disposed at once (or after their closing animation). Frames are drawn on demand. Physics (Havok) is loaded
only when the stability demo is opened, in its own canvas.

## Loading
Manifests, catalogue data and the engine load at start or with the first scene; lesson text, scenes, tasks and quizzes are
separate chunks loaded by `loadStage`, question banks by `loadPartQuestions`. `base: './'` and hash routes
make the build work from any static folder. A screen that cannot be loaded is reported by `router.onError`.

## Extension points
New stage: a folder (guide: `stage-development-guide.md`). New element: a function in `src/construction` plus an
operation. New material: id + card + unit + price. New climate, soil, rule: `src/environment`. Supplier prices:
`importOffers`. New house types (basement, two storeys, timber, pitched roof): a second generator that returns the same
`BuildingModel`. Decisions: `docs/decisions/`.
