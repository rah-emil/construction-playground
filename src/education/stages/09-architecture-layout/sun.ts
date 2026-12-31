import type { Vec3 } from '@/domain/geometry'

/** Same formula as src/services/sun.ts. Lessons may not import services, see README. */
const LATITUDE = 34.7
const RAD = Math.PI / 180

/** Azimuth clockwise from the "north" wall of the house and altitude, degrees. Solar time, 21st of the month. */
export function sunAt(month: number, hour: number, orientation = 0): { azimuth: number; altitude: number } {
  const day = Math.round((month - 1) * 30.4 + 21)
  const declination = 23.45 * Math.sin(((360 * (284 + day)) / 365) * RAD) * RAD
  const angle = (hour - 12) * 15 * RAD
  const latitude = LATITUDE * RAD
  const altitude = Math.asin(
    Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(angle),
  )
  const south = Math.atan2(
    Math.sin(angle),
    Math.cos(angle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
  )
  return { azimuth: (south / RAD + 180 - orientation + 720) % 360, altitude: altitude / RAD }
}

/** Unit vector from the house to the sun. */
export function towardsSun(month: number, hour: number, orientation = 0): Vec3 {
  const { azimuth, altitude } = sunAt(month, hour, orientation)
  const flat = Math.cos(altitude * RAD)
  return {
    x: Math.sin(azimuth * RAD) * flat,
    y: Math.sin(altitude * RAD),
    z: Math.cos(azimuth * RAD) * flat,
  }
}

/** Part of the south window in direct sun under a long overhang, 0..1. Sizes in metres. */
export function litShare(
  month: number,
  hour: number,
  orientation: number,
  depth: number,
  gap = 0.3,
  height = 2.4,
): number {
  const { azimuth, altitude } = sunAt(month, hour, orientation)
  const front = Math.cos((azimuth - 180) * RAD)
  if (altitude <= 0 || front <= 0.01) return 0
  const drop = (depth * Math.tan(altitude * RAD)) / front
  return Math.min(1, Math.max(0, 1 - (drop - gap) / height))
}

/** Direct sun on the glass during the day, in hours of perpendicular sun. */
export function sunHours(month: number, orientation: number, depth: number): number {
  let sum = 0
  for (let hour = 5.5; hour <= 18.5; hour += 0.5) {
    const s = towardsSun(month, hour, orientation)
    if (s.y > 0 && s.z < 0) sum += litShare(month, hour, orientation, depth) * -s.z * 0.5
  }
  return sum
}
