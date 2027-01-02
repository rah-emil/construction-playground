# Module contracts and ownership

Types live in `src/domain/*`. They are the only shared language between modules. `src/construction/operations.ts`
is the construction timeline and `src/catalog/ids.ts` the list of catalogue ids.

## Coordinates and units
Metres, degrees, kg, EUR. x = east, y = up, z = north, left-handed (identical to Babylon: no conversion).
Origin = south-west outer corner of the concrete frame; y = 0 = TOP of the structural ground slab.
Finished floor about +0.15; ground about -0.30. Plot 30 x 30 m: x -7.5..22.5, z -11..19.
House frame 15.0 (x) x 9.6 (z) m by default. South = -z = terrace side. Openings and pipes are given in this system.

## Public API of each module (import only from these entry files)
```ts
// src/construction/index.ts — pure functions, no Vue, no Babylon
export const DEFAULT_PARAMS: HouseParams
export const PARAM_LIMITS: Record<'length'|'width'|'storeyHeight'|'windowScale'|'wallInsulationThickness'|'roofInsulationThickness'|'tileSize'|'orientation'|'pvPanels', { min: number; max: number; step: number; label: string; unit: string }>
export const LEVELS: { ground: number; slabTop: 0; finishedFloor: number; sill: number; lintel: number; ... }
export function generateBuilding(params: HouseParams, env: ResolvedEnvironment): BuildingModel   // deterministic, validates and clamps params
export type TimelinePoint = { operation: OperationId } | 'empty-plot' | 'complete'
export function elementsAt(model: BuildingModel, at: TimelinePoint): BuildingElement[]           // addedBy <= at < removedBy
export function elementsOfStage(model, stageId): BuildingElement[]
export type EstimateScope = { type: 'house' } | { type: 'stage'; stageId } | { type: 'operation'; operationId } | { type: 'element'; elementId }
export function buildEstimate(model: BuildingModel, scope: EstimateScope): Estimate              // reads src/catalog
export function estimateToCsv(e: Estimate): string;  export function estimateToJson(e: Estimate, meta: object): string
export function thermalResistance(layers: { thickness: number; conductivity: number }[]): number // m2K/W; plus uValue(...)
export const LAYERS: { id: LayerId; label: string; color: string }[]
export function validateModel(model): { id: string; severity: 'error'|'warning'; message: string }[]

// src/environment/index.ts — pure
export const CLIMATES, SOILS, SCENARIOS, RULES, DEFAULT_ENVIRONMENT: EnvironmentState, SITE_PARAMETERS (labels, limits)
export function resolveEnvironment(state: EnvironmentState): ResolvedEnvironment
export function evaluateRules(env: ResolvedEnvironment): EnvironmentRule[]
export function diffEnvironments(a: EnvironmentState, b: EnvironmentState): { changed: { parameter: EnvironmentParameter; label: string; from: string; to: string }[]; rules: EnvironmentRule[]; cleared: EnvironmentRule[] }
export function adjustmentsFor(env: ResolvedEnvironment): EnvironmentAdjustments
// also: AdjustableEnvironmentState (climateOverrides), CLIMATE_PARAMETERS, RULE_REFERENCES, climateParameterOrigin,
// ADJUSTMENT_LIMITS, highestGroundwater, heightDifference — see docs/environment-model.md

// src/catalog/index.ts — data
export const MATERIALS: Material[]; getMaterial(id): Material | undefined; MATERIAL_CATEGORIES (labels)
export const TOOLS, WORKS, EQUIPMENT, PRODUCTS, SUPPLIERS, PRICES + getTool/getWork/getEquipment/getPrice(itemId): PriceOffer | undefined
export const TOOL_BUDGET: Record<ToolId, ToolBudget>; budgetMoments('stage/substage')  // managing without a tool

// src/education/index.ts
export const STAGES: StageManifest[] (sorted by order); BLOCKS: { id, title }[]
export function loadStage(id: StageId): Promise<LoadedStage>
export function loadPartQuestions(block: BlockId): Promise<PartQuestion[]> // all banks of a part, lazy
export const ROLES: Record<RoleId, string> // who usually makes a mistake; LoadedStage carries `mistakes` and `cases`
export const EXPERIMENTS: Experiment[]; GLOSSARY: GlossaryTerm[]; REFERENCES: Map<string, Reference>

// src/engine/index.ts — the only place that imports Babylon
export class HouseScene {
  static create(canvas: HTMLCanvasElement, labelRoot: HTMLElement): Promise<HouseScene>
  setContent(content: SceneContent, options?: { animate?: boolean }): void  // diff by element id + content; animate new/removed parts
  setCamera(preset: StageView['camera'], options?: { animate?: boolean }): void
  setDisplay(options: Partial<DisplayOptions>): void
  setMode(mode: 'orbit' | 'walk' | 'measure'): void
  onSelect(cb: (elementId: string | null) => void): () => void
  select(elementId: string | null): void
  onMeasure(cb: (m: { from: Vec3; to: Vec3; distance: number } | null) => void): () => void
  faceSection(options?: { animate?: boolean }): void // looks at the open side of the current section
  setLabelObstacles(rects: { x: number; y: number; width: number; height: number }[]): void // CSS px in the canvas; labels keep clear of toolbars
  onCamera(cb: (pose: { target: Vec3; alpha: number; beta: number; radius: number }) => void): () => void // not fired by setCamera(pose, { animate: false })
  getStats(): { meshes: number; materials: number; geometries: number; textures: number; fps: number }
  screenshot(): Promise<string>;  resize(): void;  dispose(): void
}
interface SceneContent { elements: BuildingElement[]; overlays: Overlay[]; looks: (materialId?: string, kind?: ElementKind) => MaterialLook }
interface DisplayOptions {
  hiddenLayers: LayerId[]; ghostLayers: LayerId[]; highlight: string[]
  section: { axis: 'x'|'y'|'z'; position: number } | null
  explode: number; grid: boolean; labels: boolean; dimensions: boolean; opacity: number; xray: boolean
  sun: { azimuth: number; altitude: number } | null
}
```

## Reading rules
- Elements with `addedBy: 'site.clear'` exist before the first operation (soil, vegetation): `elementsAt(model, 'empty-plot')`.
- `StabilityDemo` loads lazily: `const Demo = await loadStabilityDemo()`, then `Demo.create(canvas)`.
- Call `setDisplay` before `setCamera`: the iso view turns towards an open section.
- `sun.azimuth` is clockwise from north; the caller applies `params.orientation`. `select(id)` does not fire `onSelect`;
  a repeated click on the selected element does.
- `CalculationTask.answer().tolerance` is absolute, in the unit of the answer.
- `ParameterTask.compute` with `toParams` receives the context of the rebuilt house. The feedback must name a control that
  can still help: never advise past the end of a slider. `hint` of a control explains its limit or usual values.
- `StageView.overlays` omitted = no overlays.
- `OverlayItem.part` = the geometry of this item can be selected; `onSelect` and `select` use the id `overlay/item`. The card
  shows `part`, the estimate never sees it. Items without `part` (arrows, zones, labels) never stop a click. The measuring
  tool and the walk ignore all overlays.
- `OverlayItem.onTop: true` = its geometry and arrow ignore the section plane and are drawn over solids (a zone or a curve
  on a cut face, a layer in the ground). Without it the plane cuts the geometry and solids hide it; an arrow then shines
  through faintly. Such an item is visible from every side, so use it only in views with a fixed purpose.

## Saved state: part tests
`sections.learning.tests: Record<BlockId, TestRecord>` (`src/services/partTestRecord.ts`) was added without raising
`SCHEMA_VERSION` (still 2), on purpose:
- It is a new optional field; no old data changes its meaning, so there is nothing to migrate. Missing = no tests yet.
- An older app treats a newer version as unreadable: it would set the whole progress aside and start empty. With the same
  version it reads everything it knows and only drops `tests`.
- A tab of the current app that is open at that moment puts `tests` back (`mergeLearning`: a missing field is not a
  deletion). If only the older app is running, the test results are lost, the progress of the lessons is not.
- For the same reason «Сбросить всё» in a tab with an older app does not clear the tests while a tab with the current
  app is open: reset there.

Raise the version when existing fields change their shape or meaning.

## Ownership while agents work in parallel
One directory, one writer. Need a change in a shared contract (`src/domain`, `operations.ts`, `ids.ts`, `package.json`, configs)?
Do not edit it: put the request in your final report, or message the lead if blocked.
