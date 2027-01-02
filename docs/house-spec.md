# Reference house: geometry, ids, take-off

Source of truth: `src/construction` (`generateBuilding`). Numbers below are for `DEFAULT_PARAMS`; everything moves with the
parameters, so scenes and tasks should read `model.rooms`, `model.metrics` and elements instead of copying numbers.
**All structural sizes, bar diameters and spacings are teaching assumptions, not a design.**

Status: matches the code. Checked with `validateModel` for all foundations, extreme sizes and slopes up to 35°.

## Coordinates and levels (m)
x = east, y = up, z = north, y = 0 = top of the ground slab. Frame 15.0 x 9.6. Plot x -7.5..22.5, z -11..19.

| Level | y |
|---|---|
| finished ground / bare platform | -0.30 / -0.50 |
| raft underside / rib underside | -0.25 / -0.60 |
| screed top / finished floor | 0.135 / 0.15 |
| window sill / high sill (wet rooms, technical) | 1.05 / 1.65 |
| internal door head / external lintel underside / lintel top | 2.25 / 2.40 / 2.60 |
| ceiling / beam underside | 2.75 / 2.80 |
| roof slab | 3.10..3.30 |
| parapet top | 3.82 |

`levelsFor(params)` gives them for any house; `LEVELS` is the default house.

## Plan
Columns 0.30 x 0.30. Axes x: A 0.15, B 5.05, C 9.95, D 14.85. Axes z: 1 = 0.15, 2 = 4.80, 3 = 9.45. Ids `A1`..`D3`.
Walls 0.25 thick, flush with the outer face of the frame. Partitions 0.10.

| Room id | Name | x0..x1 | z0..z1 | m2 |
|---|---|---|---|---|
| living | Кухня-гостиная | 0.25..9.90 | 0.25..4.85 | 44.4 |
| bedroom-1 | Главная спальня | 10.00..14.75 | 0.25..4.85 | 21.9 |
| corridor | Коридор | 0.25..11.40 | 4.95..6.15 | 13.4 |
| technical | Техническое помещение | 0.25..2.30 | 6.25..9.35 | 6.4 |
| hall | Прихожая | 2.40..4.40 | 6.25..9.35 | 6.2 |
| bathroom-2 | Гостевой санузел | 4.50..6.00 | 6.25..9.35 | 4.7 |
| bathroom-1 | Главный санузел | 6.10..8.00 | 6.25..9.35 | 5.9 |
| bedroom-3 | Спальня 3 | 8.10..11.40 | 6.25..9.35 | 10.2 |
| bedroom-2 | Спальня 2 | 11.50..14.75 | 4.95..9.35 | 14.3 |

The hall is open to the corridor; a 1.6 m passage at x 3.4 leads from the corridor to the living room.
Kitchen: north wall of the living room, x 5.25..9.25. Sewer trunk and shaft: x = 6.05.

### External openings (id = `window.<id>` or `door.entrance`)
| Id | Wall | Centre | Width | y |
|---|---|---|---|---|
| living-terrace | south | x 2.60 | 3.20 | 0..2.40 |
| dining-terrace | south | x 7.50 | 2.40 | 0..2.40 |
| bedroom-1-terrace | south | x 12.40 | 2.20 | 0..2.40 |
| living-west | west | z 2.48 | 1.60 | 1.05..2.40 |
| technical | west | z 7.78 | 0.60 | 1.65..2.40 |
| entrance (door) | north | x 3.40 | 1.10 | 0..2.40 |
| bathroom-2 | north | x 5.60 | 0.50 | 1.65..2.40 |
| bathroom-1 | north | x 7.05 | 0.80 | 1.65..2.40 |
| bedroom-3 | north | x 8.95 | 1.20 | 1.05..2.40 |
| bedroom-2 | north | x 13.10 | 1.60 | 1.05..2.40 |
| bedroom-1-east | east | z 2.48 | 1.40 | 1.05..2.40 |
| bedroom-2-east | east | z 7.13 | 1.40 | 1.05..2.40 |

`windowScale` changes widths; a window never comes closer than about 0.2 m to a column or partition.

## Element ids by operation
`<room>`, `<side>` = south, north, west, east; `<col>` = A1..D3. Wildcards such as `wall.south.*` work in `highlight`.

| Operation | Adds | Removes |
|---|---|---|
| (empty plot) | nature.vegetation, terrain.topsoil, nature.soil.N, nature.groundwater | |
| site.fence | site.fence, site.gate | |
| site.clear | power.pole, power.street-line | nature.vegetation |
| site.facilities | site.cabin, .store, .toilet, .power-water, .pallets | |
| earth.topsoil | terrain.topsoil-rest, earth.topsoil-heap | terrain.topsoil |
| earth.setout | setout.boards, setout.axes | |
| earth.excavate | earth.pit, earth.soil.N, earth.platform-fill, earth.groundwater, earth.spoil-heap | nature.soil.N, nature.groundwater |
| earth.drainage | earth.sump; earth.drain-pipe when the environment asks for drainage | |
| fnd.gravel | foundation.gravel; pile: foundation.piles, rebar.piles | |
| earth.ring-electrode | earthing.ring | |
| ug.sleeves | sewer.under-slab, sewer.sleeves, water.sleeve | |
| fnd.blinding / fnd.membrane | foundation.blinding / foundation.membrane | |
| fnd.formwork | formwork.foundation; pad: formwork.pedestals | |
| fnd.rebar | rebar.foundation-slab, rebar.foundation-beams, rebar.starters; pad: rebar.pads | |
| fnd.earthing | earthing.bonding | |
| fnd.pour | foundation.slab, foundation.beams; pad: foundation.pads, foundation.pad-fill | setout.*, formwork.pedestals |
| fnd.cure / fnd.strip | foundation.curing / – | – / formwork.foundation, foundation.curing |
| ug.waterproof / ug.insulate | plinth.waterproofing / plinth.insulation | |
| ug.backfill | earth.backfill | earth.sump, earth.spoil-heap |
| frame.column-rebar | rebar.column.`<col>` | hoops: 75 mm at the lap, 200 mm in the middle, 100 mm at the top and in the joint; hooks 135° |
| frame.column-formwork / -strip | formwork.columns / – | – / formwork.columns |
| frame.column-pour | column.`<col>` | |
| frame.beam-formwork / -rebar | formwork.beams, props.beams / rebar.beam.1..3, rebar.beam.A..D | |
| slab.formwork / .rebar | formwork.roof-slab, props.roof-slab, slab.edge-guard (layer `formwork`) / rebar.roof-slab | |
| slab.pour | roof-slab, beam.1..3, beam.A..D | |
| slab.cure / slab.strip | roof-slab.curing / – | – / curing, formwork.beams, formwork.roof-slab, props.* |
| walls.dpc | walls.dpc | |
| walls.first-course, .to-sill, .to-lintel, .to-beam | wall.`<side>`.first, .sill, .lintel, .beam | |
| walls.scaffold | scaffold.frame, scaffold.guard-rail | slab.edge-guard |
| walls.lintels | lintel.`<opening>` | |
| walls.partitions | partition.`<name>`, lintel.partition.`<name>`; names: corridor-south, corridor-north, living-bedroom, technical-hall, hall-bathroom, bathrooms, bathroom-bedroom, bedroom-2 | |
| walls.junctions | joint.top, joint.ties | |
| roof.parapet, .falls, .vapour, .insulation, .membrane | parapet, roof.falls, roof.drains, roof.vapour, roof.insulation, roof.membrane | |
| solar.supports | solar.supports | |
| roof.protection | roof.gravel, roof.coping | |
| windows.* | window.`<opening>`; door.entrance; window.sealing, window.thresholds | |
| mep.ventilation | duct.`<room>` (bathroom-1, bathroom-2, kitchen), fan.`<room>` | |
| mep.sewer / .water / .rain | sewer.branches, sewer.vent / water.meter, water.manifold, water.cold, water.hot, water.insulation / rain.downpipes, rain.soakaways | |
| mep.pressure-test | test.gauges | (removed by fin.plaster) |
| mep.cooling | ac.indoor.`<room>`, ac.outdoor, ac.lines | |
| mep.cables / .low-current | electrical.panel, panel.main / .busbar / .rcd / .breakers / .water / .earth, cable.water-heater, cable.water-pump, cable.supply, cable.trunk, cable.`<room>` / data.router, data.cables | |
| fin.plaster | plaster.`<room>`, plaster.reveals | site.pallets, test.gauges |
| fin.heating / .screed / .wet-waterproof | heating.insulation, heating.`<room>`, heating.manifold / screed.`<room>` / wet-seal.`<room>` | |
| fac.insulation / .basecoat / .finish | facade.insulation (facade.levelling without insulation) / facade.basecoat / facade.finish, facade.plinth | |
| solar.thermal / solar.pv | solar.collector, solar.tank, solar.pipes, solar.heater, water.cold-tank, water.pump, water.pump-cover, water.roof-pipes, water.bypass, water.tank-valve, cable.water-roof / solar.pv, solar.inverter, solar.inverter-light, solar.isolators, solar.pv-cable, solar.ac-cable | |
| fac.scaffold-down | | scaffold.* |
| fin.wall-tiles / .ceilings / .paint / .floors | wall-tiles.`<room>` / ceiling.`<room>` / paint.`<room>` / floor.`<room>`, floor.grout | |
| fit.doors / .sanitary | door.`<room>` / sanitary.toilet.`<room>`, .basin.`<room>`, .shower.`<room>` | |
| fit.kitchen / .electrical / .detectors | kitchen.units, kitchen.appliances / device.`<room>`, device.water-heater, device.water-heater-lamp, luminaire.`<room>` / detector.smoke | |
| land.pool | pool.shell, pool.water (pool = true) or landscape.patio (false); earth.soil-pool.N, earth.fill-pool | earth.soil.N, earth.platform-fill with a pool |
| ug.connections | sewer.chamber, sewer.connection, water.connection, power.connection, power.mast, power.meter, power.breaker, solar.breaker, solar.receiver, solar.contactor | |
| land.terrace / .paths | landscape.terrace, landscape.apron, landscape.porch, landscape.pergola / landscape.path, landscape.parking | |
| land.fence / .lighting | landscape.fence, landscape.gate / landscape.lights | site.fence, site.gate |
| land.planting | landscape.lawn, landscape.trees, landscape.shrubs, landscape.irrigation | earth.topsoil-heap |
| handover.cleanup / .tests | furniture.* (sofa, dining, hall, bedroom-1..3), handover.doormat / handover.documents | site.cabin, .store, .toilet, .power-water |

N in `*.soil.N` is the number of the layer in the soil profile. A layer that is stripped completely has no element: with loam
the first one is `nature.soil.2`. `earth.platform-fill` exists only where the stripped ground is below the platform.

"Empty plot" = elements with `addedBy: 'site.clear'`: they exist before the first operation (`isPreExisting`), although `site.clear` itself is the second.

## Take-off rules
- Units come from `src/catalog/units.ts`. Quantities are net; waste and packs are added only in `buildEstimate`, once per scope.
- Concrete: gross geometric volume; steel volume is not subtracted. Slab and the beam part below it are separate elements.
- Rebar: length of every drawn bar x d² x 0.00617. Laps, anchorage and bends beyond the drawing are excluded.
- Masonry, plaster, paint, facade: net area without openings and columns. Reveals are separate elements.
- Soil: volume in place, no bulking factor. Heaps are symbolic.
- Topsoil: platform and banks x stripping depth. The depth is the organic top layer of the active profile (0.15..0.30; loam 0.30),
  0.20 where the profile has none (made ground), at most 0.50 on peat. `SIZE.topsoil` (0.20) is only the layer put back in the garden.
- Platform fill (`earth.platform-fill`): mineral soil between the stripped ground and -0.50, `work-backfill` for all of it. Dug mineral
  soil left after the backfill goes in first, the rest is bought as `crushed-stone`. Soft, organic, made and swelling soil is not reused.
- `work-soil-removal` = excavation - backfill - own soil in the fill, not below 0. `metrics.excavationVolume` = `work-excavation`.
  Default house (loam, 3°): topsoil 141.8 m3, excavation 39.9 m3, removal 0; backfill and fill together 164.7 m3.
- Pipes, ducts, cables: length of the drawn route.
- Room cables run parallel to the walls above the ceiling and drop vertically; sockets and switches keep clear of columns. Default
  house: `copper-cable` 404.1 m, `conduit` 289.7 m, `data-cable` 59.6 m.
- Delivery: 4 % of purchased materials except concretes, whose pack is already "delivered". A teaching rule. Tax: `null`.

## Simplifications
- Peat deeper than 0.50 stays under the platform in the model. A real project replaces it or crosses it with piles.
- Roof edge: `slab.edge-guard` until `walls.scaffold`, then `scaffold.guard-rail` until the last roof work (`solar.pv`). Both are priced
  inside the formwork and the scaffold.
- Soakaways are at least 5 m from the walls, 0.5 m from the plot border. In houses longer than about 16 m the east one moves to the
  south-east, where 5 m still fits. Their pipes fall all the way.
- Strip footings fill the whole trench; pads, their fill and the ground slab are one operation.
- Partitions stop just above the ceiling, under the beams. Services share the space above the ceiling and may touch there.
- Pipes and cables run through walls without drawn holes; soil is not cut around pipes and piles.
- Furniture, appliances, pergola and porch canopy have no catalogue item, so they are not in the estimate; their facts say so.
- With zero roof insulation or zero PV modules the operations `roof.insulation` and `solar.pv` add nothing.
- The corridor has no heating loop: it carries the feeds of all other rooms. The heat pump and condensate drains are not drawn.
- Path and parking lie on the lawn soil; their gravel base is in the take-off but not visible.
- On steep plots banks are squeezed to the plot border; retaining walls are not modelled.
