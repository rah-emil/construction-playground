/** Unit conversion and number formatting. SI inside the model, other units only for display and lessons. */

export const mmToM = (mm: number): number => mm / 1000
export const mToMm = (m: number): number => m * 1000
export const cmToM = (cm: number): number => cm / 100
export const litresToM3 = (l: number): number => l / 1000
export const m3ToLitres = (m3: number): number => m3 * 1000
export const kgToTonnes = (kg: number): number => kg / 1000
export const tonnesToKg = (t: number): number => t * 1000
export const degToRad = (deg: number): number => (deg * Math.PI) / 180
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI
/** Slope in degrees to percent: 45 deg = 100 %. */
export const degToPercent = (deg: number): number => Math.tan(degToRad(deg)) * 100
export const percentToDeg = (percent: number): number => radToDeg(Math.atan(percent / 100))
export const joulesToKwh = (j: number): number => j / 3_600_000
export const kwhToJoules = (kwh: number): number => kwh * 3_600_000
/** 1 MPa = 1 N/mm2 = 1000 kN/m2. */
export const mpaToKnPerM2 = (mpa: number): number => mpa * 1000
/** Mass (kg) to weight (kN) with g = 9.81 m/s2. */
export const kgToKn = (kg: number): number => (kg * 9.81) / 1000
export const celsiusToKelvin = (c: number): number => c + 273.15

export function roundTo(value: number, digits: number): number {
  const k = 10 ** digits
  return Math.round((value + Number.EPSILON) * k) / k
}

/** Number with a decimal comma and at most `digits` decimals: 0.3 -> "0,3". */
export function formatNumber(value: number, digits = 2): string {
  return String(roundTo(value, digits)).replace('.', ',')
}

/** Number with a decimal comma and exactly `digits` decimals: 0.3 -> "0,30". */
export function formatFixed(value: number, digits = 2): string {
  return roundTo(value, digits).toFixed(digits).replace('.', ',')
}
