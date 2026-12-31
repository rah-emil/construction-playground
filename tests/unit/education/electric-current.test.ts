import { expect, it } from 'vitest'
import { amps, CABLES, DROP_LIMIT, eveningPower, lineLoss } from '@/education/stages/26-electrical/current'

it('adds the evening loads on one phase', () => {
  expect(eveningPower).toBeCloseTo(15.6)
  expect(amps(eveningPower)).toBeCloseTo(67.8, 1)
})

it('loses fewer volts in a thicker or less loaded cable', () => {
  const [thin, medium, thick] = CABLES
  expect(lineLoss(thin!, 32, 45).volts).toBeCloseTo(25.92)
  expect(lineLoss(thick!, 32, 45).volts).toBeCloseTo(10.51)
  expect(lineLoss(thick!, 32, 45).percent).toBeLessThan(DROP_LIMIT)
  expect(lineLoss(medium!, 32, 45).percent).toBeGreaterThan(DROP_LIMIT)
  expect(lineLoss(medium!, 22, 45).percent).toBeLessThan(DROP_LIMIT)
  // Worked example of the source: 41 A, 19 m, 6 mm².
  expect(lineLoss(thick!, 41, 19).volts).toBeCloseTo(5.69)
})
