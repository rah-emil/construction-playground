# Environment model

`src/environment` turns three independent choices — climate, soil, site — into questions, reasons and bounded
changes of the teaching house. It is pure data and functions (no Vue, no Babylon). It never picks a foundation,
approves a plot or declares anything safe.

```
EnvironmentState (ids + site numbers, JSON) -> resolveEnvironment -> ResolvedEnvironment (profiles)
   -> evaluateRules    active rules, critical first
   -> adjustmentsFor   footing depth, granular bed, drainage, minimum insulation, each with a reason
diffEnvironments(a, b) -> changed parameters, rules that depend on them, cleared rules
```

| File | Content |
|---|---|
| `climates.ts` | 7 climates, `CLIMATE_PARAMETERS` (labels, limits), `climateParameterOrigin` |
| `soils.ts` | 10 soil profiles with layered sections, frost / loose-sand / weak-layer helpers |
| `site.ts` | `SITE_PARAMETERS`, default site, highest groundwater, height difference |
| `scenarios.ts` | 5 required scenarios + the default `limassol-surroundings` |
| `rules/` | `ground`, `site`, `climate` rules and `RULE_REFERENCES` (rule -> source ids) |
| `resolve.ts`, `diff.ts`, `adjustments.ts` | the functions above |

## Changing one climate parameter
A climate is chosen by id. A single value can be changed with the optional `climateOverrides` of
`AdjustableEnvironmentState`, which is assignable to `EnvironmentState` and is plain JSON:
`{ climateId, soilId, site, climateOverrides: { frostDepth: 1 } }`. The origin of a changed climate becomes `demo`.
Yearly precipitation scales the 12 months. Changed extremes only clip the monthly temperatures, they do not shift them.

`resolveEnvironment` never throws: unknown ids fall back to the default climate or `loam`, numbers are clamped,
invalid levels take the default. `result.state` is the cleaned state.

## What is verified and what is not
- NASA POWER climatology 2001–2025 (grid cell, not a weather station), rounded: monthly temperature, monthly
  precipitation, mean humidity, yearly irradiation. Points (lat, lon): mediterranean-coast 34.71, 33.02;
  cold-continental 55.8, 49.1; hot-arid 24.7, 46.7; temperate-humid 52.4, 4.9; tropical-humid 1.35, 103.8;
  cold-maritime 60.4, 5.3. Monthly mm = daily mean x days (February 28.25).
- Only `mediterranean-coast` is marked `verified` as a profile, and its note lists what is not. The others are
  synthetic types, so the profile is `demo`; `climateParameterOrigin` gives the origin of a single number.
- Teaching values: extremes, frost depth, freeze-thaw cycles, every none/low/medium/high level, all layer
  thicknesses, all site values, all rule thresholds, all of `mediterranean-mountain`.
- The default site does not describe a real plot. Seismicity "high" for Limassol is a teaching value: the zone map
  was not read (see `docs/research/geotechnics-climate.md`).

## Rules
60 rules, 34 of 35 stages (all but `01-house-overview`), every parameter. A rule has a title, parameters, condition,
stages, `why`, `reconsider`, `dataNeeded`, `specialists`, severity. To add one, append it to a file in `rules/`.
**`parameters` must name everything `when` reads**; a test sweeps all parameters and fails otherwise.

Combined conditions follow the physics:
- frost heave = frost in the ground + susceptible soil + water (shallow table or a wet climate);
- liquefaction = possibly loose sand + saturation + shaking. `site.liquefaction` is the investigation's own verdict;
  a separate rule points out when it contradicts the other data;
- expansive clay reacts to moisture change, so a dry-summer / wet-winter pattern adds a rule;
- water depth in rules is the wet-season level: `groundwaterDepth - groundwaterRise`.

## Teaching adjustments
| Result | Formula | Limits |
|---|---|---|
| Footing depth | max(0.6, rock 0.5; frost + 0.1 except rock; weak top layers + 0.1; expansive clay 1.2) | 0.5–2.0 m |
| Granular bed | 0.15 (rock 0.10) + 0.05 low permeability + 0.20 weak top >= 1 m + 0.10 water < 1 m + 0.10 frost >= 0.5 m in susceptible soil | 0.10–0.50 m |
| Drainage | water < 1.5 m, or flood >= medium, or slope >= 8°, or expansive clay, or low-permeability soil with >= 600 mm/year | yes / no |
| Wall insulation | 0.04 + 0.0035 x max(0, 5 - Tmin) + overheating 0.01 / 0.02 | 0.04–0.20 m |
| Roof insulation | 0.06 + 0.005 x max(0, 5 - Tmin) + overheating 0.01 / 0.02 + 0.01 if >= 1800 kWh/m² | 0.06–0.30 m |

What reaches the house: the granular bed and the drainage always; the footing depth only for strip and pad foundations
(the default raft and the piles have a fixed depth). These changes are visible in 3D and in the estimate. The insulation
thicknesses are advice: the generator never changes the learner's house, the environment panel shows the current
thickness next to the recommended one, and experiment 09 applies them (`explainAdjustments`).
All numbers are teaching assumptions and come from no code. Where the depth
limit is reached (deep soft soil, peat) the note says that going deeper is not enough.

## Known simplifications
- One soil profile for the whole plot; layers are horizontal and do not vary in plan (also for "variable ground").
- Soil density and moisture are not parameters, so "sand" always counts as possibly loose.
- No bearing capacity, settlement, slope stability, seismic or thermal calculation.
- Slope faces south only. Orientation of the house belongs to `HouseParams`.
- Short intense storms are represented by the wettest month, which understates desert flash floods.
