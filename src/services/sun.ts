/** Position of the sun for the teaching site. A simple textbook formula, about a degree of accuracy. */
const LATITUDE = 34.7 // surroundings of Limassol
const RAD = Math.PI / 180

/**
 * @param month 1..12, the 21st day of the month
 * @param hour solar time
 * @returns azimuth clockwise from true north and altitude above the horizon, degrees
 */
export function sunPosition(month: number, hour: number): { azimuth: number; altitude: number } {
  const day = Math.round((month - 1) * 30.4 + 21)
  const declination = 23.45 * Math.sin(((360 * (284 + day)) / 365) * RAD) * RAD
  const hourAngle = (hour - 12) * 15 * RAD
  const latitude = LATITUDE * RAD
  const altitude = Math.asin(
    Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
  )
  const south = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
  )
  return { azimuth: (south / RAD + 180 + 360) % 360, altitude: altitude / RAD }
}

/** The model is never rotated: turning the house clockwise turns the sun counter-clockwise. */
export function sunForHouse(month: number, hour: number, orientation: number) {
  const { azimuth, altitude } = sunPosition(month, hour)
  return { azimuth: (azimuth - orientation + 360) % 360, altitude }
}
