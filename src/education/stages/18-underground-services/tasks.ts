import type { StageTask, StageView } from '@/domain/education'
import { trunkLine } from './scene'
import { SAFETY, uplift } from './uplift'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const FALL = 2

const BATHROOMS: StageView = {
  at: { operation: 'ug.sleeves' },
  layers: ['foundation', 'sewer', 'plumbing'],
  camera: { target: { x: 5.9, y: -0.3, z: 7.4 }, alpha: -0.9, beta: 0.85, radius: 7 },
  overlays: ['wrong-stub'],
}

const detailView = (overlay: string, x: number, y: number, radius: number): StageView => ({
  at: 'empty-plot',
  layers: [],
  camera: { target: { x, y, z: 0.5 }, alpha: -1.5, beta: 1.4, radius },
  overlays: [overlay],
})
const test = detailView('pipe-test', 6.5, 1.2, 17)

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'pipe-drop',
    title: 'На сколько опустится труба?',
    intro:
      'Ствол канализации идёт под плитой от кухни наружу. Умножьте длину на уклон и найдите, на сколько сантиметров его конец ниже начала.',
    givens: ({ model }) => [
      { label: 'Длина ствола', value: Number(trunkLine(model).length.toFixed(1)), unit: 'м' },
      { label: 'Уклон (учебный)', value: FALL, unit: '%' },
    ],
    answer: ({ model }) => {
      const length = Number(trunkLine(model).length.toFixed(1))
      const drop = length * FALL
      return {
        value: drop,
        unit: 'см',
        tolerance: 0.6,
        solution: `2 % — это 2 см на каждый метр. ${text(length)} м × 2 см = ${text(drop)} см. Если добавить ещё десять метров до улицы, труба опустится ещё на 20 см. Поэтому длинная трасса и мелкая уличная труба могут не сойтись.`,
      }
    },
    limits:
      'Уклон 2 % взят для примера. Наименьший уклон зависит от диаметра и расхода, его назначает проектировщик.',
  },
  {
    type: 'order',
    id: 'hidden-order',
    title: 'Что закрывают и в каком порядке',
    intro: 'Расставьте работы так, чтобы ничего не пришлось откапывать или долбить.',
    items: [
      {
        id: 'pipes',
        label: 'Уложить трубы под плитой с уклоном',
        why: 'Пока открыт щебень, трубу легко сдвинуть.',
      },
      {
        id: 'test',
        label: 'Проверить отметки и герметичность',
        why: 'После бетона исправить утечку почти невозможно.',
      },
      { id: 'concrete', label: 'Залить фундамент', why: 'Бетон закрывает трубы и фиксирует гильзы.' },
      {
        id: 'coat',
        label: 'Нанести гидроизоляцию на боковые грани',
        why: 'Грани доступны только после снятия опалубки.',
      },
      {
        id: 'xps',
        label: 'Поставить утеплитель цоколя',
        why: 'Он закрывает и защищает готовую гидроизоляцию.',
      },
      {
        id: 'photo',
        label: 'Осмотреть и сфотографировать всё, что уйдёт в землю',
        why: 'Это последний момент, когда слои видны.',
      },
      {
        id: 'fill',
        label: 'Засыпать пазухи слоями',
        why: 'Грунт скрывает изоляцию, кольцо заземления, гильзы и выпуски.',
      },
      {
        id: 'street',
        label: 'Подвести сети от улицы',
        why: 'К этому времени тяжёлая техника уже не ездит над трубами.',
      },
      { id: 'paths', label: 'Уложить дорожки', why: 'Покрытие кладут, когда под ним больше нечего копать.' },
    ],
  },
  {
    type: 'choice',
    id: 'wrong-stub',
    title: 'Выпуск унитаза ушёл на 90 см',
    intro:
      'Вечером накануне бетона вы сверяете трубы с планом. Выпуск гостевого санузла стоит не там. Миксеры заказаны на семь утра. Что делать?',
    options: [
      {
        id: 'move-now',
        label: 'Переложить отвод, проверить уклон и только потом лить бетон',
        verdict: 'good',
        explanation:
          'Сейчас это несколько часов сантехника и новый кусок трубы. Перенос миксеров неприятен, но это самая дешёвая минута для исправления во всей истории дома.',
        view: BATHROOMS,
      },
      {
        id: 'later',
        label: 'Залить по графику, потом вырубить канал в плите',
        verdict: 'bad',
        explanation:
          'Придётся резать бетон и арматуру, рвать мембрану и восстанавливать всё это с разрешения конструктора. В заплатке останутся швы для воды.',
        view: {
          at: { operation: 'fnd.strip' },
          layers: ['foundation'],
          camera: { target: { x: 5.9, y: 0, z: 7.4 }, alpha: -0.9, beta: 0.85, radius: 6 },
          overlays: ['broken-slab'],
        },
      },
      {
        id: 'replan',
        label: 'Оставить трубу и передвинуть унитаз на плане',
        verdict: 'acceptable',
        explanation:
          'Иногда это работает, если архитектор подтвердил: дверь открывается, раковина и душ помещаются, перегородка не мешает. Решать это в одиночку на площадке нельзя.',
        view: {
          ...BATHROOMS,
          highlight: ['sewer.under-slab'],
          camera: { target: { x: 5.9, y: 0, z: 7.4 }, alpha: -1.55, beta: 0.3, radius: 7 },
        },
      },
    ],
    limits: 'Смещение придумано: в модели дома выпуск стоит верно.',
  },
  {
    type: 'choice',
    id: 'pressure-drop',
    title: 'Стрелка медленно падает',
    intro:
      'Трубу под плитой закрыли заглушками и накачали воздухом. Подождали пять минут, выставили 100 мм и засекли время. За семь минут из 100 мм водяного столба осталось 60. Прораб говорит: «Почти держит, льём». Что делать?',
    options: [
      {
        id: 'pour',
        label: 'Заливать: сток идёт без давления, мелочь не важна',
        verdict: 'bad',
        explanation: 'Щель останется под бетоном на всю жизнь дома. Искать её потом придётся сквозь пол.',
        view: test,
      },
      {
        id: 'find',
        label: 'Найти место утечки, исправить и повторить проверку',
        verdict: 'good',
        explanation:
          'По английскому руководству за 7 минут можно потерять не больше 25 мм, а здесь 40. Сначала смотрят заглушки, потом стыки с мыльной водой.',
        view: test,
      },
      {
        id: 'pump',
        label: 'Подкачать воздух и записать, что давление в норме',
        verdict: 'bad',
        explanation: 'Это не проверка, а подделка записи. Щель от неё не исчезнет.',
        view: test,
      },
    ],
    limits:
      'Порог взят из английского руководства. На Кипре способ и норму испытания назовёт инспектор EOA и проект.',
  },
  {
    type: 'parameter',
    id: 'pool-uplift',
    title: 'Когда можно слить бассейн?',
    intro: `Чаша из бетона, низ на глубине 1,7 м. Нужно слить почти всю воду для ремонта: внутри не больше 20 см. Насос может забрать и остаток, поэтому своего веса должно хватать и совсем пустой чаше. Дождитесь, пока грунтовая вода опустится, и сохраните запас не меньше ${text(SAFETY)}.`,
    controls: [
      {
        id: 'groundwater',
        label: 'Вода в грунте на глубине',
        unit: 'м',
        min: 0.2,
        max: 1.6,
        step: 0.1,
        initial: 0.3,
      },
      { id: 'fill', label: 'Воды в бассейне', unit: 'м', min: 0, max: 1.5, step: 0.1, initial: 1.5 },
    ],
    compute: ({ groundwater = 0.3, fill = 1.5 }) => {
      const drained = fill <= 0.2 + 1e-9
      const { up, down, factor } = uplift({ groundwater, fill })
      // The rest of the water can be pumped out too, so the empty shell must be heavy enough by itself.
      const empty = uplift({ groundwater, fill: 0 }).factor
      const safe = Math.min(factor, drained ? empty : factor) >= SAFETY
      return {
        outputs: [
          {
            label: 'Толкает вверх',
            value: up / 1000,
            unit: 'т',
            digits: 1,
            formula: 'площадь низа × высота воды над ним × 1 т/м³',
          },
          {
            label: 'Держит вниз',
            value: down / 1000,
            unit: 'т',
            digits: 1,
            formula: 'вес бетона + вода внутри',
          },
          { label: 'Запас', value: factor, unit: '', digits: 2, formula: 'держит ÷ толкает' },
          {
            label: 'Запас совсем пустой чаши',
            value: empty,
            unit: '',
            digits: 2,
            formula: 'вес бетона ÷ толкает',
          },
        ],
        solved: safe && drained,
        feedback:
          safe && drained
            ? 'Условия выполнены. Вода в грунте низко, и веса даже совсем пустой чаши хватает с запасом.'
            : !safe
              ? factor < 1
                ? 'Чаша всплывает. Долейте воды или ждите сухого месяца.'
                : 'Чаша ещё стоит, но запас мал: ливень поднимет воду за ночь.'
              : 'Учебное условие по весу выполнено, но для ремонта воды внутри слишком много.',
      }
    },
    view: detailView('groundwater', 10, -0.8, 32),
    limits:
      'Размеры и запас учебные. Трение о грунт и клапан в дне не учтены. Решение о сливе принимает строитель бассейна или конструктор.',
  },
]
