import type { StageTask, StageView } from '@/domain/education'

const OUTDOOR = 420
const SMOKE: StageView = {
  at: { operation: 'mep.cooling' },
  layers: [],
  camera: { target: { x: 7.6, y: 1.3, z: -4 }, alpha: -1.57, beta: 1.4, radius: 9.8 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'bedroom-air',
    title: 'Сколько воздуха нужно спальне?',
    intro:
      'Двое спят с закрытой дверью. Подберите расход так, чтобы CO₂ к утру не поднялся выше 1000 ppm (частей на миллион). Больше 80 м³/ч не ставьте: станет шумно и придётся охлаждать лишний воздух.',
    controls: [
      { id: 'people', label: 'Человек в комнате', unit: '', min: 1, max: 4, step: 1, initial: 2 },
      { id: 'flow', label: 'Свежего воздуха', unit: 'м³/ч', min: 10, max: 120, step: 5, initial: 20 },
    ],
    compute: ({ people = 2, flow = 20 }, { model }) => {
      const room = model.rooms.find((item) => item.id === 'bedroom-1') ?? model.rooms[0]!
      const volume = (room.x1 - room.x0) * (room.z1 - room.z0) * 2.6
      const co2 = OUTDOOR + ((people * 0.018) / flow) * 1_000_000
      const changes = flow / volume
      const solved = co2 <= 1000 && flow <= 80 && people >= 2
      return {
        outputs: [
          {
            label: 'CO₂, когда всё установится',
            value: co2,
            unit: 'ppm',
            digits: 0,
            formula: '420 + люди × 0,018 ÷ расход × 1 000 000',
          },
          {
            label: 'Воздух в комнате сменится',
            value: changes,
            unit: 'раз/ч',
            digits: 2,
            formula: `расход ÷ объём комнаты ${volume.toFixed(0)} м³`,
          },
          {
            label: 'На одного человека',
            value: flow / people,
            unit: 'м³/ч',
            digits: 0,
            formula: 'расход ÷ люди',
          },
        ],
        solved,
        feedback: solved
          ? 'Подходит. Этот воздух должен войти через клапан или окно и выйти под дверью. Кондиционер к числу ничего не добавляет.'
          : people < 2
            ? 'По условию спят двое.'
            : flow > 80
              ? 'Воздух отличный, но расход слишком велик: шум и лишняя нагрузка на охлаждение.'
              : 'Мало: люди выдыхают быстрее, чем комната проветривается.',
      }
    },
    view: {
      at: { operation: 'fit.doors' },
      layers: ['walls', 'partitions', 'frame', 'openings', 'finishes', 'foundation'],
      section: { axis: 'y', position: 1.9 },
      camera: { target: { x: 11.8, y: 0.6, z: 4 }, alpha: -1.57, beta: 0.45, radius: 13 },
      overlays: ['air-path'],
    },
    limits:
      'Учебные допущения: на улице 420 ppm, человек выдыхает 0,018 м³ CO₂ в час, цель 1000 ppm — не норматив. 0,018 — число с запасом, для бодрствующего сидящего человека: спящий выдыхает меньше. Систему рассчитывает инженер.',
  },
  {
    type: 'sort',
    id: 'who-solves',
    title: 'Какая система решит проблему?',
    intro: 'Разложите жалобы жильцов по системам.',
    buckets: [
      { id: 'air', label: 'Вентиляция' },
      { id: 'cool', label: 'Охлаждение' },
      { id: 'heat', label: 'Отопление' },
    ],
    items: [
      {
        id: 'stuffy',
        label: 'Утром в спальне душно, хотя 22 °C',
        bucketId: 'air',
        why: 'Температура хорошая, но воздух старый. Его нужно сменить.',
      },
      {
        id: 'mirror',
        label: 'Зеркало в душевой не высыхает до вечера',
        bucketId: 'air',
        why: 'Влагу выносит вытяжка, если под дверью есть откуда взять воздух.',
      },
      {
        id: 'west',
        label: 'К закату в гостиной 30 °C',
        bucketId: 'cool',
        why: 'Нужно унести тепло. Но сначала стоит затенить западное окно.',
      },
      {
        id: 'feet',
        label: 'В январе босиком на плитке холодно',
        bucketId: 'heat',
        why: 'Холодна сама поверхность. Тёплый пол греет именно её.',
      },
      {
        id: 'onion',
        label: 'Запах лука держится до утра',
        bucketId: 'air',
        why: 'Запах убирают вытяжкой наружу. Кондиционер лишь перемешает его.',
      },
    ],
  },
  {
    type: 'choice',
    id: 'night-door',
    title: 'Дверь детской на ночь',
    intro: 'Семья спорит, как оставлять дверь детской ночью. В коридоре висит датчик дыма. Что выбрать?',
    options: [
      {
        id: 'closed',
        label: 'Закрыть дверь и поставить ещё один датчик в детской',
        verdict: 'good',
        explanation:
          'Дверь задерживает дым, а датчик внутри будит ребёнка, даже если сигнал из коридора слышно плохо. Для воздуха остаётся зазор под дверью.',
        view: { ...SMOKE, overlays: ['smoke-closed'] },
      },
      {
        id: 'open',
        label: 'Открыть: так лучше слышно датчик в коридоре',
        verdict: 'bad',
        explanation: 'Слышно лучше, но дым придёт в комнату сразу. Слышимость решают вторым датчиком.',
        view: { ...SMOKE, overlays: ['smoke-open'] },
      },
      {
        id: 'closed-only',
        label: 'Закрыть, датчика в коридоре достаточно',
        verdict: 'acceptable',
        explanation:
          'Дым задержан, это уже много. Но сигнал за закрытой дверью может не разбудить ребёнка. Проверьте кнопкой и добавьте датчик.',
        view: { ...SMOKE, overlays: ['smoke-closed'] },
      },
    ],
    limits: 'Схема показывает принцип. Время, которое даёт дверь, зависит от неё самой и от пожара.',
  },
]
