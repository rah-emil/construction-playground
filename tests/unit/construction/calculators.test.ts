import { describe, expect, it } from 'vitest'
import {
  barCount,
  packsFor,
  piecesAlong,
  polygonArea,
  polygonPerimeter,
  prismVolume,
  rebarKgPerMetre,
  thermalResistance,
  uValue,
} from '@/construction'
import {
  degToPercent,
  joulesToKwh,
  kgToKn,
  kgToTonnes,
  kwhToJoules,
  litresToM3,
  m3ToLitres,
  mmToM,
  mpaToKnPerM2,
  percentToDeg,
} from '@/utils/units'

const rectangle = [
  { x: 0, z: 0 },
  { x: 5, z: 0 },
  { x: 5, z: 3 },
  { x: 0, z: 3 },
]

describe('geometry', () => {
  it('measures a rectangle and an L-shape in both directions', () => {
    expect(polygonArea(rectangle)).toBe(15)
    expect(polygonArea([...rectangle].reverse())).toBe(15)
    expect(polygonPerimeter(rectangle)).toBe(16)
    // 4 x 4 square without a 2 x 2 corner
    const corner = [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
      { x: 4, z: 2 },
      { x: 2, z: 2 },
      { x: 2, z: 4 },
      { x: 0, z: 4 },
    ]
    expect(polygonArea(corner)).toBe(12)
  })

  it('subtracts holes from a prism', () => {
    const hole = [
      { x: 1, z: 1 },
      { x: 2, z: 1 },
      { x: 2, z: 2 },
      { x: 1, z: 2 },
    ]
    expect(prismVolume(rectangle, 0.2)).toBeCloseTo(3, 10)
    expect(prismVolume(rectangle, 0.2, [hole])).toBeCloseTo(2.8, 10)
  })
})

describe('rebar', () => {
  it('matches the handbook mass of bars', () => {
    expect(rebarKgPerMetre(8)).toBeCloseTo(0.395, 3)
    expect(rebarKgPerMetre(12)).toBeCloseTo(0.888, 3)
    expect(rebarKgPerMetre(16)).toBeCloseTo(1.58, 2)
  })

  it('counts bars with both edges', () => {
    expect(barCount(1, 0.2)).toBe(6)
    expect(barCount(1.05, 0.2)).toBe(6)
    expect(barCount(0.6, 0.1)).toBe(7)
  })
})

describe('packs and pieces', () => {
  it('rounds up to whole packs without floating point extras', () => {
    expect(packsFor(10.1, 5)).toBe(3)
    expect(packsFor(10, 5)).toBe(2)
    expect(packsFor(0.1 + 0.2, 0.3)).toBe(1)
    expect(packsFor(0, 5)).toBe(0)
  })

  it('counts tiles along a wall', () => {
    expect(piecesAlong(3, 0.6)).toBe(5)
    expect(piecesAlong(3.1, 0.6)).toBe(6)
  })
})

describe('heat', () => {
  it('sums layers in series', () => {
    // 0.25 / 0.25 = 1 and 0.08 / 0.04 = 2; a missing layer adds nothing
    const layers = [
      { thickness: 0.25, conductivity: 0.25 },
      { thickness: 0.08, conductivity: 0.04 },
      { thickness: 0, conductivity: 0.04 },
    ]
    expect(thermalResistance(layers)).toBeCloseTo(3, 10)
    expect(uValue(layers)).toBeCloseTo(1 / 3.17, 10)
  })
})

describe('units', () => {
  it('converts', () => {
    expect(mmToM(250)).toBe(0.25)
    expect(litresToM3(1500)).toBe(1.5)
    expect(m3ToLitres(0.2)).toBeCloseTo(200, 10)
    expect(kgToTonnes(2400)).toBe(2.4)
    expect(joulesToKwh(3.6e6)).toBe(1)
    expect(kwhToJoules(2)).toBe(7.2e6)
    expect(mpaToKnPerM2(25)).toBe(25000)
    expect(kgToKn(1000)).toBeCloseTo(9.81, 2)
    expect(degToPercent(45)).toBeCloseTo(100, 8)
    expect(percentToDeg(2)).toBeCloseTo(1.146, 3)
  })
})
