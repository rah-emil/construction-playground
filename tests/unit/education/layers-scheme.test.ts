import { describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import type { OverlayItem } from '@/domain/education'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'
import theory from '@/education/stages/02-building-physics/theory.md?raw'
import { overlays } from '@/education/stages/02-building-physics/scene'

const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
const labels = (stack: string, params = DEFAULT_PARAMS) => {
  const model = generateBuilding(params, environment)
  const items: OverlayItem[] = overlays({ model, environment }).find(({ id }) => id === 'layers')!.items
  return items.filter((item) => item.id.startsWith(`${stack}-`) && item.part).map((item) => item.label)
}

describe('layers of the floor and the roof', () => {
  it('follow the house from bottom to top', () => {
    expect(labels('floor')).toEqual([
      '1. Щебень, 200 мм',
      '2. Подготовка, 80 мм',
      '3. Мембрана',
      '4. Плита, 250 мм',
      '5. Утеплитель EPS, 60 мм',
      '6. Плёнка',
      '7. Стяжка с трубами, 75 мм',
      '8. Гидроизоляция санузла',
      '9. Плитка, 13 мм',
    ])
    expect(labels('roof')).toEqual([
      '1. Плита, 200 мм',
      '2. Стяжка с уклоном',
      '3. Пароизоляция',
      '4. Утеплитель XPS, 100 мм',
      '5. Ковёр, 10 мм',
      '6. Гравий, 50 мм',
    ])
  })

  it('has as many rows in the lesson tables as layers in the scheme, and every card says it is a part of the house', () => {
    const lesson = theory.split('<!-- step: layers -->')[1]!.split('<!-- step:')[0]!
    const rows = (title: string) =>
      lesson
        .split(`### ${title}`)[1]!
        .split('###')[0]!
        .match(/^\| \d+\. /gm)
    expect(rows('Пол, снизу вверх')).toHaveLength(labels('floor').length)
    expect(rows('Крыша, снизу вверх')).toHaveLength(labels('roof').length)
    const model = generateBuilding(DEFAULT_PARAMS, environment)
    const items = overlays({ model, environment }).find(({ id }) => id === 'layers')!.items
    for (const { part } of items) if (part) expect(part.copyOfHouse, part.name.ru).toBe(true)
  })

  it('skip a layer that the house does not have', () => {
    expect(labels('roof', { ...DEFAULT_PARAMS, roofInsulationThickness: 0 })).toHaveLength(5)
  })

  it('count the separating film under the screed in the estimate', () => {
    const model = generateBuilding(DEFAULT_PARAMS, environment)
    const lines = model.elements.find(({ id }) => id === 'heating.insulation')!.takeoff
    const quantity = (id: string) => lines.find((line) => line.itemId === id)?.quantity
    expect(quantity('pe-membrane')).toBeGreaterThan(80)
    expect(quantity('pe-membrane')).toBeCloseTo(quantity('work-insulation')!, 6)
  })
})
