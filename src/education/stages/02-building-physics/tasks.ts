import type { StageTask, StageView } from '@/domain/education'
import { formatNumber } from '@/utils/units'
import { CUT_Y } from './cuts'
import { dewPoint, INDOOR, temperatures, wallLayers } from './physics'

const CORNER: StageView = {
  at: 'complete',
  layers: ['frame', 'walls', 'openings', 'insulation', 'finishes', 'facade'],
  section: { axis: 'y', position: CUT_Y },
  camera: {
    target: { x: 5.25, y: CUT_Y - 0.1, z: 0.25 },
    alpha: Math.PI / 2 - 0.25,
    beta: 0.75,
    radius: 2.6,
  },
}
const BARE = { facade: 'plain-render', wallInsulationThickness: 0 } as const
/** Goals of the first task. Invented for teaching. */
const U_GOAL = 0.6
const MARGIN = 3
/** Ends of the sliders. The hint must know them: it may not send the learner past the end. */
const MAX_THICKNESS = 15
const MIN_HUMIDITY = 40
/** Indoor humidity should stay below this, %: advice of the EPA. */
const DAMP = 60

const degrees = (value: number) => `${formatNumber(value, 1)} °C`

/** What is wrong with the settings of the first task and which control can really fix it. */
function cornerFeedback(state: {
  u: number
  surface: number
  /** Surface of the column with the slider of the insulation at its end. */
  warmest: number
  dew: number
  humidity: number
}): string {
  const { u, surface, warmest, dew, humidity } = state
  const needed = dew + MARGIN
  if (surface >= needed) {
    if (u > U_GOAL)
      return `Угол сухой, но стена теряет много тепла: U = ${formatNumber(u, 2)}, а нужно не больше ${formatNumber(U_GOAL, 1)}. Добавьте утеплителя.`
    return humidity >= DAMP
      ? `Колонна теплее точки росы с запасом, и стена держит тепло. Но ${humidity} % — всё ещё многовато: дома советуют держать ниже ${DAMP} %. Уменьшите влажность, и запас вырастет.`
      : 'Колонна теплее точки росы с запасом, и стена держит тепло. Попробуйте поднять влажность до 85 %: та же стена перестанет проходить, и никакой утеплитель это не исправит.'
  }
  const now =
    degrees(surface) === degrees(dew)
      ? 'Колонна остыла до точки росы, на ней может оседать вода.'
      : surface < dew
        ? 'Колонна холоднее точки росы, на ней оседает вода.'
        : 'Пока сухо, но запас мал: если в комнате станет влажнее, могут появиться капли.'
  const goal = `Точка росы ${degrees(dew)}, с запасом в ${MARGIN} градуса колонне нужно ${degrees(needed)}`
  /** Two equal rounded numbers would look like a reached goal. */
  const isShort = (value: number) => degrees(value) !== degrees(needed)
  const dryingIsEnough = u <= U_GOAL && surface >= dewPoint(INDOOR.temperature, MIN_HUMIDITY) + MARGIN
  const drier = `Уменьшите влажность, начните с ${DAMP - 5} %${dryingIsEnough ? '' : ', и добавьте утеплителя'}. В жизни влажность снижают вытяжкой и проветриванием, когда на улице суше.`
  if (needed >= INDOOR.temperature) {
    const cause = dryingIsEnough
      ? 'Причина во влажности'
      : 'Мешают сразу две вещи: стена слабо утеплена, а воздух слишком влажный'
    return `${now} ${cause}. При ${humidity} % одним утеплителем не обойтись, хоть ${MAX_THICKNESS} см, хоть метр. ${goal}, а в самой комнате только ${INDOOR.temperature} °C. Стена не станет теплее комнаты. ${drier}`
  }
  if (warmest < needed)
    return `${now} ${goal}. Даже ${MAX_THICKNESS} см утеплителя, а это конец ползунка, ${isShort(warmest) ? `дадут только ${degrees(warmest)}` : 'не хватит: недостаёт меньше десятой доли градуса'}. ${drier}`
  const gap = isShort(surface)
    ? `, а сейчас на ней ${degrees(surface)}`
    : '. Не хватает меньше десятой доли градуса'
  return `${now} ${goal}${gap}. Добавьте утеплителя${dryingIsEnough ? ' или уменьшите влажность' : ': одной влажностью тут не обойтись'}.`
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'dry-corner',
    title: 'Сделайте угол сухим',
    intro:
      'Внутри 20 °C. Подберите утеплитель и влажность так, чтобы стена пропускала не больше 0,6 Вт/м²К, а поверхность бетонной колонны была хотя бы на 3 градуса теплее точки росы.',
    controls: [
      {
        id: 'thickness',
        label: 'Утеплитель',
        unit: 'см',
        min: 0,
        max: MAX_THICKNESS,
        step: 1,
        initial: 0,
        hint: `Ползунок кончается на ${MAX_THICKNESS} см. Это граница задания, а не правило стройки. От влажности она не зависит.`,
      },
      {
        id: 'humidity',
        label: 'Влажность в комнате',
        unit: '%',
        min: MIN_HUMIDITY,
        max: 85,
        step: 5,
        initial: 75,
        hint: `В США советуют держать дома ниже ${DAMP} %, это не норма Кипра. После душа бывает больше: это не страшно, если комнату сразу проветрить и всё быстро высохнет.`,
      },
      { id: 'outside', label: 'На улице', unit: '°C', min: -10, max: 10, step: 1, initial: 3 },
    ],
    compute: ({ thickness = 0, humidity = 75, outside = 3 }, { model }) => {
      const params = { ...model.params, facade: 'etics' as const }
      const at = (centimetres: number, core: 'masonry' | 'column') =>
        temperatures(
          wallLayers({ ...params, wallInsulationThickness: centimetres / 100 }, core),
          INDOOR.temperature,
          outside,
        )
      const { u } = at(thickness, 'masonry')
      const surface = at(thickness, 'column').borders[0]!
      const warmest = at(MAX_THICKNESS, 'column').borders[0]!
      const dew = dewPoint(INDOOR.temperature, humidity)
      return {
        outputs: [
          {
            label: 'U стены',
            value: u,
            unit: 'Вт/м²К',
            digits: 2,
            formula: '1 ÷ (0,13 + Σ толщина/λ + 0,04)',
          },
          {
            label: 'Поверхность колонны',
            value: surface,
            unit: '°C',
            digits: 1,
            formula: '20 − U колонны × (20 − улица) × 0,13',
          },
          {
            label: 'Точка росы',
            value: dew,
            unit: '°C',
            digits: 1,
            formula: 'формула Магнуса для 20 °C и влажности',
          },
        ],
        solved: surface >= dew + MARGIN && u <= U_GOAL,
        feedback: cornerFeedback({ u, surface, warmest, dew, humidity }),
      }
    },
    toParams: ({ thickness = 0 }) => ({ facade: 'etics', wallInsulationThickness: thickness / 100 }),
    view: CORNER,
    limits:
      'Расчёт одномерный и для постоянной погоды. В настоящем углу холоднее, а тонкие слои штукатурки не учтены. Цели 0,6 и 3 градуса — учебные, это не норма.',
  },
  {
    type: 'calculation',
    id: 'wall-loss',
    title: 'Сколько тепла уходит через стены?',
    intro:
      'Внутри на 15 градусов теплее, чем снаружи. Найдите тепловой поток через все наружные стены без окон: U × площадь × разница температур. Ответ в ваттах.',
    givens: ({ model }) => [
      {
        label: 'U стены',
        value: Number(temperatures(wallLayers(model.params, 'masonry'), 20, 5).u.toFixed(3)),
        unit: 'Вт/м²К',
      },
      { label: 'Площадь стен', value: Number(model.metrics.externalWallArea.toFixed(1)), unit: 'м²' },
      { label: 'Разница температур', value: 15, unit: '°C' },
    ],
    answer: ({ model }) => {
      const { u } = temperatures(wallLayers(model.params, 'masonry'), 20, 5)
      const area = model.metrics.externalWallArea
      const value = u * area * 15
      return {
        value,
        unit: 'Вт',
        tolerance: Math.max(5, value * 0.03),
        solution: `${formatNumber(u, 3)} × ${formatNumber(area, 1)} × 15 ≈ ${Math.round(value)} Вт. Это тепло надо постоянно возвращать, чтобы в доме не холодало. Уберите утеплитель в параметрах дома и посчитайте снова.`,
      }
    },
    limits: 'Окна, крыша, пол, щели и мостики холода не учтены: полные потери дома больше.',
  },
  {
    type: 'choice',
    id: 'mould',
    title: 'Плесень за шкафом',
    intro:
      'Зимой в углу спальни, у бетонной колонны за шкафом, появилось чёрное пятно. Крыша, трубы и фасад проверены: протечек нет. Стена снаружи не утеплена. С чего начать?',
    options: [
      {
        id: 'paint',
        label: 'Обработать пятно и закрасить стойкой краской',
        verdict: 'bad',
        explanation:
          'Поверхность останется холодной, а воздух влажным. На сцене видно: колонна холоднее точки росы, вода будет оседать и на новой краске.',
        view: { ...CORNER, params: BARE, overlays: ['dew-point'] },
      },
      {
        id: 'cause',
        label: 'Наладить вытяжку, отодвинуть шкаф и запланировать утепление снаружи',
        verdict: 'good',
        explanation:
          'Зимой вентиляция снижает влажность: наружный воздух суше. Он доходит до угла, а утеплитель убирает мостик холода. В тёплую влажную погоду проветривание может добавить влаги, тогда нужен осушитель или кондиционер. На сцене тот же угол после утепления: поверхность колонны заметно теплее.',
        view: {
          ...CORNER,
          params: { facade: 'etics', wallInsulationThickness: 0.08 },
          overlays: ['dew-point'],
        },
      },
      {
        id: 'heater',
        label: 'Поставить обогреватель рядом с углом',
        verdict: 'acceptable',
        explanation:
          'Поверхность станет теплее, и на время пятно подсохнет. Но мостик холода и лишняя влага остались, а платить придётся каждый зимний месяц.',
        view: { ...CORNER, params: BARE, overlays: ['dew-point'], highlight: ['column.B1'] },
      },
      {
        id: 'film',
        label: 'Приклеить изнутри плёнку, чтобы стена не дышала',
        verdict: 'bad',
        explanation:
          'Плёнка не греет стену. Вода осядет прямо на ней, а влага, которая уже есть в кладке, потеряет путь для высыхания.',
        view: { ...CORNER, params: BARE, overlays: ['dew-point'] },
      },
    ],
    limits:
      'Причину настоящего пятна ищут измерениями: температура поверхности, влажность воздуха, влажность материала.',
  },
]
