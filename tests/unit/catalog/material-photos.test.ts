import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MATERIAL_PHOTOS } from '@/catalog'

const pairs = Object.entries(MATERIAL_PHOTOS)
const photos = pairs.flatMap(([id, pair]) =>
  Object.entries(pair).map(([kind, photo]) => ({ name: `${id}-${kind}.webp`, photo })),
)
const webp = (folder: string) => readdirSync(folder).filter((name) => name.endsWith('.webp'))

describe('photos of the materials', () => {
  it('name an author, an open licence and a source', () => {
    for (const { name, photo } of photos) {
      expect(photo.license, name).toMatch(/^(CC0|CC BY(-SA)? \d\.\d( \w\w)?|общественное достояние)$/)
      for (const text of [photo.author, photo.title, photo.shows]) expect(text, name).toBeTruthy()
      for (const url of [photo.source, photo.licenseUrl]) expect(url, name).toMatch(/^https:\/\//)
    }
  })

  it('have their files, and no file is left over', () => {
    for (const { name, photo } of photos) {
      expect(photo.file).toBe(`materials/${name}`)
      expect(existsSync(`public/photos/materials/${name}`), name).toBe(true)
    }
    expect(webp('public/photos/materials')).toHaveLength(photos.length)
  })

  it('have a small copy of the one photo the list shows', () => {
    const listed = pairs.map(([id, pair]) => `${id}-${pair.item ? 'item' : 'use'}.webp`)
    expect(webp('public/photos/materials/small').sort()).toEqual(listed.sort())
  })
})
