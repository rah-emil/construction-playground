import type { DemoPart } from '@/domain/education'

/** Cards of the yard samples: what the body is, what it does and what it is made of. */
export const samples = {
  clay: {
    name: { ru: 'Керамический блок', en: 'Hollow clay block' },
    description:
      'Сквозные каналы экономят вес. Тяжёлую вещь в пустоту не повесишь: нужны специальные анкеры или заранее залитые места. Из таких блоков сложены стены нашего дома в исходном варианте.',
    material: { id: 'hollow-clay-block' },
  },
  aac: {
    name: { ru: 'Газобетонный блок', en: 'AAC block' },
    description:
      'Крупных пустот нет: воздух сидит в мелких пузырьках, на образце они не нарисованы. Тепло такой блок проводит хуже двух соседних, но впитывает воду. Его хранят под плёнкой и защищают снаружи.',
    material: { id: 'aac-block' },
  },
  concrete: {
    name: { ru: 'Бетонный блок', en: 'Concrete block' },
    description:
      'Тяжёлый и прочный. Масса помогает против шума, но тепло он проводит лучше двух соседних, поэтому без утеплителя в доме будет жарко.',
    material: { id: 'concrete-block' },
  },
  goodBond: {
    name: { ru: 'Кладка с перевязкой', en: 'Bonded masonry' },
    description:
      'Вертикальные швы соседних рядов сдвинуты. Нагрузка расходится на соседние блоки, а трещине приходится идти ступенями.',
    material: { id: 'hollow-clay-block' },
    facts: { 'На образце': 'раствор не нарисован, на его месте видны зазоры' },
  },
  badBond: {
    name: { ru: 'Кладка без перевязки', en: 'Stacked masonry without bond' },
    description:
      'Так класть нельзя. Вертикальные швы стоят один над другим, и трещина получает прямую дорогу сверху вниз.',
    material: { id: 'hollow-clay-block' },
    facts: { 'На образце': 'раствор не нарисован, на его месте видны зазоры' },
  },
  frame: {
    name: { ru: 'Колонны и балка', en: 'Columns and beam' },
    description:
      'Железобетонный каркас держит крышу. При землетрясении он хочет наклониться, как рамка картины, и стена внутри начинает ему мешать.',
    material: { id: 'ready-mix-concrete' },
    facts: { 'Внутри бетона': 'стальная арматура, на образце не нарисована' },
  },
  fullWall: {
    name: { ru: 'Стена на всю высоту', en: 'Full-height infill' },
    description:
      'При толчке упирается в каркас наискосок, как подкос, и делает этаж жёстче. Это может помочь, а может собрать лишнюю силу в неудачном месте. Поэтому о такой стене должен знать конструктор.',
    material: { id: 'hollow-clay-block' },
  },
  shortWall: {
    name: { ru: 'Стена до середины', en: 'Partial-height infill' },
    description:
      'Зажимает низ колонн. Свободным остаётся только короткий верх: он намного жёстче и притягивает к себе больше силы. Там часто появляются косые трещины.',
    material: { id: 'hollow-clay-block' },
  },
} satisfies Record<string, DemoPart>
