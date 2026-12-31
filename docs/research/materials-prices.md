# Research note: materials and prices

Checked 2026-12-31. The full list with exact statements is `src/education/references/materials.json` (36 entries, all opened).

## What the sources cover
| Topic | References (`mat-` + ...) |
|---|---|
| Concrete, curing, steel | concretecentre-rebar, nrmca-cip11, psu-curing, cement-org |
| Masonry | nist-aac, nbs-celcon, wienerberger, ctu-masonry |
| Insulation, facade | dibt-fibran, nbs-eps70, rockwool-hd, aau-thermal, eae-etics |
| Waterproofing | sika-e65, sikaplan-g20, sika-152 |
| Finishes | iso-13006 (public preview only), sika-205, knauf-mp75, knauf-epd, placo-bc13 |
| Services, solar | danfoss-pexa, uponor-pvc, nkt-h07vk, pveducation, psu-pv, cut-solar, solarthermalworld |
| Site safety (UK) | hse-cement, hse-silica, hse-excavation, hse-scaffold, hse-roof |
| Costs | cyprusmail-m2, cbn-index, brussels-cppi |

A manufacturer's number describes one product. The cards name that product. HSE guidance is for the UK, not a Cyprus rule.

## Differences between sources
- **Gypsum plaster.** Knauf MP 75: 0.35 W/(m K) in the Romanian data sheet, 0.39 in the Polish environmental declaration. The
  card uses 0.35 and shows the range 0.26-0.39 of the three mixes in the declaration.
- **Curing time.** NRMCA: typically 3-7 days. Penn State: at least 7 days above 5 C, or until 70 % of the strength. The card
  gives 7 days as the course recommendation.
- **Clay blocks.** 0.19 W/(m K) is one thermally improved block. An ordinary block conducts more, so the card number 0.30 is
  a `typical` value.

## Not verified
- Generic values marked `'typical'` were not checked against an opened source. The most important for calculators: density and
  conductivity of concrete, screed, cement plaster, facade render, concrete block, porcelain tile, laminate, engineered wood
  and timber, conductivity of the clay block, density of mineral wool.
- Tables of design values (EN ISO 10456 and national tables) were not read.
- Waste factors, pack sizes and consumption rates are teaching values; only some rates match a data sheet (gypsum plaster,
  tile adhesive).
- CYSTAT and Eurostat pages could not be read. Their figures come from press reports and are secondary.
- No supplier price list was opened. Import of real offers, including from a Cyprus DIY shop, is future work.
- National rules of Cyprus for these materials were not researched here.

## Are the demo prices of a plausible size?
| Published figure | EUR/m2 | Includes |
|---|---|---|
| CYSTAT, houses completed in 2023 (via Cyprus Mail) | 1214 | labour, fees, permits, VAT where applicable; no land |
| Professionals quoted for 2025 (same article) | about 1700, up to 2500 | not specified in detail |

Material price index: 123.00 in July 2026, +3.33 % in a year.

A hand-estimated list of quantities for a one-storey 15.0 x 9.6 m house (`tests/unit/catalog/price-magnitude.test.ts`) gives
about 96 000 EUR of materials and 103 000 EUR of works and equipment: about **1380 EUR/m2** of direct cost for 144 m2. It
leaves out design, permits, contractor overhead, contingency and VAT; it includes solar, paving and fence. The size is right,
the individual prices prove nothing: they were chosen, not collected.
