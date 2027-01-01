import { defineStage } from '@/education/defineStage'
import { overlays } from './scene'
import { substages } from './substages'
import { tasks } from './tasks'

export default defineStage({
  id: '24-windows-airtightness',
  view: {
    at: { operation: 'windows.sealing' },
    layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls', 'openings', 'roof'],
    highlight: ['window.*', 'door.entrance'],
    camera: { target: { x: 7.5, y: 1.6, z: 3 }, alpha: -1.95, beta: 1.2, radius: 25 },
  },
  substages,
  overlays,
  tasks,
  quality: [
    {
      what: 'Положение и крепление рамы',
      why: 'Стекло тяжёлое, створка постоянно двигается.',
      defects: ['Рама висит на пене', 'Перекос', 'Крепёж попал в пустоту блока'],
      consequences: 'Створка трёт, шов рвётся, окно может сместиться от ветра.',
      professional: 'Монтажник и прораб по инструкции системы',
    },
    {
      what: 'Поддон и порог до закрытия',
      why: 'Нижний угол получает больше всего воды.',
      defects: ['Нет подъёма сзади', 'Дыра в углу', 'Выход воды заклеен'],
      consequences: 'Мокрая стена под окном, испорченный пол.',
      professional: 'Технадзор, пробный полив и фотографии',
    },
    {
      what: 'Непрерывность внутреннего шва',
      why: 'Герметичность решает самый слабый участок.',
      defects: ['Лента не приклеилась к пыли', 'Пропущен низ', 'Нет слоя за коробом ставни'],
      consequences: 'Сквозняк, пыль, шум и конденсат в шве.',
      professional: 'Специалист по испытанию герметичности',
    },
  ],
  economics: {
    drivers: [
      'Площадь и число открывающихся частей',
      'Профиль с термовставкой и тип стекла',
      'Размер одной створки и способ доставки',
      'Наружная тень',
      'Нестандартные цвета и формы',
    ],
    alternatives: [
      'Глухая часть вместо створки там, где проветривание и мытьё возможны иначе',
      'Навес или ставни вместо очень тёмного стекла',
    ],
    extraCosts: [
      'Замер, вынос старых проёмов и подъём',
      'Ленты, поддоны и пороги',
      'Испытание вентилятором до чистовой отделки',
      'Защита стекла на время стройки',
    ],
  },
  keyClaims: [
    {
      text: 'U описывает потерю тепла окном, а солнечный фактор долю солнечного тепла, которая проходит внутрь.',
      kind: 'physics',
      referenceIds: ['energy-star-ratings'],
    },
    {
      text: 'Наружная тень работает лучше внутренней: солнце останавливают до стекла.',
      kind: 'physics',
      referenceIds: ['level-shading'],
    },
    {
      text: 'Шов окна делят на три слоя, внутренний должен быть плотнее наружного.',
      kind: 'manufacturer',
      referenceIds: ['illbruck-i3'],
    },
    {
      text: 'Воздушный барьер полезен, только если он непрерывен.',
      kind: 'physics',
      referenceIds: ['bsc-air-barriers', 'basc-air-barrier'],
    },
    {
      text: 'Поток 500 Вт/м² и расход вентилятора 1200 м³/ч в заданиях учебные.',
      kind: 'demo-assumption',
      referenceIds: [],
    },
  ],
})
