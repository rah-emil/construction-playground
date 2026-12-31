/** Teaching numbers of the electrical stage. Real sizes are chosen by an electrician. */
export const VOLTS = 230

/** Evening loads of the lesson, kW of electrical input. A power factor of one is assumed. */
export const EVENING = { charger: 7.4, oven: 3, kettle: 2.2, cooling: 3 }
export const amps = (kilowatts: number) => (kilowatts * 1000) / VOLTS
/** The same loads shared out between three phases. */
export const PHASES = [
  { label: 'Машина', kilowatts: EVENING.charger },
  { label: 'Духовка и чайник', kilowatts: EVENING.oven + EVENING.kettle },
  { label: 'Кондиционеры', kilowatts: EVENING.cooling },
]
export const eveningPower = Object.values(EVENING).reduce((sum, x) => sum + x, 0)

/** Copper two-core cable, PVC 70 °C: mm² and voltage drop in mV per ampere per metre. Source: ref cable-size-guide. */
export const CABLES = [
  { size: 2.5, drop: 18 },
  { size: 4, drop: 11 },
  { size: 6, drop: 7.3 },
  { size: 10, drop: 4.4 },
]
export const DROP_LIMIT = 5

/** Hours of charging in one night and the energy the car needs at the charger, kWh. */
export const NIGHT = { hours: 8, energy: 35 }
/** Energy that reaches the charger: the volts lost in the cable never get there. */
export const delivered = (cable: { drop: number }, current: number, length: number) =>
  ((VOLTS - lineLoss(cable, current, length).volts) * current * NIGHT.hours) / 1000

/** Voltage lost on the way, V and %, and the heat it leaves in the cable, W. */
export function lineLoss(cable: { drop: number }, current: number, length: number) {
  const volts = (cable.drop * current * length) / 1000
  return { volts, percent: (volts / VOLTS) * 100, heat: volts * current }
}

/** Insulation resistance of the lesson, MΩ, by line. The limit is for 230 V circuits. */
export const INSULATION_LIMIT = 1
export const INSULATION = [
  { label: 'Кухня', value: 200 },
  { label: 'Спальни', value: 180 },
  { label: 'Свет', value: 200 },
  { label: 'Двор', value: 0.4 },
]
