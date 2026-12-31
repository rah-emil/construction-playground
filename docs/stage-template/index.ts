import { defineStage } from '@/education/defineStage'
import { overlays } from './scene'
import { substages } from './substages'

export default defineStage({
  id: '36-example',
  view: { at: 'complete', camera: 'iso' },
  substages,
  overlays,
  tasks: [
    {
      type: 'choice',
      id: 'example-choice',
      title: 'Какое решение выбрать?',
      intro: 'Ситуация, в которой хозяин дома действительно принимает решение.',
      options: [
        { id: 'a', label: 'Вариант А', verdict: 'good', explanation: 'Почему подходит.' },
        { id: 'b', label: 'Вариант Б', verdict: 'bad', explanation: 'К чему приведёт и почему.' },
      ],
    },
  ],
  quality: [
    {
      what: 'Что проверяем',
      why: 'Зачем',
      defects: ['Дефект'],
      consequences: 'Последствия',
      professional: 'Кто проверяет',
    },
  ],
  economics: {
    drivers: ['Что влияет на цену'],
    alternatives: ['Чем заменить'],
    extraCosts: ['Что забывают'],
  },
  keyClaims: [{ text: 'Утверждение', kind: 'common-practice', referenceIds: ['source-id'] }],
})
