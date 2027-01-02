import type { DemoPart } from '@/domain/education'

const NOT_TO_SCALE = { 'На образце': 'толщина слоёв увеличена' }

/** Cards of the yard samples: what the body is, what it does and what it is made of. */
export const samples = {
  soil: {
    name: { ru: 'Грунт', en: 'Soil' },
    description:
      'Держит всё, что лежит выше. Сначала снимают мягкий плодородный слой, потом основание уплотняют.',
    material: { text: 'Земля участка без плодородного слоя.' },
  },
  geotextile: {
    name: { ru: 'Геотекстиль', en: 'Geotextile' },
    description: 'Отделяет щебень от земли: камни не тонут в грунте. Воду полотно пропускает.',
    material: { id: 'geotextile' },
    facts: NOT_TO_SCALE,
  },
  stones: {
    name: { ru: 'Щебень под дорожкой', en: 'Crushed stone under a path' },
    description:
      'Уплотнённое основание. Человек и тележка давят несильно, поэтому слой здесь тоньше, чем под машиной.',
    material: { id: 'crushed-stone' },
    facts: NOT_TO_SCALE,
  },
  thickStones: {
    name: { ru: 'Щебень под парковкой', en: 'Crushed stone under parking' },
    description:
      'Колесо давит в одном месте, и толстый слой раздаёт этот вес на большую площадь грунта. Насыпают и уплотняют его частями.',
    material: { id: 'crushed-stone' },
    facts: NOT_TO_SCALE,
  },
  sand: {
    name: { ru: 'Песок', en: 'Sand' },
    description:
      'Тонкая ровная постель под плитку. Ямы песком не исправляют: толстый слой расползается под ногой.',
    material: { id: 'sand' },
    facts: NOT_TO_SCALE,
  },
  paver: {
    name: { ru: 'Плитка дорожки', en: 'Path pavers' },
    description:
      'По ней ходят. Просевшее место можно разобрать и переложить. Края держит бордюр, на образце он не нарисован.',
    material: { id: 'concrete-paver' },
    facts: NOT_TO_SCALE,
  },
  thickPaver: {
    name: { ru: 'Толстая плитка', en: 'Thick pavers' },
    description:
      'Лежит под колёсами. Одной толстой плитки мало: машину держит прежде всего основание под ней.',
    material: { id: 'concrete-paver' },
    facts: NOT_TO_SCALE,
  },
  soilDry: {
    name: { ru: 'Грунт под бетоном', en: 'Soil under concrete' },
    description: 'Дождь до него почти не доходит: сплошной бетон уводит воду в сторону.',
    material: { text: 'Земля участка.' },
  },
  concrete: {
    name: { ru: 'Сплошной бетон', en: 'Solid concrete' },
    description:
      'Его проще мыть, но в ливень вода бежит по нему, как маленькая река, и её нужно куда-то отвести.',
    material: { id: 'ready-mix-concrete' },
    facts: { 'На образце': 'основание под бетоном не нарисовано' },
  },
  soilWet: {
    name: { ru: 'Грунт, который принимает воду', en: 'Soil that takes the water' },
    description:
      'Вода медленно уходит в него из щебня. Примет ли он её, зависит от участка. Рядом с фундаментом такое решение проверяют отдельно.',
    material: { text: 'Земля участка.' },
  },
  bed: {
    name: { ru: 'Щебень, который держит воду', en: 'Stone layer that stores water' },
    description:
      'Нужен чистый щебень без мелочи: между камнями остаются пустоты. Дождь собирается в них и потом медленно уходит в грунт.',
    material: { id: 'crushed-stone' },
  },
  openPaver: {
    name: { ru: 'Плитка с открытыми швами', en: 'Pavers with open joints' },
    description: 'Пропускает дождь вниз через швы. Их нужно чистить, иначе они забиваются.',
    material: { id: 'concrete-paver' },
    facts: { 'На образце': 'тонкий слой мелкого щебня под плиткой не нарисован' },
  },
} satisfies Record<string, DemoPart>
