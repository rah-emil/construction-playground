import type { Experiment } from '@/domain/education'
import { change, num, withParams } from './shared/helpers'

const experiment: Experiment = {
  id: 'concrete-geometry',
  title: 'Сколько бетона прячется в ширине',
  question: 'Дом стал шире на метр. Где появился новый бетон?',
  stageIds: ['17-foundation', '19-concrete-frame', '20-slabs-stairs-quality'],
  baseline: 'Длина, высота и число колонн не меняются. На экране остались только фундамент и каркас.',
  parameterLabel: 'Ширина дома',
  control: { type: 'range', min: 8.6, max: 12, step: 0.2, unit: 'м', initial: 11.4 },
  apply: (state, value) => withParams(state, { width: Number(value) }),
  view: {
    at: { operation: 'slab.strip' },
    layers: ['foundation', 'frame', 'slab'],
    dimensions: true,
    camera: { target: { x: 7.5, y: 0.8, z: 5 }, alpha: -0.75, beta: 1.05, radius: 30 },
  },
  metrics: [
    {
      label: 'Бетон фундамента',
      unit: 'm3',
      digits: 1,
      formula: 'Σ объём плиты, лент и подушек',
      value: ({ model }) => model.metrics.foundationConcrete,
    },
    {
      label: 'Бетон каркаса и плиты крыши',
      unit: 'm3',
      digits: 1,
      formula: 'Σ сечение × длина + площадь плиты × толщина',
      value: ({ model }) => model.metrics.frameConcrete,
    },
    {
      label: 'Арматура',
      unit: 'kg',
      digits: 0,
      formula: 'Σ длина стержней × масса метра',
      value: ({ model }) => model.metrics.rebarMass,
    },
    {
      label: 'Бетон на 1 м² дома',
      unit: 'м³/м²',
      digits: 3,
      formula: 'весь бетон ÷ (длина × ширина)',
      value: ({ model }) => model.metrics.concreteTotal / model.metrics.grossArea,
    },
  ],
  explain: (before, after) => {
    const a = before.model.metrics
    const b = after.model.metrics
    const verb = change(a.grossArea, b.grossArea, 'добавила', 'убрала')
    if (!verb) return 'Ширина не изменилась, и объёмы совпали.'
    return (
      `Новая ширина ${verb} ${num(Math.abs(b.foundationConcrete - a.foundationConcrete))} м³ в фундаменте и ` +
      `${num(Math.abs(b.frameConcrete - a.frameConcrete))} м³ в каркасе с плитой крыши. ` +
      'Больше всего меняются две плиты: они покрывают всю площадь. Поперечные балки только удлиняются, а колонн по-прежнему двенадцать. ' +
      'Вот почему архитектор сначала спорит о площади, а уже потом о толщине колонн.'
    )
  },
  limits:
    'Модель не увеличивает высоту балок и толщину плит. В настоящем проекте длинный пролёт потребует более мощного сечения, и бетона станет ещё больше.',
}

export default experiment
