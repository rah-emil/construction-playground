import type { DemoPart } from '@/domain/education'

const NOT_TO_SCALE = { 'На образце': 'толщина слоёв увеличена' }
const PLAIN_ROOF = { 'На образце': 'слои над плитой не нарисованы' }

/** Cards of the yard samples: what the body is, what it does and what it is made of. */
export const samples = {
  // Roof shapes
  walls: {
    name: { ru: 'Коробка дома', en: 'House body' },
    description: 'У трёх образцов она одинаковая, чтобы сравнивать только крыши.',
    material: { text: 'Не задан: для сравнения форм крыши он не важен.' },
  },
  flat: {
    name: { ru: 'Плоская крыша', en: 'Flat roof' },
    description:
      'Уклон есть, но глаз его почти не видит. Вода течёт медленно, поэтому нужен сплошной непромокаемый слой, а не чешуя из плиток. Зато на крыше удобно разместить бак и панели.',
    material: {
      text: 'Плита со слоями кровли. Здесь показана только форма, слои разобраны в следующем шаге.',
    },
  },
  mono: {
    name: { ru: 'Односкатная крыша', en: 'Mono-pitched roof' },
    description: 'Один наклон, и вся вода уходит в одну сторону. Она проста, но одна стена дома выше другой.',
    material: { text: 'На образце черепица. Её кладут внахлёст, и дождь быстро уходит по склону.' },
  },
  gable: {
    name: { ru: 'Двускатная крыша', en: 'Gable roof' },
    description:
      'Два склона встречаются наверху, на коньке. Под ними есть чердак, зато нужны стропила или наклонная плита.',
    material: { text: 'На образце черепица. Её кладут внахлёст, и дождь быстро уходит по склону.' },
  },
  // Build-ups
  slab: {
    name: { ru: 'Плита крыши', en: 'Roof slab' },
    description: 'Держит вес всех слоёв, людей и техники на крыше.',
    material: { id: 'ready-mix-concrete' },
    facts: { 'Внутри бетона': 'стальная арматура, на образце не нарисована' },
  },
  vapour: {
    name: { ru: 'Пароизоляция', en: 'Vapour control layer' },
    description:
      'Лежит с тёплой стороны утеплителя и не пускает к холодному ковру влажный воздух из комнат. Иначе под ковром может выпасть вода.',
    material: { id: 'vapour-barrier' },
    facts: NOT_TO_SCALE,
  },
  warmFoam: {
    name: { ru: 'Утеплитель под ковром', en: 'Insulation under the membrane' },
    description:
      'Замедляет нагрев плиты летом и потерю тепла зимой. Лежит в сухом месте: сверху его закрывает ковёр, снизу пароизоляция.',
    material: { id: 'xps' },
    facts: NOT_TO_SCALE,
  },
  warmSeal: {
    name: { ru: 'Ковёр поверх утеплителя', en: 'Membrane above the insulation' },
    description:
      'Сплошной слой, который держит дождь. В тёплой крыше он лежит высоко и получает солнце, если его не закрыть. Направлять горелку прямо на утеплитель нельзя, если он не испытан для этого: нужен защитный слой или система без огня.',
    material: { id: 'bitumen-membrane' },
    facts: NOT_TO_SCALE,
  },
  warmGravel: {
    name: { ru: 'Гравий на ковре', en: 'Gravel on the membrane' },
    description: 'Закрывает ковёр от солнца и шагов и прижимает слои. Его вес заранее учитывает конструктор.',
    material: { id: 'roof-gravel' },
    facts: NOT_TO_SCALE,
  },
  invertedSeal: {
    name: { ru: 'Ковёр под утеплителем', en: 'Membrane under the insulation' },
    description:
      'В инверсионной крыше лежит под утеплителем, прямо над плитой. Солнце до него не достаёт, и температура почти не скачет.',
    material: { id: 'bitumen-membrane' },
    facts: NOT_TO_SCALE,
  },
  invertedFoam: {
    name: { ru: 'Влагостойкий утеплитель', en: 'Moisture-resistant insulation' },
    description:
      'Лежит над ковром, и дождь проходит между его плитами. Поэтому материал должен быть рассчитан на воду. Часть тепла дождь всё равно уносит.',
    material: { id: 'xps' },
    facts: NOT_TO_SCALE,
  },
  invertedGravel: {
    name: { ru: 'Гравий на утеплителе', en: 'Gravel on the insulation' },
    description: 'Груз: без него плиты утеплителя могут всплыть в сильный дождь или их может поднять ветер.',
    material: { id: 'roof-gravel' },
    facts: NOT_TO_SCALE,
  },
  screed: {
    name: { ru: 'Стяжка', en: 'Screed' },
    description: 'Ею делают уклон к воронке. Тепло она почти не задерживает.',
    material: { id: 'cement-screed' },
    facts: { 'На образце': 'толщина увеличена, уклон не нарисован' },
  },
  bareSeal: {
    name: { ru: 'Ковёр без утеплителя', en: 'Membrane without insulation' },
    description:
      'От дождя такая крыша защищена, а от жары нет: солнце греет ковёр, и тепло идёт через стяжку в плиту.',
    material: { id: 'bitumen-membrane' },
    facts: NOT_TO_SCALE,
  },
  // Falls: how the screed gets its slope
  levelSlab: {
    name: { ru: 'Ровная плита', en: 'Level slab' },
    description:
      'Её залили горизонтально, поэтому потолок в комнатах ровный. Наклон появляется только в слое сверху.',
    material: { id: 'ready-mix-concrete' },
  },
  guides: {
    name: { ru: 'Маяки', en: 'Screed rails' },
    description: 'Направляющие поднимаются от воронки. По ним ведут правило, и раствор повторяет их наклон.',
    material: { text: 'Рейки или полосы раствора. Цвет на образце условный.' },
    facts: { 'На образце': 'высота увеличена в 5 раз, длина настоящая' },
  },
  freshScreed: {
    name: { ru: 'Раствор между маяками', en: 'Screed between the rails' },
    description:
      'Его уплотняют и срезают правилом вровень с маяками. У воронки слой тонкий, дальше от неё толще: так и получается уклон.',
    material: { id: 'cement-screed' },
    facts: { 'На образце': 'высота увеличена в 5 раз, дальняя часть ещё не уложена' },
  },
  rule: {
    name: { ru: 'Правило', en: 'Screeding rule' },
    description: 'Длинная ровная рейка. Едет по двум маякам и срезает лишний раствор.',
    material: { text: 'Не задан: важно, чтобы рейка была ровной.' },
  },
  // Falls: where the weight goes
  houseFrame: {
    name: { ru: 'Балки и колонны', en: 'Beams and columns' },
    description:
      'Принимают вес плиты и стяжки и передают его вниз, к фундаменту. Средним балкам достаётся больше: они собирают вес с обеих сторон.',
    material: { id: 'ready-mix-concrete' },
    copyOfHouse: true,
  },
  houseSlab: {
    name: { ru: 'Плита под стяжкой', en: 'Slab under the screed' },
    description: 'Её верх ровный, поэтому скошенный слой давит на неё только вниз и не толкает вбок.',
    material: { id: 'ready-mix-concrete' },
    copyOfHouse: true,
  },
  houseScreed: {
    name: { ru: 'Уклонная стяжка', en: 'Screed to falls' },
    description:
      'Чем дальше от воронки, тем толще и тяжелее. Её вес конструктор заранее закладывает в расчёт плиты и балок.',
    material: { id: 'cement-screed' },
    facts: { 'На схеме': 'толщина стяжки увеличена в 5 раз' },
    copyOfHouse: true,
  },
  // Outlet cut
  outletFoam: {
    name: { ru: 'Утеплитель с уклоном', en: 'Tapered insulation' },
    description:
      'Держит тепло и сам создаёт уклон: к воронке плиты тоньше. В нашем доме уклон делает стяжка.',
    material: { id: 'xps' },
    facts: { 'На образце': 'уклон сильно увеличен, пароизоляция не нарисована' },
  },
  outletSeal: {
    name: { ru: 'Ковёр, заведённый в воронку', en: 'Membrane taken into the outlet' },
    description:
      'Переходит через край чаши и спускается внутрь без разрыва. Вода попадает в трубу, а не под ковёр.',
    material: { id: 'bitumen-membrane' },
  },
  outletSealCut: {
    name: { ru: 'Ковёр у торчащего края', en: 'Membrane at a proud rim' },
    description:
      'Упирается в край воронки, который стоит выше него. Вода не может перелиться в трубу и остаётся лежать лужей.',
    material: { id: 'bitumen-membrane' },
  },
  bowl: {
    name: { ru: 'Воронка, край ниже ковра', en: 'Outlet with a low rim' },
    description: 'Собирает воду в самой низкой точке крыши. Её край ниже ковра, поэтому вода стекает вся.',
    material: { id: 'roof-drain' },
  },
  bowlProud: {
    name: { ru: 'Воронка, край выше ковра', en: 'Outlet with a proud rim' },
    description: 'Ошибка монтажа. Край торчит над ковром, и вокруг воронки стоит вода.',
    material: { id: 'roof-drain' },
  },
  // Overflow
  tub: {
    name: { ru: 'Плита и парапет', en: 'Slab and parapet' },
    description:
      'Вместе они похожи на ванну. Если воронка забита, парапет держит воду, и каждый её сантиметр добавляет 10 кг на квадратный метр.',
    material: { id: 'ready-mix-concrete' },
    facts: PLAIN_ROOF,
  },
  parapetClosed: {
    name: { ru: 'Парапет без слива', en: 'Parapet without an overflow' },
    description: 'Запасного выхода нет, поэтому вода поднимается до самого верха.',
    material: { id: 'ready-mix-concrete' },
    facts: PLAIN_ROOF,
  },
  parapetOpen: {
    name: { ru: 'Парапет с аварийным сливом', en: 'Parapet with an overflow' },
    description:
      'Отверстие стоит немного выше обычного стока. Вода уходит через него, а струя снаружи подсказывает: пора чистить воронку.',
    material: { id: 'ready-mix-concrete' },
    facts: PLAIN_ROOF,
  },
  leaves: {
    name: { ru: 'Листья в воронке', en: 'Leaves in the outlet' },
    description: 'Закрыли сток. То же сделает пакет или мячик, поэтому воронки регулярно чистят.',
    material: { text: 'Листья и мусор.' },
    facts: { 'На образце': 'сама воронка не нарисована' },
  },
  // Penetrations
  foam: {
    name: { ru: 'Утеплитель', en: 'Insulation' },
    description: 'Лежит под ковром. Если в ковре есть дыра, первым намокает именно он.',
    material: { id: 'xps' },
  },
  wholeSeal: {
    name: { ru: 'Целый ковёр', en: 'Intact membrane' },
    description: 'У трубы к нему присоединена манжета, а опоры рамы стоят сверху и его не протыкают.',
    material: { id: 'bitumen-membrane' },
  },
  piercedSeal: {
    name: { ru: 'Пробитый ковёр', en: 'Pierced membrane' },
    description: 'Три трубы вплотную и болты рамы прошли прямо через него. Каждое такое место может потечь.',
    material: { id: 'bitumen-membrane' },
  },
  pipe: {
    name: { ru: 'Труба сквозь крышу', en: 'Pipe through the roof' },
    description: 'Вокруг неё оставлено место, чтобы рука с роликом обошла трубу со всех сторон.',
    material: { text: 'Не задан: важно место вокруг трубы, а не её материал.' },
  },
  collar: {
    name: { ru: 'Манжета', en: 'Pipe collar' },
    description:
      'Готовая деталь вокруг трубы, её соединяют с ковром. Горка герметика её не заменит: он стареет раньше кровли и плохо переносит движение.',
    material: { text: 'Готовая деталь из той же системы, что и ковёр.' },
  },
  pads: {
    name: { ru: 'Опоры под рамой', en: 'Pads under the frame' },
    description:
      'Стоят на ковре и не протыкают его. Раму на них держит пригруз, на образце он не нарисован. Сколько его нужно, считает инженер: ветер поднимает панель, как парус.',
    material: { text: 'Не задан: его выбирают вместе с рамой.' },
  },
  frame: {
    name: { ru: 'Рама на опорах', en: 'Frame on pads' },
    description: 'Держит бак, панель или кондиционер. Болтов сквозь ковёр нет.',
    material: { text: 'Металл.' },
  },
  tightPipes: {
    name: { ru: 'Три трубы вплотную', en: 'Three pipes side by side' },
    description:
      'Между ними не пролезет рука с роликом, поэтому заделать ковёр вокруг каждой как следует нельзя.',
    material: { text: 'Не задан: важно место вокруг труб, а не их материал.' },
  },
  boltedFrame: {
    name: { ru: 'Рама на болтах', en: 'Bolted frame' },
    description:
      'Поставлена прямо на ковёр и прикручена сквозь него, а дыры ничем не заделаны. Так делать нельзя.',
    material: { text: 'Металл.' },
  },
  bolts: {
    name: { ru: 'Болты сквозь ковёр', en: 'Bolts through the membrane' },
    description: 'Каждый болт проделал в ковре дыру. Вдоль болта вода может попасть в утеплитель.',
    material: { text: 'Сталь. Красный цвет на образце отмечает ошибку.' },
  },
  // Leak
  leakSlab: {
    name: { ru: 'Плита со щелью', en: 'Slab with a gap' },
    description: 'Вода проходит вниз там, где нашла щель, а не там, где дыра в ковре.',
    material: { id: 'ready-mix-concrete' },
  },
  leakFilm: {
    name: { ru: 'Плёнка под утеплителем', en: 'Film under the insulation' },
    description: 'Это пароизоляция. Вода течёт по ней, пока не найдёт разрыв, поэтому пятно далеко от дыры.',
    material: { id: 'vapour-barrier' },
  },
  leakFoam: {
    name: { ru: 'Утеплитель над водой', en: 'Insulation above the water' },
    description: 'Под ним прошла вода. Намокший утеплитель меняют: под ковром он быстро не высохнет.',
    material: { id: 'xps' },
  },
  leakSeal: {
    name: { ru: 'Ковёр с дырой у края', en: 'Membrane with a hole at the edge' },
    description: 'Вода вошла здесь, у парапета. Края, трубы и углы подводят чаще, чем середина крыши.',
    material: { id: 'bitumen-membrane' },
  },
} satisfies Record<string, DemoPart>
