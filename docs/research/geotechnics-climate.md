# Research note: geotechnics and climate

Checked 2026-12-31. Sources with the statements they support: `src/education/references/geo-climate.json` (29 entries).
All pages were opened. The FHWA manual was searched and read in the relevant chapters, not cover to cover; of the
longer NRC digests mainly the parts behind the listed statements were read.

## Findings used
- **Limassol climate.** NASA POWER: 13.9 °C (January) to 28.1 °C (August), about 376 mm/year, 69 % humidity,
  about 1914 kWh/m² a year. Cross-check: climate-zone.com, from NOAA station records, gives about 401 mm and similar
  monthly means. It is a secondary site with 17 years of data, so it is not cited.
- **Cyprus ground.** The Geological Survey describes bentonitic clays in the Kannaviou and Moni formations, Moni being
  south of the Limassol Forest. Argyriou et al. (2024) study swelling and shrinking in Pyrgos, Parekklisia and Moni.
  Suitability maps covered 9.65 % of the island when the page was written; it is dated around 2018-2019.
- **Seismicity.** The Cyprus annex to EN 1998-3 names three zones: 0.15 g, 0.20 g and 0.25 g.
- **Floods.** The first-cycle maps of Cyprus cover fluvial flash floods only, not pluvial, sea or groundwater floods.
- **Mechanisms.** Frost heave: NRC CBD-26, CBD-182, NDGS. Swelling clay: BGS, CBD-184, CBD-148. Settlement: CBD-148,
  CBD-12. Liquefaction and landslides: USGS. Chlorides: a 2020 bridge study. Pit walls and neighbours: HSE.

## Not verified — do not state as fact
1. **Official station normals for Limassol.** The Department of Meteorology climate page had no table in its text, and
   the monthly bulletins found by search returned 404. Ask the department or retry.
2. **Seismic zone of Limassol.** The EN 1998-1 annex with the map could not be opened (404 / 403).
3. **PVGIS.** The JRC service was down until 4 January. Compare its irradiation with NASA POWER later.
4. **Current geological suitability zones** and their legal effect: found only in news, not used.
5. **Frost depth in the Troodos** and any normative frost depth: none is given, all values are teaching ones.
6. Rules without an entry in `RULE_REFERENCES` rest on general building physics and practice and need a source when
   their stage is deepened.

## Cautions
- `cyprusgeology.org` now serves gambling spam. Do not link to it.
- NRC digests date from the 1960s–1970s. They are used for mechanisms, never for current requirements.
- UK, US and Canadian guidance is not a Cyprus requirement.
