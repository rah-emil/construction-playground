import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TOOL_IDS, TOOL_OFFERS, TOOL_OFFERS_REGION, TOOL_PHOTOS } from '@/catalog'

const photos = Object.entries(TOOL_PHOTOS)

describe('photos of the tools', () => {
  it('name an author, an open licence and a source', () => {
    for (const [id, photo] of photos) {
      expect(photo.license, id).toMatch(/^(CC0|CC BY(-SA)? \d\.\d( \w\w)?|общественное достояние)$/)
      for (const text of [photo.author, photo.title, photo.shows]) expect(text, id).toBeTruthy()
      for (const url of [photo.source, photo.licenseUrl]) expect(url, id).toMatch(/^https:\/\//)
    }
  })

  it('have both files, and no file is left over', () => {
    for (const [id, photo] of photos) {
      expect(photo.file).toBe(`tools/${id}.webp`)
      for (const folder of ['tools', 'tools/small'])
        expect(existsSync(`public/photos/${folder}/${id}.webp`), id).toBe(true)
    }
    const files = readdirSync('public/photos/tools').filter((name) => name.endsWith('.webp'))
    expect(files).toHaveLength(photos.length)
  })
})

describe('prices of the tools', () => {
  it('have a seller page, a region and a positive amount', () => {
    expect(Object.keys(TOOL_OFFERS).sort()).toEqual([...TOOL_IDS].sort())
    for (const [id, offers] of Object.entries(TOOL_OFFERS))
      for (const offer of offers) {
        expect(offer.url, id).toMatch(/^https:\/\//)
        expect(offer.amount, id).toBeGreaterThan(0)
        if (offer.amountTo) expect(offer.amountTo, id).toBeGreaterThan(offer.amount)
        if (offer.region === TOOL_OFFERS_REGION) expect(offer.currency, id).toBe('EUR')
      }
  })
})
