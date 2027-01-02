import type { ClaimKind, LocalizedName, Reference } from './common'
import type { BuildingModel, ElementKind, HouseParams, LayerId } from './building'
import type { EnvironmentState, ResolvedEnvironment } from './environment'
import type { Primitive, Vec3 } from './geometry'
import type { MaterialLook } from './catalog'
import type { OperationId } from '@/construction/operations'

/** "NN-slug", equal to the directory name in src/education/stages. */
export type StageId = `${number}-${string}`
export type BlockId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L'
export type StageStatus = 'draft' | 'basic' | 'detailed' | 'reviewed'

/** manifest.json: small, loaded at start for all stages. */
export interface StageManifest {
  id: StageId
  order: number
  block: BlockId
  title: string
  titleEn: string
  summary: string
  goal: string
  outcomes: string[]
  prerequisites: string[]
  /** Place in the real construction process, Russian. */
  placeInProcess: string
  /** Stages that should be understood first (educational graph, must be acyclic). */
  dependsOn: StageId[]
  /** Numbers of the 107 topics of the programme covered here (0..106). */
  topics: number[]
  durationMin: number
  status: StageStatus
  progress: {
    done: string[]
    simplifications: string[]
    needsResearch: string[]
    next: string[]
    /** What was really checked and by whom. Empty = nothing. */
    reviews: { date: string; by: string; scope: string }[]
  }
}

// ---------------------------------------------------------------- scene

export type CameraPreset = 'iso' | 'top' | 'front' | 'side' | 'free'

/** What the 3D scene shows for a step. The house itself comes from the building model. */
export interface StageView {
  /** State of the house: before anything, right after an operation, or finished. */
  at: { operation: OperationId } | 'empty-plot' | 'complete'
  /** Visible layers. Omit = all layers. */
  layers?: LayerId[]
  /** Layers drawn semi-transparent. */
  ghost?: LayerId[]
  /** Ids (or id prefixes ending with *) to highlight. */
  highlight?: string[]
  camera?: CameraPreset | { target: Vec3; alpha: number; beta: number; radius: number }
  /** Everything on the positive side of the plane is cut away. */
  section?: { axis: 'x' | 'y' | 'z'; position: number }
  /** Ids of overlays from the stage's scene.ts. */
  overlays?: string[]
  /** Exploded view factor 0..1. */
  explode?: number
  /** Temporary parameters for this step only, e.g. another foundation type. */
  params?: Partial<HouseParams>
  /** Main dimensions of the house. */
  dimensions?: boolean
}

/** Card of a demonstration body that is not part of the house: what a click on it tells. It never enters the estimate. */
export interface DemoPart {
  name: LocalizedName
  /** What it does here, Russian. */
  description: string
  /** What it is made of: an id in the materials catalogue, or plain Russian words when the catalogue has no such thing. */
  material: { id: string } | { text: string }
  facts?: Record<string, string>
  /** Copy of a real part of the house, which the estimate counts where it is built. Without it the card says "only a sample". */
  copyOfHouse?: boolean
}

/** Extra teaching graphics of a stage: arrows, zones, labels, schemes. Not part of the house or the estimate. */
export interface OverlayItem {
  id: string
  label?: string
  /** Where the label is attached; default = centre of the geometry. */
  labelAt?: Vec3
  /** The label stands at `labelAt` and its line ends here, on the part it names. Default: the line ends at `labelAt`. */
  pointTo?: Vec3
  description?: string
  geometry?: Primitive[]
  look?: MaterialLook
  /** Makes the geometry selectable, as "overlay/item". Without it a click goes through to what stands behind. */
  part?: DemoPart
  /**
   * Geometry and arrow ignore the section plane and are drawn over solids: zones and curves on a cut face, layers
   * inside the ground. Items with `onTop` still hide each other by depth. Default false.
   */
  onTop?: boolean
  /** Arrow with a head; `flow: true` animates it along its direction (water, heat, load, air). */
  arrow?: { from: Vec3; to: Vec3; flow?: boolean; width?: number }
  /** Dimension line; text defaults to the length. */
  dimension?: { from: Vec3; to: Vec3; text?: string }
}

export interface Overlay {
  id: string
  title: string
  items: OverlayItem[]
}

export interface SceneContext {
  model: BuildingModel
  environment: ResolvedEnvironment
}

/** scene.ts: overlays may depend on the current house and environment. */
export type StageOverlays = (context: SceneContext) => Overlay[]

// ---------------------------------------------------------------- substages

export interface Substage {
  id: string
  title: string
  purpose: string
  inputs: string[]
  /** Material ids. */
  materials: string[]
  /** Tool ids. */
  tools: string[]
  /** Equipment ids or plain Russian names. */
  equipment: string[]
  people: string[]
  /** What changes in the scene, Russian. */
  visualChange: string
  doneWhen: string[]
  commonMistakes: { mistake: string; consequence: string }[]
  /**
   * Work of this very step: gives it a cost and new elements. Left out when the step only explains or checks.
   * `view.at` says nothing about that: it is just the moment the scene shows.
   */
  operations?: OperationId[]
  view: StageView
}

// ---------------------------------------------------------------- interactive tasks

interface TaskBase {
  id: string
  title: string
  intro: string
  /** Limits of the demonstration. */
  limits?: string
}

/** Pick a decision, see the result in the scene, read why. */
export interface ChoiceTask extends TaskBase {
  type: 'choice'
  options: {
    id: string
    label: string
    verdict: 'good' | 'acceptable' | 'bad'
    explanation: string
    view?: StageView
  }[]
}

/** Put steps into the right order. `items` are given in the correct order, the UI shuffles them. */
export interface OrderTask extends TaskBase {
  type: 'order'
  items: { id: string; label: string; why: string }[]
}

/** Put items into buckets. */
export interface SortTask extends TaskBase {
  type: 'sort'
  buckets: { id: string; label: string }[]
  items: { id: string; label: string; bucketId: string; why: string }[]
}

/** Click the right element in the 3D scene. */
export interface FindTask extends TaskBase {
  type: 'find'
  view: StageView
  targets: {
    prompt: string
    match: { kind?: ElementKind; layer?: LayerId; idPrefix?: string }
    explanation: string
  }[]
}

/** Move sliders, watch numbers (and optionally the house) change, reach a goal. */
export interface ParameterTask extends TaskBase {
  type: 'parameter'
  controls: {
    id: string
    label: string
    unit: string
    min: number
    max: number
    step: number
    initial: number
    /** Short line under the slider: why it ends there, or what values are usual. */
    hint?: string
  }[]
  compute: (values: Record<string, number>, context: SceneContext) => ParameterResult
  /** Optional link to the real model: the scene is rebuilt with these. */
  toParams?: (values: Record<string, number>) => Partial<HouseParams>
  view?: StageView
}

export interface ParameterResult {
  outputs: { label: string; value: number; unit: string; digits?: number; formula: string }[]
  solved: boolean
  feedback: string
}

/** Type a number; the right answer is calculated from the current model. */
export interface CalculationTask extends TaskBase {
  type: 'calculation'
  givens: (context: SceneContext) => { label: string; value: number; unit: string }[]
  answer: (context: SceneContext) => {
    value: number
    unit: string
    /** Absolute, in `unit`. */ tolerance: number
    solution: string
  }
}

export type StageTask = ChoiceTask | OrderTask | SortTask | FindTask | ParameterTask | CalculationTask

// ---------------------------------------------------------------- quiz, quality, economics

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  /** Index in `options`. */
  correct: number
  /** One explanation per option, same order. */
  explanations: string[]
}

/** bank.json: a question for the test at the end of a part. See docs/part-tests.md. */
export interface BankQuestion extends QuizQuestion {
  /** Page of the lesson that answers it: a substage id, OVERVIEW or SUMMARY. */
  step: string
  /** The exact words of that page the right answer rests on. A test checks that the lesson still says so. */
  basis: string
}

/** A question together with the stage it comes from. */
export interface PartQuestion extends BankQuestion {
  /** "stage-id/question-id": unique in the whole programme, kept in the saved progress. */
  key: string
  stageId: StageId
}

export interface QualityCheck {
  what: string
  why: string
  defects: string[]
  consequences: string
  professional: string
}

export interface EconomicsNotes {
  /** What drives the cost of the stage. */
  drivers: string[]
  alternatives: string[]
  extraCosts: string[]
}

/** Short fact with the kind of claim and its sources. */
export interface KeyClaim {
  text: string
  kind: ClaimKind
  referenceIds: string[]
}

/** index.ts default export (loaded lazily). */
export interface StageModule {
  id: StageId
  /** View used before the first substage is chosen. */
  view: StageView
  substages: Substage[]
  overlays: StageOverlays
  tasks: StageTask[]
  quality: QualityCheck[]
  economics: EconomicsNotes
  keyClaims: KeyClaim[]
}

/** Everything of one stage, assembled by the loader. */
/** Who typically makes a mistake. Labels: `ROLES` in src/education/roles.ts. */
export type RoleId =
  | 'owner'
  | 'seller'
  | 'architect'
  | 'structural'
  | 'geotechnical'
  | 'surveyor'
  | 'foreman'
  | 'supervisor'
  | 'earthworks'
  | 'concrete'
  | 'rebar'
  | 'mason'
  | 'roofer'
  | 'windows'
  | 'plumber'
  | 'electrician'
  | 'hvac'
  | 'finisher'
  | 'facade'
  | 'landscaper'

/** Analysis of one `commonMistakes` entry of a substage: how to answer a person who defends it. */
export interface MistakeNote {
  /** Exact text of `commonMistakes[].mistake`; a test keeps the two in step. */
  mistake: string
  who: RoleId[]
  /** A typical argument in favour of the mistake. Written for teaching, not a quotation. */
  says: string
  /** The mechanism: why the argument is wrong. */
  why: string
  right: string
  /** When the other person may be right. Present = the answer depends on the conditions. */
  unless?: string
  /** What to ask, look at or measure on site to settle the argument. */
  check: string
  /** An invented situation with numbers. Always shown as such; real ones are `RealCase`. */
  example?: string
  /** Ids of references of the stage. */
  referenceIds?: string[]
}

/** Something that really happened, with a source that was opened. Never invent one. */
export interface RealCase {
  id: string
  title: string
  place: string
  year: string
  who: RoleId[]
  happened: string
  cause: string
  lesson: string
  /** What is disputed, unknown or different from a private house in Cyprus. */
  limits: string
  referenceIds: string[]
  /** Substages where it is shown: "stage-id/substage-id". */
  steps: string[]
}

export interface LoadedStage {
  manifest: StageManifest
  module: StageModule
  theory: string // markdown
  quiz: QuizQuestion[]
  references: Reference[]
  /** Analyses of the common mistakes by substage id, in the order of `commonMistakes`. */
  mistakes: Record<string, MistakeNote[]>
  cases: LoadedCase[]
}

export interface LoadedCase extends RealCase {
  references: Reference[]
}

// ---------------------------------------------------------------- experiments, glossary

export interface ExperimentState {
  params: HouseParams
  environment: EnvironmentState
}

export interface ExperimentMetric {
  label: string
  unit: string
  digits: number
  formula: string
  value: (context: SceneContext) => number
}

/** One changed parameter, before/after, calculated by the same model as everything else. */
export interface Experiment {
  id: string
  title: string
  question: string
  stageIds: StageId[]
  baseline: string
  parameterLabel: string
  control:
    | { type: 'range'; min: number; max: number; step: number; unit: string; initial: number }
    | { type: 'options'; options: { value: string; label: string }[]; initial: string }
  apply: (state: ExperimentState, value: number | string) => ExperimentState
  view: StageView
  overlays?: StageOverlays
  metrics: ExperimentMetric[]
  explain: (before: SceneContext, after: SceneContext) => string
  limits: string
}

export interface GlossaryTerm {
  id: string
  ru: string
  en: string
  definition: string
  related: string[]
  stageIds: StageId[]
}
