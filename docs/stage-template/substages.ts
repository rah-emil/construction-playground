import type { Substage } from '@/domain/education'

export const substages: Substage[] = [
  {
    id: 'first-step',
    title: 'Название операции',
    purpose: 'Зачем её делают.',
    inputs: ['Что должно быть готово'],
    materials: ['ready-mix-concrete'],
    tools: ['laser-level'],
    equipment: ['Бетононасос'],
    people: ['Бригада', 'Инженер'],
    visualChange: 'Что меняется в сцене.',
    doneWhen: ['Критерий готовности'],
    commonMistakes: [{ mistake: 'Ошибка', consequence: 'Последствие' }],
    view: { at: { operation: 'fnd.pour' }, layers: ['foundation'], camera: 'iso', overlays: ['example'] },
  },
]
