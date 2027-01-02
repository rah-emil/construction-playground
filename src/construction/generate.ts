import { getMaterial } from '@/catalog'
import { adjustmentsFor } from '@/environment'
import type { BuildingElement, BuildingMetrics, BuildingModel, HouseParams, LayerId } from '@/domain/building'
import type { ResolvedEnvironment } from '@/domain/environment'
import { createAdder, facadeBuild, type BuildContext } from './context'
import { foundationLayout } from './elements/foundation-layout'
import { rect, rectArea } from './elements/rects'
import { createTerrain, earthVolumes, stripDepth } from './elements/terrain'
import { levelsFor, normalizeParams, SIZE } from './params'
import { createPlan, externalOpenings } from './plan'
import { buildEarthworks } from './systems/earthworks'
import { buildElectrical } from './systems/electrical'
import { buildFacade } from './systems/facade'
import { buildFinishes } from './systems/finishes'
import { buildFitout, buildHandover } from './systems/fitout'
import { buildFoundation } from './systems/foundation'
import { buildFrame } from './systems/frame'
import { buildHvac } from './systems/hvac'
import { buildLandscape } from './systems/landscape'
import { houseLayout } from './systems/layout'
import { buildOpenings } from './systems/openings'
import { buildConnections, buildPlumbing, buildUnderSlabPipes } from './systems/plumbing'
import { buildRoof, roofSurfaces } from './systems/roof'
import { buildSite } from './systems/site'
import { buildSolar } from './systems/solar'
import { buildWalls, WALL_BLOCK } from './systems/walls'

/** The whole house, plot and garden. Pure and deterministic: equal input gives an equal model. */
export function generateBuilding(input: HouseParams, env: ResolvedEnvironment): BuildingModel {
  const params = normalizeParams(input)
  const levels = levelsFor(params)
  const plan = createPlan(params, levels)
  const adjustments = adjustmentsFor(env)
  const elements: BuildingElement[] = []
  const ctx: BuildContext = {
    params,
    env,
    adjustments,
    levels,
    plan,
    facade: facadeBuild(params),
    elements,
    add: createAdder(elements),
  }
  const foundation = foundationLayout(params.foundation, plan, adjustments)
  const terrain = createTerrain(
    env.site.slope,
    stripDepth(env.soil.layers),
    plan,
    levels.platform,
    params.pool,
  )
  const earth = earthVolumes(terrain, foundation)
  const layout = houseLayout(ctx)
  const roof = roofSurfaces(ctx)

  buildSite(ctx, terrain, foundation)
  buildEarthworks(ctx, terrain, foundation, earth)
  buildUnderSlabPipes(ctx, layout)
  buildFoundation(ctx, foundation)
  buildFrame(ctx)
  buildWalls(ctx)
  buildRoof(ctx, roof)
  buildOpenings(ctx)
  buildPlumbing(ctx, layout, roof, terrain)
  buildConnections(ctx, layout, terrain)
  buildElectrical(ctx, layout, terrain)
  buildHvac(ctx, layout, roof)
  buildFinishes(ctx, layout)
  buildFacade(ctx)
  buildSolar(ctx, layout, roof)
  buildFitout(ctx, layout)
  buildLandscape(ctx, terrain)
  buildHandover(ctx, layout)

  const metrics = measure(ctx, earth.pit + earth.cut)
  return { params, elements, rooms: plan.rooms, metrics }
}

/** Net take-off of an item, optionally only from some layers or elements. */
function net(
  elements: BuildingElement[],
  itemId: string,
  filter: (e: BuildingElement) => boolean = () => true,
): number {
  let sum = 0
  for (const e of elements)
    if (filter(e)) for (const line of e.takeoff) if (line.itemId === itemId) sum += line.quantity
  return sum
}

function measure(ctx: BuildContext, excavationVolume: number): BuildingMetrics {
  const { plan, levels, params, elements } = ctx
  const { length: L, width: W } = plan
  const openings = externalOpenings(plan).map(({ opening }) => opening)
  const area = (door: boolean) =>
    openings
      .filter((o) => (o.kind === 'external-door') === door)
      .reduce((s, o) => s + rectArea(rect(o.u0, o.y0, o.u1, o.y1)), 0)
  const windowArea = area(false)
  const doorArea = area(true)
  const layerIs =
    (...ids: LayerId[]) =>
    (e: BuildingElement) =>
      ids.includes(e.layer)
  const masonryArea = net(elements, 'work-masonry', layerIs('walls'))
  const density = getMaterial(WALL_BLOCK[params.wallBlock].id)?.density?.numeric ?? 0
  return {
    grossArea: L * W,
    netFloorArea: plan.rooms.reduce((s, r) => s + r.area, 0),
    volume: L * W * levels.roofSlabTop,
    perimeter: 2 * (L + W),
    externalWallArea: 2 * (L + W) * levels.roofSlabTop - windowArea - doorArea,
    windowArea,
    doorArea,
    roofArea: (L - 2 * SIZE.parapet) * (W - 2 * SIZE.parapet),
    foundationConcrete: net(elements, 'ready-mix-concrete', layerIs('foundation')),
    frameConcrete: net(elements, 'ready-mix-concrete', layerIs('frame', 'slab')),
    concreteTotal: net(elements, 'ready-mix-concrete'),
    rebarMass: net(elements, 'rebar-b500'),
    excavationVolume,
    wallMass: masonryArea * SIZE.wall * density,
    tileArea: net(elements, 'porcelain-tile') + net(elements, 'ceramic-wall-tile'),
  }
}
