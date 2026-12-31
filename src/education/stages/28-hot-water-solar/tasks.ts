import type { StageTask, StageView } from '@/domain/education'
import { sunPosition } from '@/services/sun'

const RAD = Math.PI / 180
const LITRES = 150
const COLD = 15
const HOT = 60

const ROOF_VIEW: StageView = {
  at: { operation: 'solar.pv' },
  layers: ['solar', 'roof', 'slab', 'frame', 'walls', 'openings', 'foundation'],
  camera: { target: { x: 7.3, y: 3, z: 4.4 }, alpha: -1.2, beta: 0.85, radius: 20 },
}

/** Share of direct light a panel receives compared with one that faces the sun exactly. */
function share(month: number, tilt: number, turn: number): number {
  const altitude = sunPosition(month, 12).altitude * RAD
  return Math.max(
    0,
    Math.sin(altitude) * Math.cos(tilt * RAD) +
      Math.cos(altitude) * Math.sin(tilt * RAD) * Math.cos(turn * RAD),
  )
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'panel-angle',
    title: 'Поймайте и зимнее, и летнее солнце',
    intro:
      'Панель закрепят один раз и навсегда. Подберите наклон и сторону так, чтобы в полдень и в декабре, и в июне она получала не меньше 90 % возможного прямого света.',
    controls: [
      { id: 'tilt', label: 'Наклон', unit: '°', min: 0, max: 90, step: 5, initial: 10 },
      { id: 'turn', label: 'Отклонение от юга', unit: '°', min: 0, max: 180, step: 15, initial: 90 },
    ],
    compute: ({ tilt = 10, turn = 90 }) => {
      const winter = share(12, tilt, turn) * 100
      const summer = share(6, tilt, turn) * 100
      const solved = winter >= 90 && summer >= 90
      return {
        outputs: [
          {
            label: 'Солнце в декабре над горизонтом',
            value: sunPosition(12, 12).altitude,
            unit: '°',
            digits: 0,
            formula: 'полдень, широта Лимасола',
          },
          {
            label: 'Декабрь: доля прямого света',
            value: winter,
            unit: '%',
            digits: 0,
            formula: 'косинус угла между лучом и перпендикуляром к панели',
          },
          {
            label: 'Июнь: доля прямого света',
            value: summer,
            unit: '%',
            digits: 0,
            formula: 'то же для июня',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Угол близок к широте места: 35°. Это не случайность, а компромисс между низким и высоким солнцем.'
          : winter < 90 && summer < 90
            ? 'Теряете оба сезона. Сначала поверните панель к югу.'
            : winter < 90
              ? 'Летом хорошо, но зимний луч скользит. Поднимите панель круче.'
              : 'Зимой отлично, а летнее солнце стоит выше. Опустите панель.',
      }
    },
    view: {
      at: 'complete',
      layers: ['solar', 'roof', 'slab', 'frame', 'walls', 'openings', 'foundation'],
      camera: { target: { x: 7.5, y: 4.5, z: 2.5 }, alpha: -0.6, beta: 1.2, radius: 38 },
      overlays: ['sun-path'],
    },
    limits: 'Только прямой свет в полдень. Облака, рассеянный свет, утро, вечер, нагрев и тени не учтены.',
  },
  {
    type: 'calculation',
    id: 'heat-tank',
    title: 'Сколько энергии в баке?',
    intro:
      'Посчитайте, сколько киловатт-часов нужно, чтобы нагреть полный бак. Подсказка: энергия = литры × 4,19 × разница температур ÷ 3600.',
    givens: () => [
      { label: 'Объём воды', value: LITRES, unit: 'л' },
      { label: 'Холодная вода', value: COLD, unit: '°C' },
      { label: 'Нужно', value: HOT, unit: '°C' },
    ],
    answer: () => {
      const energy = (LITRES * 4.19 * (HOT - COLD)) / 3600
      return {
        value: energy,
        unit: 'кВт·ч',
        tolerance: 0.3,
        solution: `${LITRES} × 4,19 × (${HOT} − ${COLD}) ÷ 3600 = ${energy.toFixed(1).replace('.', ',')} кВт·ч. Столько же берёт чайник на 2 кВт почти за четыре часа. В солнечный день эту работу делает крыша.`,
      }
    },
    limits: 'Учебные 150 литров и 15 °C на входе. Потери бака и труб не учтены.',
  },
  {
    type: 'choice',
    id: 'how-many',
    title: 'Сколько панелей ставить?',
    intro:
      'По учебному условию 10 панелей примерно закрывают годовой расход дома. Договор — Net Billing: отданное в сеть стоит дешевле купленного. Семья хочет закрыть годовой расход и поменьше продавать задёшево. Что выбрать?',
    options: [
      {
        id: 'ten',
        label: '10 панелей и перенос стирки и охлаждения на день',
        verdict: 'good',
        explanation:
          'Это отвечает цели: выработка за год близка к расходу, а дневные дела съедают энергию сразу. Каждый такой киловатт-час заменяет покупной. Окупится ли это быстрее, чем 4 или 18 панелей, по этим данным не посчитать.',
        view: { ...ROOF_VIEW, params: { pvPanels: 10 } },
      },
      {
        id: 'full',
        label: '18 панелей, чтобы продавать излишек',
        verdict: 'acceptable',
        explanation:
          'Работать будет, но лишнее за год придётся продавать дешевле, чем вы покупаете. На крыше меньше проходов. Смысл появится, если планируете электромобиль.',
        view: { ...ROOF_VIEW, params: { pvPanels: 18 } },
      },
      {
        id: 'four',
        label: '4 панели: начнём с малого',
        verdict: 'acceptable',
        explanation:
          'Большую часть такой энергии дом может потратить сам, но годовой расход четыре панели не закроют. Быстрее ли они окупятся, неизвестно: проект и подъёмник стоят почти как для десяти. Нужны цены установки, расход по часам и условия оплаты излишка.',
        view: { ...ROOF_VIEW, params: { pvPanels: 4 } },
      },
    ],
    limits: 'Число 10 — учебное. Настоящее берут из счётов, расчёта теней и условий договора.',
  },
]
