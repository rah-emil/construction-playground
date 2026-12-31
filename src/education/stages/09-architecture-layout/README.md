# 09-architecture-layout

- `sun.ts`: local copy of the textbook formula of `src/services/sun.ts` (lessons may not import services).
  If the formula moves to `src/environment`, delete the file and import it from there.
- Overlays read `model.rooms` and `params.orientation`: the house never turns, the sun and the north arrow do.
- `massing` is a stand-alone comparison; the volumes have the same floor area.
- `tasks.ts` → `overhang`: profile angle of the sun, tan(p) = tan(altitude) / cos(azimuth difference).

Gaps: `manifest.json` → `progress`.
