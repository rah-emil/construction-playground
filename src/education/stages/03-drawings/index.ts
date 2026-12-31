import { defineStage } from '@/education/defineStage'
import { CUT_Y } from './cuts'
import { overlays } from './scene'
import { substages } from './substages'
import { tasks } from './tasks'

export default defineStage({
  id: '03-drawings',
  view: {
    at: 'complete',
    layers: [
      'foundation',
      'frame',
      'walls',
      'partitions',
      'openings',
      'insulation',
      'finishes',
      'facade',
      'furniture',
    ],
    section: { axis: 'y', position: CUT_Y },
    camera: { target: { x: 7.5, y: 0.5, z: 4.6 }, alpha: -1.1, beta: 0.75, radius: 23 },
  },
  substages,
  overlays,
  tasks,
  quality: [
    {
      what: 'Размеры на разных листах совпадают',
      why: 'Один и тот же проём встречается на плане, фасаде, разрезе и в ведомости.',
      defects: ['Цепочка размеров не даёт общий размер', 'На плане и в ведомости разная ширина окна'],
      consequences: 'Окно не входит в проём, стену переделывают.',
      professional: 'Архитектор до выдачи листов, прораб перед работой',
    },
    {
      what: 'На площадке только действующие листы',
      why: 'Изменения продолжаются и после начала стройки.',
      defects: ['Нет номера изменения', 'Старый лист висит рядом с новым'],
      consequences: 'Две бригады строят два разных дома.',
      professional: 'Прораб ведёт список действующих чертежей, надзор его сверяет',
    },
    {
      what: 'Сложные стыки показаны узлами',
      why: 'Протечки и холод начинаются там, где встречаются материалы.',
      defects: ['Надпись «по месту» у окна или парапета', 'Гидроизоляция на чертеже обрывается'],
      consequences: 'Решение придумывают на ходу, скрытая ошибка всплывает после дождя.',
      professional: 'Архитектор и инженер оболочки',
    },
  ],
  economics: {
    drivers: [
      'Подробность комплекта: чем меньше узлов, тем больше вопросов и доплат на стройке',
      'Число изменений после начала работ',
      'Согласование частей проекта между специалистами',
    ],
    alternatives: [
      'Общая модель дома (BIM), из которой получают все листы',
      'Для маленькой переделки — обмер и несколько листов вместо полного комплекта',
    ],
    extraCosts: ['Исполнительные чертежи после стройки', 'Печать и обновление листов на площадке'],
  },
  keyClaims: [
    {
      text: 'План — это горизонтальный разрез здания.',
      kind: 'common-practice',
      referenceIds: ['db-section-drawing'],
    },
    {
      text: 'После печати на другом формате подписанный масштаб перестаёт быть верным.',
      kind: 'common-practice',
      referenceIds: ['db-scale-drawing'],
    },
    {
      text: 'Для генплана в заявке на Кипре названы масштабы 1:100, 1:200 и 1:250.',
      kind: 'regional-practice',
      referenceIds: ['cy-eoa-planning-guide'],
    },
    {
      text: 'К заявке на градостроительное разрешение прикладывают чертежи, подписанные проектировщиком.',
      kind: 'regulation',
      referenceIds: ['cy-planning-permission'],
    },
    {
      text: 'Ноль отметок в учебном доме — чистый пол, он на 15 см выше плиты.',
      kind: 'demo-assumption',
      referenceIds: [],
    },
  ],
})
