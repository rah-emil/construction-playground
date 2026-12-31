import type { BoxPrimitive, Primitive } from '@/domain/geometry'
import type { MaterialId } from '@/catalog/ids'
import { CONSUMPTION } from '@/catalog/units'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { piecesAlong } from '../calculators'
import { grow, intersect, rect, rectArea, subtract } from '../elements/rects'
import { box, faceArea, planArea, slab, volumeOf } from '../elements/shapes'
import { byRate, material, pair, work } from '../elements/takeoff'
import { SIZE } from '../params'
import { externalOpenings, facingBox, roomById } from '../plan'
import type { HouseLayout } from './layout'
import { FRAME } from './openings'
import { doorwayParts, floorParts, openingArea, roomFaces } from './room-faces'

const TILE_TOP = 2.25
const SEAL = 0.002
const PAINT = 0.002
const SCREED_TOP = 0.15 - SIZE.floorFinish

const FLOOR = {
  'porcelain-tile': {
    id: 'porcelain-tile',
    ru: 'керамогранит',
    text: 'Керамогранит твёрдый, не боится воды и хорошо отдаёт тепло тёплого пола.',
  },
  laminate: {
    id: 'laminate',
    ru: 'ламинат',
    text: 'Ламинат тёплый на ощупь и быстро укладывается, но от воды в стыках разбухает.',
  },
  'engineered-wood': {
    id: 'engineered-wood',
    ru: 'инженерная доска',
    text: 'Инженерная доска — слой дерева на фанере: живой вид, но её берегут от воды и перегрева.',
  },
} as const

export function buildFinishes(ctx: BuildContext, layout: HouseLayout): void {
  buildPlaster(ctx)
  buildScreed(ctx)
  buildWetRooms(ctx, layout)
  buildCeilings(ctx, layout)
  buildPaint(ctx)
  buildFloors(ctx)
}

function buildPlaster(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const t = SIZE.plaster
  const top = levels.beamBottom - SIZE.topJoint
  for (const room of plan.rooms) {
    const geometry = roomFaces(ctx, room, { y0: 0, y1: top, offset: 0, thickness: t })
    const area = faceArea(geometry)
    const id: MaterialId = room.wet ? 'cement-plaster' : 'gypsum-plaster'
    const rate = (room.wet ? CONSUMPTION.cementPlasterPerM2Mm : CONSUMPTION.gypsumPlasterPerM2Mm) * t * 1000
    add({
      id: `plaster.${room.id}`,
      kind: 'plaster',
      layer: 'finishes',
      ru: `Штукатурка: ${room.name.ru.toLowerCase()}`,
      en: `Plaster: ${room.name.en}`,
      material: id,
      description: room.wet
        ? 'Цементная штукатурка не размокает, поэтому её берут под плитку в санузлах.'
        : 'Выравнивает стены, прячет кабели и закрывает щели кладки от сквозняка. Гипсовая даёт гладкую поверхность, но боится воды.',
      geometry,
      addedBy: 'fin.plaster',
      takeoff: [
        byRate(id, area, rate, 'Площадь стен без проёмов'),
        work('work-plaster', area, 'площадь стен − проёмы', {
          'Площадь без проёмов': [area, 'м²'],
          'Вычтено проёмов': [openingArea(ctx, room, 0, top), 'м²'],
        }),
      ],
      facts: { Толщина: `${n(t * 1000, 0)} мм`, 'Площадь без проёмов': `${n(area, 1)} м²` },
    })
  }
  // Inner reveals of windows and external doors, from the frame to the room.
  const s = 0.012
  const [d0, d1] = [FRAME.to, SIZE.wall + t]
  const reveals: BoxPrimitive[] = externalOpenings(plan).flatMap(({ wall, opening: o }) => {
    const floor = o.y0 === 0
    const y0 = floor ? FRAME.threshold : o.y0
    const bottom = floor ? levels.finishedFloor : y0 + s
    return [
      facingBox(wall, o.u0, o.u0 + s, bottom, o.y1, d0, d1),
      facingBox(wall, o.u1 - s, o.u1, bottom, o.y1, d0, d1),
      facingBox(wall, o.u0 + s, o.u1 - s, o.y1 - s, o.y1, d0, d1),
      facingBox(wall, o.u0, o.u1, y0, bottom, d0, d1),
    ]
  })
  const passage = plan.partitions
    .flatMap((p) => p.openings.map((o) => ({ p, o })))
    .filter(({ o }) => o.kind === 'passage')
  for (const { p, o } of passage) {
    const make = (u0: number, u1: number, y0: number, y1: number) => box(u0, y0, p.v0 - t, u1, y1, p.v1 + t)
    reveals.push(
      make(o.u0, o.u0 + s, 0.15, o.y1),
      make(o.u1 - s, o.u1, 0.15, o.y1),
      make(o.u0 + s, o.u1 - s, o.y1 - s, o.y1),
    )
  }
  const area = faceArea(reveals)
  add({
    id: 'plaster.reveals',
    kind: 'plaster',
    layer: 'finishes',
    ru: 'Откосы и подоконники',
    en: 'Reveals and sills',
    material: 'cement-plaster',
    description:
      'Закрывают торцы кладки вокруг окон. Без откосов монтажная пена стареет от света и пропускает влагу.',
    geometry: reveals,
    addedBy: 'fin.plaster',
    takeoff: [
      byRate('cement-plaster', area, CONSUMPTION.cementPlasterPerM2Mm * s * 1000, 'Площадь откосов'),
      work('work-plaster', area, 'Σ длина откоса × глубина', { Площадь: [area, 'м²'] }),
    ],
    facts: { Глубина: `${n(d1 - d0, 3)} м` },
  })
}

function buildScreed(ctx: BuildContext): void {
  const { add, plan } = ctx
  for (const room of plan.rooms) {
    const parts = floorParts(ctx, room)
    const geometry: Primitive[] = parts.map((r) => slab(r, SIZE.floorInsulation, SCREED_TOP))
    // The corridor also gets the strips inside doorways, there the screed goes down to the slab.
    if (room.id === 'corridor') geometry.push(...doorwayParts(ctx).map((r) => slab(r, 0, SCREED_TOP)))
    const area = planArea(geometry)
    const volume = volumeOf(geometry)
    add({
      id: `screed.${room.id}`,
      kind: 'floor-layer',
      layer: 'finishes',
      ru: `Стяжка: ${room.name.ru.toLowerCase()}`,
      en: `Screed: ${room.name.en}`,
      material: 'cement-screed',
      description:
        'Закрывает трубы тёплого пола, раздаёт тепло и даёт ровное основание. Плитку и доски кладут только после сушки.',
      geometry,
      addedBy: 'fin.screed',
      takeoff: [
        material('cement-screed', volume, 'площадь × толщина', {
          Площадь: [area, 'м²'],
          Толщина: [volume / area, 'м'],
        }),
        work('work-screed', area, 'площадь пола', { Площадь: [area, 'м²'] }),
      ],
      facts: { Толщина: `${n((SCREED_TOP - SIZE.floorInsulation) * 1000, 0)} мм`, 'Объём труб': 'не вычтен' },
    })
  }
}

function buildWetRooms(ctx: BuildContext, layout: HouseLayout): void {
  const { add } = ctx
  const t = SIZE.plaster
  for (const bath of layout.baths) {
    const { room, tray } = bath
    const floor = floorParts(ctx, room).map((r) => slab(r, SCREED_TOP, SCREED_TOP + SEAL))
    const low = SCREED_TOP + 0.2
    const strip = roomFaces(ctx, room, { y0: SCREED_TOP + SEAL, y1: low, offset: t, thickness: SEAL })
    const shower = roomFaces(ctx, room, {
      y0: low,
      y1: 2.15,
      offset: t,
      thickness: SEAL,
      only: (s) =>
        s.side === 'north'
          ? [tray.x0, tray.x1]
          : s.side === (bath.dir === 1 ? 'west' : 'east')
            ? [tray.z0, tray.z1]
            : null,
    })
    const area = planArea(floor) + faceArea(strip) + faceArea(shower)
    const tape = 2 * (room.x1 - room.x0 + room.z1 - room.z0)
    add({
      id: `wet-seal.${room.id}`,
      kind: 'membrane',
      layer: 'waterproofing',
      ru: `Гидроизоляция: ${room.name.ru.toLowerCase()}`,
      en: `Wet room sealing: ${room.name.en}`,
      material: 'liquid-waterproofing',
      description:
        'Плитка и швы пропускают воду, держит её именно этот слой. Без него мокнут стяжка и стена соседней комнаты.',
      geometry: [...floor, ...strip, ...shower],
      addedBy: 'fin.wet-waterproof',
      takeoff: [
        byRate(
          'liquid-waterproofing',
          area,
          CONSUMPTION.liquidWaterproofingPerM2,
          'Площадь пола, низа стен и душа',
        ),
        material('sealing-tape', tape, 'периметр помещения', { Периметр: [tape, 'м'] }),
        work('work-waterproofing', area, 'пол + полоса 0,2 м + стены душа', {
          Пол: [planArea(floor), 'м²'],
          'Полоса внизу': [faceArea(strip), 'м²'],
          Душ: [faceArea(shower), 'м²'],
        }),
      ],
      facts: { Площадь: `${n(area, 1)} м²` },
    })
    const tiles = roomFaces(ctx, room, { y0: 0.15, y1: TILE_TOP, offset: t + SEAL, thickness: 0.013 })
    const tileArea = faceArea(tiles)
    add({
      id: `wall-tiles.${room.id}`,
      kind: 'tile',
      layer: 'finishes',
      ru: `Плитка на стенах: ${room.name.ru.toLowerCase()}`,
      en: `Wall tiles: ${room.name.en}`,
      material: 'ceramic-wall-tile',
      description:
        'Защищает стены от воды и легко моется. Клей наносят сплошь: над пустотой плитка трескается.',
      geometry: tiles,
      addedBy: 'fin.wall-tiles',
      takeoff: [
        material('ceramic-wall-tile', tileArea, 'площадь стен до 2,10 м − проёмы', {
          'Площадь без проёмов': [tileArea, 'м²'],
        }),
        byRate('tile-adhesive', tileArea, CONSUMPTION.tileAdhesivePerM2, 'Площадь плитки'),
        byRate('tile-grout', tileArea, CONSUMPTION.tileGroutPerM2, 'Площадь плитки'),
        work('work-tiling', tileArea, 'площадь стен до 2,10 м − проёмы', {
          'Площадь без проёмов': [tileArea, 'м²'],
        }),
      ],
      facts: { Высота: `${n(TILE_TOP - 0.15)} м от пола`, Площадь: `${n(tileArea, 1)} м²` },
    })
  }
}

function buildCeilings(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan, levels } = ctx
  const s = layout.stack
  const corner = rect(
    roomById(plan, 'bathroom-1').x0,
    roomById(plan, 'bathroom-1').z0,
    s.x + 0.12,
    s.z + 0.12,
  )
  for (const room of plan.rooms) {
    const geometry = floorParts(ctx, room).map((r) => slab(r, levels.ceiling, levels.ceiling + 0.0125))
    const area = planArea(geometry)
    const box1 = room.id === 'bathroom-1' ? shaftBox(corner, levels.ceiling) : []
    const extra = faceArea(box1)
    add({
      id: `ceiling.${room.id}`,
      kind: 'ceiling',
      layer: 'finishes',
      ru: `Потолок: ${room.name.ru.toLowerCase()}`,
      en: `Ceiling: ${room.name.en}`,
      material: 'gypsum-board',
      description:
        'Подвесной потолок прячет балки, кабели и трассы. Для ревизии вентиляторов и кранов оставляют лючки.',
      geometry: [...geometry, ...box1],
      addedBy: 'fin.ceilings',
      takeoff: pair(
        'gypsum-board',
        'work-ceiling',
        area + extra,
        extra ? 'площадь потолка + короб стояка' : 'площадь потолка',
        { Потолок: [area, 'м²'], ...(extra ? { 'Короб стояка': [extra, 'м²'] as [number, string] } : {}) },
      ),
      facts: { 'Высота помещения': `${n(levels.ceiling - levels.finishedFloor)} м` },
    })
  }
}

/** Gypsum casing of the drain stack in a room corner. */
function shaftBox(r: { u0: number; v0: number; u1: number; v1: number }, top: number): BoxPrimitive[] {
  const e = 0.03
  return [
    box(r.u1, 0.15, r.v0 + e, r.u1 + 0.0125, top, r.v1 + 0.0125),
    box(r.u0 + e, 0.15, r.v1, r.u1, top, r.v1 + 0.0125),
  ]
}

function buildPaint(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const top = levels.ceiling - 0.003
  for (const room of plan.rooms) {
    const y0 = room.wet ? TILE_TOP : 0.15
    const walls = roomFaces(ctx, room, { y0, y1: top, offset: SIZE.plaster, thickness: PAINT })
    const ceiling = floorParts(ctx, room).map((r) => slab(r, top + 0.0005, levels.ceiling))
    const area = faceArea(walls) + planArea(ceiling)
    add({
      id: `paint.${room.id}`,
      kind: 'paint',
      layer: 'finishes',
      ru: `Покраска: ${room.name.ru.toLowerCase()}`,
      en: `Paint: ${room.name.en}`,
      material: 'interior-paint',
      description:
        'Шпаклёвка убирает мелкие дефекты, краска защищает и даёт цвет. По сырой штукатурке она отслаивается.',
      geometry: [...walls, ...ceiling],
      addedBy: 'fin.paint',
      takeoff: [
        byRate('wall-putty', area, CONSUMPTION.wallPuttyPerM2, 'Площадь стен и потолка'),
        byRate('interior-paint', area, CONSUMPTION.paintPerM2, 'Площадь стен и потолка'),
        work('work-painting', area, 'стены без проёмов и плитки + потолок', {
          Стены: [faceArea(walls), 'м²'],
          Потолок: [planArea(ceiling), 'м²'],
        }),
      ],
      facts: { Площадь: `${n(area, 1)} м²`, Слоёв: '2' },
    })
  }
}

function buildFloors(ctx: BuildContext): void {
  const { add, plan, params } = ctx
  const grout: Primitive[] = []
  for (const room of plan.rooms) {
    const kind = FLOOR[room.wet ? 'porcelain-tile' : params.floorFinish]
    const y0 = SCREED_TOP + (room.wet ? SEAL : 0)
    const parts = floorParts(ctx, room)
    const geometry: Primitive[] = parts.map((r) => slab(r, y0, 0.15))
    if (room.id === 'corridor') geometry.push(...doorwayParts(ctx).map((r) => slab(r, SCREED_TOP, 0.15)))
    const area = planArea(geometry)
    const tiled = kind.id === 'porcelain-tile'
    const facts: Record<string, string> = { Материал: kind.ru, Площадь: `${n(area, 1)} м²` }
    if (tiled) {
      const s = params.tileSize
      const inner = grow(rect(room.x0, room.z0, room.x1, room.z1), -SIZE.plaster)
      const nx = piecesAlong(inner.u1 - inner.u0, s)
      const nz = piecesAlong(inner.v1 - inner.v0, s)
      const whole =
        Math.floor((inner.u1 - inner.u0) / s + 1e-9) * Math.floor((inner.v1 - inner.v0) / s + 1e-9)
      facts['Плитка'] = `${n(s)} × ${n(s)} м`
      facts['Плиток без повторного использования обрезков'] = `${nx * nz}, из них резаных ${nx * nz - whole}`
      const line = 0.0015
      for (let i = 1; i < nx; i++)
        grout.push(
          ...groutLines(parts, rect(inner.u0 + i * s - line, inner.v0, inner.u0 + i * s + line, inner.v1)),
        )
      for (let i = 1; i < nz; i++)
        grout.push(
          ...groutLines(parts, rect(inner.u0, inner.v0 + i * s - line, inner.u1, inner.v0 + i * s + line)),
        )
    }
    add({
      id: `floor.${room.id}`,
      kind: tiled ? 'tile' : 'floor-layer',
      layer: 'finishes',
      ru: `Чистовой пол: ${room.name.ru.toLowerCase()}`,
      en: `Floor finish: ${room.name.en}`,
      material: kind.id,
      description: kind.text,
      geometry,
      addedBy: 'fin.floors',
      takeoff: tiled
        ? [
            material('porcelain-tile', area, 'площадь пола', { Площадь: [area, 'м²'] }),
            byRate('tile-adhesive', area, CONSUMPTION.tileAdhesivePerM2, 'Площадь пола'),
            // Joint length per m2 is 2 / side: small tiles need more grout. The catalogue rate is for 0.6 m tiles.
            byRate('tile-grout', area, (CONSUMPTION.tileGroutPerM2 * 0.6) / params.tileSize, 'Площадь пола'),
            work('work-tiling', area, 'площадь пола', { Площадь: [area, 'м²'] }),
          ]
        : pair(kind.id, 'work-flooring', area, 'площадь пола', { Площадь: [area, 'м²'] }),
      facts,
    })
  }
  add({
    id: 'floor.grout',
    kind: 'tile',
    layer: 'finishes',
    ru: 'Швы напольной плитки',
    en: 'Floor tile joints',
    material: 'tile-grout',
    description:
      'Шов скрывает разницу размеров плиток и принимает небольшие движения пола. Укладка без шва приводит к сколам.',
    geometry: grout,
    addedBy: 'fin.floors',
    facts: { Ширина: '3 мм', Стоимость: 'затирка учтена вместе с плиткой' },
  })
}

/** Lines lie 0.5 mm above the tile, only where the floor is. */
function groutLines(parts: ReturnType<typeof subtract>, line: Parameters<typeof rectArea>[0]): Primitive[] {
  return parts.flatMap((p) => {
    const r = intersect(p, line)
    return r ? [slab(r, 0.15, 0.1505)] : []
  })
}
