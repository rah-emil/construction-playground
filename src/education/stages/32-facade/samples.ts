import type { DemoPart } from '@/domain/education'

const NOT_TO_SCALE = { 'На образце': 'толщина слоёв увеличена' }

/** Cards of the yard samples: what the body is, what it does and what it is made of. */
export const samples = {
  block: {
    name: { ru: 'Стена из блоков', en: 'Block wall' },
    description: 'Основа у всех трёх образцов одинаковая. Разница только в том, чем она закрыта снаружи.',
    material: { id: 'hollow-clay-block' },
  },
  render: {
    name: { ru: 'Штукатурка по блокам', en: 'Render on blocks' },
    description:
      'Выравнивает стену и защищает её от дождя. Утеплитель она не заменяет: тонкий минеральный слой тепло почти не задерживает.',
    material: { id: 'cement-plaster' },
    facts: NOT_TO_SCALE,
  },
  eticsFoam: {
    name: { ru: 'Утеплитель под штукатуркой', en: 'Insulation under render' },
    description:
      'Закрывает снаружи и кладку, и бетонный каркас. Его клеят к стене, а если требует система, ещё и крепят дюбелями. На образце пенопласт; в таких системах бывает и минеральная вата.',
    material: { id: 'eps' },
    facts: { 'На образце': 'толщина увеличена, клей и дюбели не нарисованы' },
  },
  mesh: {
    name: { ru: 'Сетка в клее', en: 'Mesh in the base coat' },
    description:
      'Тонкий слой клея с сеткой внутри. Он держит растяжение, когда фасад греется и остывает, и закрывает утеплитель.',
    material: { id: 'fibreglass-mesh' },
    facts: NOT_TO_SCALE,
  },
  finish: {
    name: { ru: 'Декоративный слой', en: 'Finishing render' },
    description:
      'Закрывает систему снаружи, даёт цвет и зерно. Его берут из той же системы, что клей, плиты и сетку.',
    material: { id: 'facade-render' },
    facts: NOT_TO_SCALE,
  },
  ventedFoam: {
    name: { ru: 'Утеплитель за облицовкой', en: 'Insulation behind cladding' },
    description:
      'Облицовка его не касается: между ними воздух. Дождь, прошедший через шов, стекает по этому зазору.',
    material: { text: 'Вид утеплителя на образце не задан. Его выбирают вместе с защитой от огня в зазоре.' },
    facts: NOT_TO_SCALE,
  },
  gap: {
    name: { ru: 'Воздушный зазор', en: 'Ventilated cavity' },
    description:
      'По нему вода стекает вниз, а воздух сушит стену. Огонь тоже может пойти по зазору, поэтому для него нужны отдельные решения.',
    material: { text: 'Воздух. Голубой цвет на образце условный.' },
    facts: NOT_TO_SCALE,
  },
  cladding: {
    name: { ru: 'Облицовка', en: 'Cladding' },
    description: 'Первой встречает дождь и солнце. Отдельную доску или плитку можно заменить.',
    material: { text: 'На образце доски. Бывает и плитка.' },
    facts: { 'На образце': 'рейки или металл, на которых она держится, не нарисованы' },
  },
  board: {
    name: { ru: 'Плита утеплителя, вид сзади', en: 'Insulation board, back side' },
    description:
      'Этой стороной плиту прижимают к стене. От того, как нанесён клей, зависит, будут ли двигаться края.',
    material: { id: 'eps' },
    facts: { Размер: 'увеличен в 2,5 раза' },
  },
  rim: {
    name: { ru: 'Клей рамкой и точками', en: 'Adhesive rim and dabs' },
    description: 'Рамка не пускает воздух за плиту и держит кромку, точки поддерживают середину.',
    material: { id: 'etics-adhesive' },
  },
  dots: {
    name: { ru: 'Клей только точками', en: 'Adhesive dabs only' },
    description:
      'Ошибка: края плиты двигаются, а за ней ходит воздух. Потом на фасаде может проступить рисунок квадратов.',
    material: { id: 'etics-adhesive' },
  },
  dark: {
    name: { ru: 'Тёмная штукатурка', en: 'Dark render' },
    description:
      'Поглощает больше солнца и сильно греется, а дождь резко её охлаждает. Тонкий слой то удлиняется, то сжимается, поэтому производитель ограничивает самые тёмные цвета.',
    material: { id: 'facade-render' },
  },
  light: {
    name: { ru: 'Светлая штукатурка', en: 'Light render' },
    description: 'Отражает больше солнца и меньше греется. Зато на ней заметнее пыль и потёки.',
    material: { id: 'facade-render' },
  },
} satisfies Record<string, DemoPart>
