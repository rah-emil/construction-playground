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

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'dry-corner',
    title: 'Сделайте угол сухим',
    intro:
      'Внутри 20 °C. Подберите утеплитель и влажность так, чтобы стена пропускала не больше 0,6 Вт/м²К, а поверхность бетонной колонны была хотя бы на 3 градуса теплее точки росы.',
    controls: [
      { id: 'thickness', label: 'Утеплитель', unit: 'см', min: 0, max: 15, step: 1, initial: 0 },
      { id: 'humidity', label: 'Влажность в комнате', unit: '%', min: 40, max: 85, step: 5, initial: 75 },
      { id: 'outside', label: 'На улице', unit: '°C', min: -10, max: 10, step: 1, initial: 3 },
    ],
    compute: ({ thickness = 0, humidity = 75, outside = 3 }, { model }) => {
      const params = { ...model.params, facade: 'etics' as const, wallInsulationThickness: thickness / 100 }
      const wall = temperatures(wallLayers(params, 'masonry'), INDOOR.temperature, outside)
      const column = temperatures(wallLayers(params, 'column'), INDOOR.temperature, outside)
      const dew = dewPoint(INDOOR.temperature, humidity)
      const surface = column.borders[0]!
      const warm = surface >= dew + MARGIN
      const solved = warm && wall.u <= U_GOAL
      return {
        outputs: [
          {
            label: 'U стены',
            value: wall.u,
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
        solved,
        feedback: solved
          ? 'Готово. Утеплитель поднял температуру бетона, а умеренная влажность опустила точку росы. Попробуйте вернуть 85 %: запас резко сократится, хотя стена та же.'
          : surface < dew
            ? 'Колонна холоднее точки росы, на ней оседает вода. Утеплите стену снаружи или уменьшите влажность. Зимой помогает вентиляция: холодный наружный воздух содержит мало пара.'
            : warm
              ? 'Угол сухой, но стена всё ещё теряет много тепла. Добавьте утеплителя.'
              : 'Пока сухо, но запас мал: стоит вскипятить чайник, и капли появятся.',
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
