import { defineStage } from '@/education/defineStage'
import { overlays } from './scene'
import { substages } from './substages'
import { tasks } from './tasks'

export default defineStage({
  id: '26-electrical',
  view: {
    at: { operation: 'ug.connections' },
    layers: ['electrical', 'low-current', 'partitions', 'foundation'],
    ghost: ['partitions', 'foundation'],
    highlight: ['power.connection', 'power.mast', 'power.meter', 'cable.supply', 'electrical.panel'],
    camera: { target: { x: 5, y: 0.8, z: 9 }, alpha: 0.75, beta: 1, radius: 24 },
    overlays: ['supply'],
  },
  substages,
  overlays,
  tasks,
  quality: [
    {
      what: 'Изоляция кабелей до штукатурки',
      why: 'Повреждённый кабель сейчас меняют за час, а потом вместе со стеной.',
      defects: ['Передавленный кабель', 'Пробитая изоляция', 'Скрутка вне коробки'],
      consequences: 'Утечки, срабатывания без причины, нагрев внутри стены.',
      professional: 'Электрик с прибором, запись значений по каждой линии',
    },
    {
      what: 'Защитный провод, заземлитель и УЗО',
      why: 'В обычной жизни они молчат, и об их отказе узнают только в аварии.',
      defects: ['Обрыв защитного провода', 'Высокое сопротивление заземлителя', 'УЗО не срабатывает вовремя'],
      consequences: 'Корпус прибора остаётся под напряжением, человек получает удар.',
      professional: 'Лицензированный электрик, затем проверка EAC',
    },
    {
      what: 'Подписи и схема щита',
      why: 'В аварии нужную линию ищут за секунды.',
      defects: ['Нет подписей', 'Схема не совпадает с фактом', 'Нет места для новых линий'],
      consequences: 'Отключают не то, работают под напряжением, ремонт дорожает.',
      professional: 'Электрик передаёт, хозяин проверяет вместе с ним',
    },
  ],
  economics: {
    drivers: [
      'Число групп и мощных приборов',
      'Длина трасс от щита до дальних комнат',
      'Количество розеток, выключателей и светильников',
      'Расстояние до уличной сети',
    ],
    alternatives: [
      'Пустые трубы под будущую автоматику вместо готовой системы',
      'Проходные выключатели вместо «умных» там, где нужен простой свет с двух мест',
    ],
    extraCosts: [
      'Измерения, сертификат и проверка сети',
      'Продление сети до участка без подключения',
      'Заделка штроб и лючки',
      'Резервная линия для зарядки автомобиля',
    ],
  },
  keyClaims: [
    {
      text: 'Потери напряжения растут с током и длиной линии, а толстая жила их уменьшает.',
      kind: 'physics',
      referenceIds: ['niceic-voltage-drop'],
    },
    {
      text: 'Защитные провода и изоляцию измеряют до подачи напряжения, работу УЗО — после.',
      kind: 'common-practice',
      referenceIds: ['lv-testing-guide'],
    },
    {
      text: 'УЗО до 30 мА даёт дополнительную защиту человека, но не заменяет автомат.',
      kind: 'common-practice',
      referenceIds: ['abb-rcd-home'],
    },
    {
      text: 'Если бетон отделён от грунта мембраной, нужен кольцевой заземлитель снаружи или под фундаментом.',
      kind: 'manufacturer',
      referenceIds: ['obo-earthing-guide'],
    },
    {
      text: 'На Кипре новую электроустановку проверяет EAC по заявлениям лицензированных специалистов.',
      kind: 'regulation',
      referenceIds: ['cy-eac-inspection'],
    },
    {
      text: 'Кнопка «Тест» не заменяет проверку УЗО прибором.',
      kind: 'common-practice',
      referenceIds: ['iet-rcd-testing'],
    },
    {
      text: 'Бетон с арматурой ослабляет Wi-Fi, поэтому к дальним точкам доступа ведут кабель.',
      kind: 'physics',
      referenceIds: ['cc-wifi'],
    },
    {
      text: 'Число групп, трассы и зоны Wi-Fi в сцене условные.',
      kind: 'demo-assumption',
      referenceIds: [],
    },
  ],
})
