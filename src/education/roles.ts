import type { RoleId } from '@/domain/education'

/** Who makes a mistake, in the order of a building process. */
export const ROLES: Record<RoleId, string> = {
  owner: 'Владелец',
  seller: 'Продавец, посредник',
  architect: 'Архитектор, дизайнер',
  structural: 'Конструктор',
  geotechnical: 'Геолог, геотехник',
  surveyor: 'Геодезист',
  foreman: 'Прораб, подрядчик',
  supervisor: 'Технадзор',
  earthworks: 'Земляные работы',
  concrete: 'Бетонщики, опалубщики',
  rebar: 'Арматурщики',
  mason: 'Каменщики',
  roofer: 'Кровельщики, изолировщики',
  windows: 'Монтажники окон и дверей',
  plumber: 'Сантехник',
  electrician: 'Электрик',
  hvac: 'Вентиляция и климат',
  finisher: 'Отделочники',
  facade: 'Фасадчики',
  landscaper: 'Благоустройство, бассейн',
}
