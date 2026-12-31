# Construction dependencies

Review of the order in `src/construction/operations.ts` (78 operations) for the reference house: single-storey RC frame,
raft on ground, block infill, flat roof, ETICS. Reviewed 2026-12-31. Source ids refer to `src/education/references/*.json`;
"judgement" means engineering reasoning without a source we opened. This is teaching logic, not a method statement.

## Verdict
The backbone is right: ground → foundation → frame → infill → roof → windows → services → plaster → screed → finishes → landscape.
Four things should be changed, several operations are missing, and some neighbours are only a matter of preference.

### Wrong or misleading: change
| # | Now | Problem | Proposed |
|---|---|---|---|
| 1 | `fnd.membrane` → … → `fnd.earthing` | The electrode sits in concrete that the membrane separates from the soil, so it is not a reliable earth electrode. With a membrane or insulation under the foundation a ring electrode outside or beneath it is needed (`obo-earthing-guide`) | Add `earth.ring-electrode` after `earth.excavate` and before `fnd.blinding`, with a lead brought up. Keep `fnd.earthing` as bonding of the reinforcement, connected to the ring |
| 2 | `roof.vapour` → `roof.insulation` → `roof.falls` (wet screed) → `roof.membrane` | Screed water is enclosed between two water-resisting layers; a vapour barrier can hold water inside the roof (`cbd-99-roof`) | `roof.falls` → `roof.vapour` → `roof.insulation` → `roof.membrane` (screed to falls directly on the slab). Alternative: dry tapered insulation. If screed above insulation is kept, show a separation layer and a drying check |
| 3 | `land.terrace` → `land.paths` → `land.pool` | The pool is the deepest excavation on the plot. Digging it last destroys finished paving and can undermine nearby foundations (`hse-excavations`) | Pool shell and its pipes before terrace and paths. Pool barrier before filling (`cpsc-pool-barriers`) |
| 4 | `handover.tests` is the only test | Hidden pipes must be tested before they are covered. Underfloor loops are tested before the screed (`pbc-ufh-screeds`) | Add tests at the hold points below; keep `handover.tests` for final tests, commissioning and documents |

### Missing operations
| Suggested id | Place | Why |
|---|---|---|
| `ug.connections` | with `ug.backfill`, before `land.paths` | `ug.sleeves` covers pipes under the slab only. Sewer, water, power and data routes between house and street are never built |
| `frame.column-strip` | after `frame.column-pour` | Column forms and curing are never shown as removed or done |
| `slab.penetrations` | before `slab.pour` | Roof outlets, vent stack, pipes and conduits need sleeves in the slab, not holes cut later |
| `slab.cure` | after `slab.pour`, before `slab.strip` | Now a viewer sees props leave right after the pour. Removal depends on proven strength (`osha-1926-703`) |
| `walls.dpc` | before `walls.first-course` | Damp-proof course linked to the floor membrane (`ad-c-moisture`). May be part of `walls.first-course` if the text says so |
| `roof.supports` | before `roof.membrane` | Bases and pipe sleeves for the tank, collectors and PV; otherwise `solar.*` pierces a finished roof |
| `mep.tests` | after first fix, before `fin.plaster` | Pressure test of water, air or water test of drains, electrical continuity |
| `fin.heating-test` | between `fin.heating` and `fin.screed` | See item 4 |
| `fin.heating-commission` | after screed curing, before `fin.floors` | First heat-up belongs before the floor finish (`pbc-ufh-screeds`) |
| `site.scaffold` | before roof edge work; again for facade | Edge protection and scaffold are needed but invisible (`hse-roof-work`) |

### Smaller improvements (acceptable for a simplified model)
- `earth.drainage` after `earth.excavate`: diversion of surface water should be ready before digging, a sump follows it.
- `fnd.gravel` → `ug.sleeves`: trenches are usually dug and backfilled before the final compacted gravel, or the gravel is re-compacted.
- `frame.beam-rebar` before `slab.formwork`: possible, but beam and slab forms are normally completed first, then beam cages, then slab bars. The cage is assembled above the forms and lowered (`iitk-eq-tip-20`).
- `mep.ventilation` and condensate drains come after cables. Large ducts and gravity pipes should claim space first; cables bend.
- `mep.rain`: outlets belong to the roof; external downpipes are fixed with or after the facade. Give temporary discharge meanwhile.
- `fin.floors` → `fin.paint`: filler, primer and first coats usually come before floors, the last coat after them. Splitting `fin.paint` is clearer; otherwise show floor protection.
- `land.lighting` and irrigation after `land.paths`: fittings may be last, but ducts and sleeves go under the paths first.
- `handover.cleanup` removes the temporary fence after `land.fence` is built on the same line. Remove or shift it as the permanent fence grows.

### Correct, although it may look odd
- Infill after `slab.strip`: masonry fills a hardened frame (`iitk-eq-tip-17`). In confined masonry the order is reversed (`iitk-eq-tip-28`): do not mix the two.
- Facade after plaster and screed: ETICS starts when wet interior trades are largely dry and horizontal surfaces are covered (`eae-etics-guideline`).
- `fnd.earthing` and starter bars before `fnd.pour`: they cannot be added afterwards.
- `fin.heating` after `fin.plaster`: the loops are not exposed to plastering, and windows are already in (`pbc-ufh-screeds`).

## Dependency table
| Operation | Must come after | Why | Basis |
|---|---|---|---|
| `site.clear` | service search, `site.fence` | the public is kept away before machines start; the bushes are still there when the fence goes up | `hse-public-protection` (in the references of lesson 14) |
| `earth.excavate` | service search, `earth.setout` | cables are found first; the hole must be in the right place | `hse-underground-cables` |
| `fnd.gravel` | `earth.excavate`, ground inspection | the engineer sees the real ground before it is covered | judgement |
| `ug.sleeves` | `earth.excavate` | pipes under a raft cannot be reached later | `ad-h-drainage` |
| `fnd.membrane` | `fnd.blinding`, `ug.sleeves` | needs a smooth base; every penetration is sealed | `nrmca-cip-29` |
| `fnd.rebar` | `fnd.membrane`, `fnd.formwork` | spacers set the cover; starter bars are fixed here | `nrmca-cip-25` |
| `fnd.pour` | rebar, earthing, sleeves, inspection | last moment to see hidden work | judgement |
| `fnd.cure` | `fnd.pour` (starts at once) | moisture is needed to gain strength | `nrmca-cip-11` |
| `ug.waterproof` | `fnd.strip` | the side faces must be accessible | judgement |
| `ug.backfill` | waterproofing, insulation, drains | it hides them all | judgement |
| `frame.column-rebar` | foundation strength, starter bars | bars lap with the starters | `osha-1926-701` |
| `slab.pour` | beam and slab rebar, props checked, penetrations | beams and slab are cast together | `osha-1926-703` |
| `slab.strip` | proven concrete strength | young concrete cannot carry itself | `osha-1926-703` |
| `walls.first-course` | `slab.strip`, DPC | props leave the floor; damp is stopped | `iitk-eq-tip-17`, `ad-c-moisture` |
| `walls.lintels` | `walls.to-lintel` | they need a bearing on both sides | `ad-a-structure`, `catnic-lintels` |
| `walls.junctions` | `walls.to-beam` | the joint follows the frame designer's concept | `kaushik-2006-infill` |
| `roof.membrane` | falls, insulation, parapet, supports | upstands and penetrations are sealed in one system | `iko-bs6229-summary` |
| `windows.frames` | lintels, jambs | the opening is stable and measured | judgement |
| `fin.plaster` | first fix and its tests, `windows.sealing` | it hides chases, needs a dry house | `nwl-pressure-testing` |
| `fin.screed` | plaster, loops tested | the loops become inaccessible | `pbc-ufh-screeds` |
| `fin.wet-waterproof` | screed cured, drain set | tile is not the waterproof layer | `level-tiled-showers` |
| `fin.wall-tiles`, `fin.floors` | waterproofing tested, moisture measured | trapped moisture breaks the bond | `nrmca-cip-28`, `bca-ceramic-tiling` |
| `fac.insulation` | windows, parapet cap, wet trades dry, facade cables | no water may enter behind the boards | `eae-etics-guideline` |
| `fin.paint` | dry plaster | damp plaster reduces adhesion | `usg-paint-prep` |
| `solar.*` | roof finished, supports ready | fixing must not break the waterproofing | `basc-thermosiphon` |
| `fac.scaffold-down` | `fac.finish`, `solar.thermal`, `solar.pv` | the scaffold carries the only guard of the roof edge; the parapet is too low. Its anchor holes are closed while it is taken down | `hse-roof-work` |
| `walls.scaffold` | `slab.strip`; `slab.edge-guard` stands from `slab.formwork` until then | people never work at an open slab edge | `hse-roof-work` |
| `mep.rain` | roof outlets | soakaways lie at least 5 m from the building, so water does not soften the ground under it | judgement |
| `fit.sanitary` | tiles, tested pipes | it stands on the finish | judgement |
| `fit.detectors` | dusty work | dust would foul the sensor | judgement |
| `land.terrace` | facade base, backfill, buried routes | paving covers them | judgement |
| `handover.tests` | all systems installed | flow, RCD and pressure are measured on the real system | `iet-rcd-testing`, `ad-f-ventilation` |

## What can run in parallel
| Group | Together | Condition |
|---|---|---|
| Shell closed | roof layers and internal partitions | nobody works under an open roof edge |
| First fix | water, drains, cables, ducts, cooling lines | agreed routes: gravity pipes and ducts first |
| Envelope and interior | ETICS and tiling or ceilings | plaster and screed are largely dry |
| Roof plant | solar thermal, PV | after roof protection; one crew on the roof at a time |
| Landscape | pool, buried services, permanent fence | separate access; heavy plant away from the house |
| Waiting | curing and drying with procurement of windows, tiles, kitchen | measure on site before ordering made-to-measure items |

## Early preparation: decide long before it is visible
| Later work | Prepared during | What |
|---|---|---|
| Sewer, water, power entry | before `fnd.blinding` | pipes, sleeves, spare duct |
| Columns | `fnd.rebar` | starter bars, position checked, ends guarded |
| Earthing and main bonding | before `fnd.blinding` and `fnd.pour` | ring electrode, marked lead to the board |
| Roof outlets, vents, shafts | `slab.formwork` | sleeves and openings agreed with the structural engineer |
| Wall ties | columns or infill | tie type from the frame design |
| Windows | `walls.to-sill` | opening size, sill level, shutter box |
| AC, ventilation, extractor | masonry and first fix | wall sleeves, condensate route with fall |
| Solar tank and PV | structural design, then `roof.supports` | load, bases, sleeves, conduits |
| Awnings, lights, brackets | before `fac.insulation` | fixings and cables through ETICS |
| Garden lights, irrigation, gate, EV charger | before `land.paths` | ducts under paving |

## Hold points: stop, look, test, photograph
1. Ground at formation level. 2. Reinforcement, cover, sleeves and earthing before each pour. 3. Concrete strength before removing props.
4. Roof waterproofing before protection. 5. Pipes and cables before plaster. 6. Floor loops before screed.
7. Wet-room waterproofing before tiles. 8. Floor moisture before finishes. 9. Commissioning and documents before handover.

## Graph (recommended order)
```mermaid
flowchart TD
  survey[Survey, service search] --> excavate[Excavation]
  excavate --> ring[Ring earth electrode]
  excavate --> under[Pipes and sleeves under slab]
  excavate --> gravel[Gravel]
  under --> blinding[Blinding]
  ring --> blinding
  gravel --> blinding
  blinding --> membrane[Membrane] --> rebar[Rebar, starter bars, bonding]
  rebar --> h1{Inspect} --> pour[Pour and cure foundation]
  pour --> backfill[Waterproof, insulate, backfill]
  pour --> columns[Columns]
  columns --> slab[Beam and slab forms, rebar, penetrations]
  slab --> h2{Inspect} --> spour[Pour and cure slab]
  spour --> h3{Strength proven} --> strip[Remove props]
  strip --> masonry[Infill, lintels, partitions]
  strip --> parapet[Parapet]
  parapet --> falls[Screed to falls] --> vapour[Vapour control] --> rins[Insulation] --> rmem[Membrane]
  supports[Solar bases and sleeves] --> rmem
  rmem --> rprot[Protection and cap]
  masonry --> windows[Windows and sealing]
  windows --> firstfix[First fix services]
  masonry --> firstfix
  rprot --> firstfix
  firstfix --> h4{Tests} --> plaster[Plaster]
  plaster --> loops[Floor heating loops] --> h5{Pressure test} --> screed[Screed]
  screed --> wet[Wet-room waterproofing] --> tiles[Wall tiles]
  screed --> h6{Dry, heating commissioned} --> floors[Floors]
  tiles --> floors
  plaster --> paint[Ceilings and paint]
  floors --> fit[Doors, sanitary ware, kitchen, fittings]
  paint --> fit
  screed --> facade[ETICS]
  windows --> facade
  rprot --> facade
  rprot --> solar[Solar thermal and PV]
  backfill --> routes[External services and ducts]
  facade --> terrace[Terrace and paths]
  routes --> terrace
  pool[Pool shell, optional] --> terrace
  terrace --> garden[Fence, lights, planting]
  fit --> handover[Commissioning and handover]
  solar --> handover
  garden --> handover
```

## Not verified
Durations, prop removal times and the usual Cypriot roof build-up were not confirmed by an opened source. Ask a local
engineer before presenting any of them as fact.
