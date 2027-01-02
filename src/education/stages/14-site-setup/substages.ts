import type { Substage } from '@/domain/education'

/** Plan view of the whole plot, north at the top. */
const PLAN_CAMERA = { target: { x: 6.5, y: 0, z: 4 }, alpha: -Math.PI / 2, beta: 0.12, radius: 49 }

export const substages: Substage[] = [
  {
    id: 'look-first',
    title: 'Осмотр до первой машины',
    purpose: 'Узнать, что скрыто под травой и что нельзя повредить.',
    inputs: ['Границы участка вынесены геодезистом', 'Планы подземных сетей от их владельцев'],
    materials: [],
    tools: ['tape-measure', 'gnss-receiver'],
    equipment: ['Трассоискатель', 'Изолированный ручной инструмент для шурфов'],
    people: ['Прораб', 'Специалист по поиску сетей', 'Подготовленный работник для шурфов', 'Собственник'],
    visualChange: 'На диком участке отмечены место дома, возможный кабель, шурф, дерево и сток дождя.',
    doneWhen: [
      'Трассы сетей найдены прибором и подтверждены шурфами',
      'Состояние участка, дороги и соседних заборов снято на фото',
      'Решено, какие деревья остаются',
    ],
    commonMistakes: [
      {
        mistake: 'Поверить плану сетей и копать рядом с линией экскаватором',
        consequence:
          'План показывает место приблизительно. Ковш рвёт кабель, машинист в опасности, соседи без света.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'site', 'electrical'],
      camera: { target: { x: 7.5, y: -0.5, z: 5 }, alpha: -1.05, beta: 0.82, radius: 40 },
      overlays: ['before-start'],
    },
  },
  {
    id: 'fence',
    title: 'Ограждение и два входа',
    purpose: 'Не пустить посторонних и развести людей с машинами.',
    inputs: ['Граница вынесена геодезистом', 'Согласованный въезд с дороги'],
    materials: ['temporary-fence'],
    tools: ['tape-measure', 'string-line'],
    equipment: ['Щит с данными о стройке'],
    people: ['Монтажники', 'Прораб'],
    visualChange: 'По границе встал сетчатый забор. С севера видны ворота для машин и отдельная калитка.',
    doneWhen: [
      'Забор сплошной и не качается',
      'Ворота запираются',
      'Пешеход не пересекает путь машины у входа',
      'Щит с именами ответственных виден с улицы',
    ],
    commonMistakes: [
      {
        mistake: 'Сделать одни ворота для всех',
        consequence: 'Рабочий идёт за сдающим назад грузовиком, водитель его не видит.',
      },
    ],
    operations: ['site.fence'],
    view: {
      at: { operation: 'site.fence' },
      layers: ['terrain', 'site', 'electrical'],
      highlight: ['site.gate'],
      camera: { target: { x: 7.5, y: 0.8, z: 18 }, alpha: 1.85, beta: 1.15, radius: 19 },
      overlays: ['two-entrances'],
    },
  },
  {
    id: 'clear',
    title: 'Расчистка рабочей зоны',
    purpose: 'Убрать растения и мусор там, где будет дом, и сохранить почву там, где будет сад.',
    inputs: ['Сети найдены', 'Сохраняемые деревья огорожены'],
    materials: [],
    tools: ['excavator', 'dump-truck'],
    equipment: ['eq-excavator', 'eq-truck', 'Кусторез'],
    people: ['Машинист', 'Разнорабочие', 'Прораб'],
    visualChange: 'Кустарник исчез. Оранжевым показана рабочая зона, зелёным — почва, которую не трогают.',
    doneWhen: ['Корни в пятне дома удалены', 'Мусор вывезен', 'Граница зоны техники обозначена'],
    commonMistakes: [
      {
        mistake: 'Засыпать пни и ветки землёй на месте',
        consequence: 'Они сгниют, появятся пустоты, и дорожка или плита над ними просядет.',
      },
      {
        mistake: 'Ездить техникой по всему участку',
        consequence: 'Почва уплотняется, вода перестаёт впитываться, саду потом нужен завоз новой земли.',
      },
    ],
    operations: ['site.clear'],
    view: {
      at: { operation: 'site.clear' },
      layers: ['terrain', 'site', 'electrical'],
      camera: { target: { x: 7.5, y: -0.4, z: 4 }, alpha: -1.9, beta: 0.7, radius: 40 },
      overlays: ['clear-zones'],
    },
  },
  {
    id: 'layout',
    title: 'План площадки',
    purpose: 'Назначить место каждой вещи до того, как её привезут.',
    inputs: ['Пятно дома и котлована', 'Размеры машин', 'График поставок'],
    materials: [],
    tools: ['tape-measure'],
    equipment: ['Распечатанный план площадки'],
    people: ['Прораб', 'Координатор безопасности', 'Поставщик бетона'],
    visualChange: 'Вид сверху: путь машин, разгрузка, склад, отвал и полоса, куда нельзя ставить груз.',
    doneWhen: [
      'Миксер доезжает до места разгрузки и уезжает без опасных манёвров',
      'Склад не мешает котловану и проезду',
      'План видели все подрядчики',
    ],
    commonMistakes: [
      {
        mistake: 'Выгружать «где свободно»',
        consequence:
          'Через неделю поддоны стоят на месте траншеи, их переставляют краном за отдельные деньги.',
      },
    ],
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site', 'electrical'],
      camera: PLAN_CAMERA,
      overlays: ['logistics'],
    },
  },
  {
    id: 'facilities',
    title: 'Бытовка, склад, туалет',
    purpose: 'Дать людям тень, воду и чистое место, а материалам — сухое.',
    inputs: ['Ровные площадки вдоль забора', 'Подъезд для манипулятора'],
    materials: [],
    tools: ['mobile-crane', 'spirit-level'],
    equipment: ['eq-crane', 'Бытовка', 'Контейнер', 'Туалетная кабина'],
    people: ['Крановщик', 'Стропальщик', 'Прораб'],
    visualChange: 'Вдоль восточной границы появились бытовка, складской контейнер и туалет.',
    doneWhen: [
      'Модули стоят по уровню на подкладках',
      'В бытовке лежит актуальный комплект чертежей',
      'Есть где вымыть руки и глаза',
    ],
    commonMistakes: [
      {
        mistake: 'Сложить мешки цемента под плёнкой прямо на земле',
        consequence: 'Влага идёт снизу, цемент схватывается комками, мешки выбрасывают.',
      },
    ],
    operations: ['site.facilities'],
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site', 'electrical'],
      highlight: ['site.cabin', 'site.store', 'site.toilet'],
      camera: { target: { x: 20.4, y: 0.9, z: 8.5 }, alpha: -2.75, beta: 1.15, radius: 22 },
      overlays: ['facility-names'],
    },
  },
  {
    id: 'power-water',
    title: 'Временные щит и вода',
    purpose: 'Запитать инструмент безопасно и иметь воду к первому бетону.',
    inputs: ['Согласованное временное подключение', 'Лицензированный электрик'],
    materials: [],
    tools: ['multimeter', 'insulation-tester'],
    equipment: ['Временный щит', 'Бак для воды'],
    people: ['Лицензированный электрик', 'Ответственный за ежедневную проверку'],
    visualChange: 'У северной границы стоят столб со щитом и бак, кабель к бытовке поднят над землёй.',
    doneWhen: [
      'Щит принят и заперт',
      'УЗО проверяют каждый день, есть запись',
      'Кабели не лежат в лужах и под колёсами',
    ],
    commonMistakes: [
      {
        mistake: 'Бросить удлинитель через проезд',
        consequence: 'Колесо повреждает изоляцию, корпус инструмента оказывается под напряжением.',
      },
    ],
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site', 'electrical'],
      highlight: ['site.power-water'],
      camera: { target: { x: 17.2, y: 1.5, z: 17.3 }, alpha: -2.1, beta: 1.2, radius: 8 },
      overlays: ['temporary-supply'],
    },
  },
  {
    id: 'daily-safety',
    title: 'Безопасность каждый день',
    purpose: 'Увидеть опасные места до того, как на них кто-то наткнётся.',
    inputs: ['План безопасности', 'Назначенный координатор стройки'],
    materials: [],
    tools: ['hard-hat'],
    equipment: ['Аптечка', 'Огнетушитель', 'Барьеры у выемки'],
    people: ['Координатор безопасности', 'Прораб', 'Все работники'],
    visualChange: 'Показаны барьер вокруг будущего котлована, пеший путь, место сбора и тень.',
    doneWhen: [
      'Каждый новый человек прошёл инструктаж',
      'Барьеры и проходы осмотрены утром',
      'Летом есть тень, вода и перерывы',
    ],
    commonMistakes: [
      {
        mistake: 'Считать, что план безопасности — бумага для инспекции',
        consequence: 'Подрядчики не знают о работах друг друга: один открыл проём, другой в него шагнул.',
      },
    ],
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site', 'electrical'],
      camera: { target: { x: 9.5, y: 0, z: 7 }, alpha: -0.35, beta: 0.9, radius: 34 },
      overlays: ['daily-hazards'],
    },
  },
]
