import { describe, expect, it } from 'vitest'
import { blowsOf, raftDepth, settledShare, yearsTo90 } from '@/education/stages/06-geology-geotechnics/ground'
import { sewerMargin } from '@/education/stages/08-site-suitability/sewer'
import { SOILS } from '@/environment'

describe('numbers of the site lessons', () => {
  it('takes one and a half widths of the raft', () => {
    expect(raftDepth(9.6)).toBeCloseTo(14.4, 6)
  })

  it('settles clay with the square of the way of the water', () => {
    // t = 0.848 × 3² / 1 = 7.6 years; twice the way takes four times as long.
    expect(yearsTo90(3)).toBeCloseTo(7.632, 3)
    expect(yearsTo90(6) / yearsTo90(3)).toBeCloseTo(4, 6)
    expect(settledShare(yearsTo90(3), 3)).toBeCloseTo(0.9, 2)
    expect(settledShare(0, 3)).toBe(0)
    const years = Array.from({ length: 60 }, (_, i) => settledShare(i / 2, 3))
    years.slice(1).forEach((share, i) => expect(share).toBeGreaterThan(years[i]!))
    expect(years.at(-1)).toBeLessThanOrEqual(1)
  })

  it('gives every layer a blow count and refuses only in rock', () => {
    for (const layer of SOILS.flatMap((soil) => soil.layers)) {
      if (layer.soil === 'rock') expect(blowsOf(layer)).toBeNull()
      else expect(blowsOf(layer)).toBeGreaterThan(0)
    }
  })

  it('finds where the pipe still meets the public one', () => {
    // Floor 0.3 m below the road, 20 m of pipe: 1.3 - 0.3 - 0.6 - 0.4 = 0.
    expect(sewerMargin(-0.3, 20)).toBeCloseTo(0, 6)
    expect(sewerMargin(-1, 30)).toBeCloseTo(-0.9, 6)
  })
})
