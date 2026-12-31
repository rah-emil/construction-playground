# Образовательная программа

Файл создаётся командой `npm run docs:progress`. 107 тем исходной программы объединены в 35 этапов.
Порядок изучения и порядок стройки различаются: порядок работ — в `src/construction/operations.ts` и
`docs/construction-dependencies.md`.

```mermaid
graph TD
  01["01-house-overview"] --> 02["02-building-physics"]
  01["01-house-overview"] --> 03["03-drawings"]
  01["01-house-overview"] --> 04["04-land-selection"]
  03["03-drawings"] --> 05["05-survey-relief"]
  04["04-land-selection"] --> 05["05-survey-relief"]
  02["02-building-physics"] --> 06["06-geology-geotechnics"]
  05["05-survey-relief"] --> 06["06-geology-geotechnics"]
  06["06-geology-geotechnics"] --> 07["07-water-climate-hazards"]
  04["04-land-selection"] --> 08["08-site-suitability"]
  05["05-survey-relief"] --> 08["08-site-suitability"]
  06["06-geology-geotechnics"] --> 08["08-site-suitability"]
  07["07-water-climate-hazards"] --> 08["08-site-suitability"]
  03["03-drawings"] --> 09["09-architecture-layout"]
  08["08-site-suitability"] --> 09["09-architecture-layout"]
  02["02-building-physics"] --> 10["10-structural-loads"]
  09["09-architecture-layout"] --> 10["10-structural-loads"]
  10["10-structural-loads"] --> 11["11-seismic-design"]
  02["02-building-physics"] --> 12["12-systems-energy-design"]
  09["09-architecture-layout"] --> 12["12-systems-energy-design"]
  08["08-site-suitability"] --> 13["13-permits-budget"]
  09["09-architecture-layout"] --> 13["13-permits-budget"]
  13["13-permits-budget"] --> 14["14-site-setup"]
  05["05-survey-relief"] --> 15["15-setting-out-earthworks"]
  06["06-geology-geotechnics"] --> 15["15-setting-out-earthworks"]
  14["14-site-setup"] --> 15["15-setting-out-earthworks"]
  06["06-geology-geotechnics"] --> 16["16-foundation-concepts"]
  10["10-structural-loads"] --> 16["16-foundation-concepts"]
  15["15-setting-out-earthworks"] --> 17["17-foundation"]
  16["16-foundation-concepts"] --> 17["17-foundation"]
  17["17-foundation"] --> 18["18-underground-services"]
  10["10-structural-loads"] --> 19["19-concrete-frame"]
  11["11-seismic-design"] --> 19["19-concrete-frame"]
  17["17-foundation"] --> 19["19-concrete-frame"]
  19["19-concrete-frame"] --> 20["20-slabs-stairs-quality"]
  20["20-slabs-stairs-quality"] --> 21["21-masonry-walls"]
  02["02-building-physics"] --> 22["22-openings-junctions"]
  21["21-masonry-walls"] --> 22["22-openings-junctions"]
  02["02-building-physics"] --> 23["23-flat-roof"]
  20["20-slabs-stairs-quality"] --> 23["23-flat-roof"]
  22["22-openings-junctions"] --> 24["24-windows-airtightness"]
  12["12-systems-energy-design"] --> 25["25-water-drainage"]
  21["21-masonry-walls"] --> 25["25-water-drainage"]
  12["12-systems-energy-design"] --> 26["26-electrical"]
  21["21-masonry-walls"] --> 26["26-electrical"]
  12["12-systems-energy-design"] --> 27["27-hvac-fire"]
  24["24-windows-airtightness"] --> 27["27-hvac-fire"]
  23["23-flat-roof"] --> 28["28-hot-water-solar"]
  25["25-water-drainage"] --> 28["28-hot-water-solar"]
  26["26-electrical"] --> 28["28-hot-water-solar"]
  24["24-windows-airtightness"] --> 29["29-wet-finishes"]
  25["25-water-drainage"] --> 29["29-wet-finishes"]
  26["26-electrical"] --> 29["29-wet-finishes"]
  29["29-wet-finishes"] --> 30["30-tiles-floors-paint"]
  30["30-tiles-floors-paint"] --> 31["31-doors-sanitary-kitchen"]
  22["22-openings-junctions"] --> 32["32-facade"]
  24["24-windows-airtightness"] --> 32["32-facade"]
  18["18-underground-services"] --> 33["33-landscape"]
  32["32-facade"] --> 33["33-landscape"]
  31["31-doors-sanitary-kitchen"] --> 34["34-handover"]
  33["33-landscape"] --> 34["34-handover"]
  34["34-handover"] --> 35["35-operation"]
```

### 01-house-overview — Знакомство с домом (Meet the house)



- **Цель:** 
- **Темы программы:** 00, 03, 04
- **Опирается на:** ничего
- **На стройке:** 

### 02-building-physics — Строительная физика и механика (Building physics and mechanics)



- **Цель:** 
- **Темы программы:** 01
- **Опирается на:** 01-house-overview
- **На стройке:** 

### 03-drawings — Планы, чертежи и разрезы (Reading drawings)



- **Цель:** 
- **Темы программы:** 02
- **Опирается на:** 01-house-overview
- **На стройке:** 

### 04-land-selection — Выбор участка и ограничения (Choosing a plot and planning limits)



- **Цель:** 
- **Темы программы:** 05, 06
- **Опирается на:** 01-house-overview
- **На стройке:** 

### 05-survey-relief — Съёмка и рельеф (Land survey and relief)



- **Цель:** 
- **Темы программы:** 07, 08
- **Опирается на:** 03-drawings, 04-land-selection
- **На стройке:** 

### 06-geology-geotechnics — Геология и свойства грунтов (Ground investigation and soils)



- **Цель:** 
- **Темы программы:** 09, 10
- **Опирается на:** 02-building-physics, 05-survey-relief
- **На стройке:** 

### 07-water-climate-hazards — Вода, климат и природные риски (Groundwater, climate and hazards)



- **Цель:** 
- **Темы программы:** 11, 12
- **Опирается на:** 06-geology-geotechnics
- **На стройке:** 

### 08-site-suitability — Оценка пригодности участка (Assessing the plot)



- **Цель:** 
- **Темы программы:** 13
- **Опирается на:** 04-land-selection, 05-survey-relief, 06-geology-geotechnics, 07-water-climate-hazards
- **На стройке:** 

### 09-architecture-layout — Архитектура, планировка и солнце (Concept, layout and sun)



- **Цель:** 
- **Темы программы:** 14, 15, 16
- **Опирается на:** 03-drawings, 08-site-suitability
- **На стройке:** 

### 10-structural-loads — Конструкции и передача нагрузок (Structure and load path)



- **Цель:** 
- **Темы программы:** 17, 18
- **Опирается на:** 02-building-physics, 09-architecture-layout
- **На стройке:** 

### 11-seismic-design — Основы сейсмостойкости (Seismic design basics)



- **Цель:** 
- **Темы программы:** 19
- **Опирается на:** 10-structural-loads
- **На стройке:** 

### 12-systems-energy-design — Проект инженерных систем и энергоэффективность (Services and energy concept)



- **Цель:** 
- **Темы программы:** 20, 21
- **Опирается на:** 02-building-physics, 09-architecture-layout
- **На стройке:** 

### 13-permits-budget — Разрешения, смета и план работ (Permits, budget and schedule)



- **Цель:** 
- **Темы программы:** 22, 23
- **Опирается на:** 08-site-suitability, 09-architecture-layout
- **На стройке:** 

### 14-site-setup — Организация стройплощадки (Setting up the site)



- **Цель:** 
- **Темы программы:** 24, 25, 27
- **Опирается на:** 13-permits-budget
- **На стройке:** 

### 15-setting-out-earthworks — Разметка и земляные работы (Setting out and earthworks)



- **Цель:** 
- **Темы программы:** 26, 28, 29
- **Опирается на:** 05-survey-relief, 06-geology-geotechnics, 14-site-setup
- **На стройке:** 

### 16-foundation-concepts — Виды и концепции фундаментов (Foundation types and concepts)



- **Цель:** 
- **Темы программы:** 30, 31
- **Опирается на:** 06-geology-geotechnics, 10-structural-loads
- **На стройке:** 

### 17-foundation — Устройство фундамента (Building the foundation)



- **Цель:** 
- **Темы программы:** 32, 34, 35, 36, 37, 38
- **Опирается на:** 15-setting-out-earthworks, 16-foundation-concepts
- **На стройке:** 

### 18-underground-services — Подземные сети, гидроизоляция и засыпка (Buried services, waterproofing, backfill)



- **Цель:** 
- **Темы программы:** 33, 39, 40
- **Опирается на:** 17-foundation
- **На стройке:** 

### 19-concrete-frame — Железобетонный каркас (Reinforced concrete frame)



- **Цель:** 
- **Темы программы:** 41, 42, 43
- **Опирается на:** 10-structural-loads, 11-seismic-design, 17-foundation
- **На стройке:** 

### 20-slabs-stairs-quality — Перекрытия, лестницы и контроль (Slabs, stairs and quality control)



- **Цель:** 
- **Темы программы:** 44, 45, 46
- **Опирается на:** 19-concrete-frame
- **На стройке:** 

### 21-masonry-walls — Наружные стены и перегородки (Walls and partitions)



- **Цель:** 
- **Темы программы:** 47, 48, 49
- **Опирается на:** 20-slabs-stairs-quality
- **На стройке:** 

### 22-openings-junctions — Проёмы, примыкания, тепло и звук (Openings, junctions, heat and sound)



- **Цель:** 
- **Темы программы:** 50, 51, 52, 53
- **Опирается на:** 02-building-physics, 21-masonry-walls
- **На стройке:** 

### 23-flat-roof — Плоская кровля (Flat roof)



- **Цель:** 
- **Темы программы:** 54, 55, 56, 57, 58, 59
- **Опирается на:** 02-building-physics, 20-slabs-stairs-quality
- **На стройке:** 

### 24-windows-airtightness — Окна, двери и герметичность (Windows, doors and airtightness)



- **Цель:** 
- **Темы программы:** 60, 61
- **Опирается на:** 22-openings-junctions
- **На стройке:** 

### 25-water-drainage — Водоснабжение и канализация (Water supply and drainage)



- **Цель:** 
- **Темы программы:** 62, 63, 64, 65
- **Опирается на:** 12-systems-energy-design, 21-masonry-walls
- **На стройке:** 

### 26-electrical — Электрика и слаботочные сети (Electrical and low-current systems)



- **Цель:** 
- **Темы программы:** 66, 67, 68, 69, 76
- **Опирается на:** 12-systems-energy-design, 21-masonry-walls
- **На стройке:** 

### 27-hvac-fire — Вентиляция, климат и пожарная безопасность (Ventilation, heating, cooling and fire safety)



- **Цель:** 
- **Темы программы:** 70, 71, 72, 77
- **Опирается на:** 12-systems-energy-design, 24-windows-airtightness
- **На стройке:** 

### 28-hot-water-solar — Горячая вода и солнечная энергия (Hot water and solar energy)



- **Цель:** 
- **Темы программы:** 73, 74, 75
- **Опирается на:** 23-flat-roof, 25-water-drainage, 26-electrical
- **На стройке:** 

### 29-wet-finishes — Штукатурка, стяжка и мокрые зоны (Plaster, screed and wet areas)



- **Цель:** 
- **Темы программы:** 78, 79, 80, 81
- **Опирается на:** 24-windows-airtightness, 25-water-drainage, 26-electrical
- **На стройке:** 

### 30-tiles-floors-paint — Плитка, полы, потолки и покраска (Tiles, floors, ceilings and paint)



- **Цель:** 
- **Темы программы:** 82, 83, 84, 85
- **Опирается на:** 29-wet-finishes
- **На стройке:** 

### 31-doors-sanitary-kitchen — Двери, сантехника и кухня (Doors, sanitary ware and kitchen)



- **Цель:** 
- **Темы программы:** 86, 87, 88, 89
- **Опирается на:** 30-tiles-floors-paint
- **На стройке:** 

### 32-facade — Фасад и наружное утепление (Facade and external insulation)



- **Цель:** 
- **Темы программы:** 90, 91, 92
- **Опирается на:** 22-openings-junctions, 24-windows-airtightness
- **На стройке:** 

### 33-landscape — Терраса, дорожки, сад и бассейн (Terrace, paving, garden and pool)



- **Цель:** 
- **Темы программы:** 93, 94, 95, 96, 97, 98
- **Опирается на:** 18-underground-services, 32-facade
- **На стройке:** 

### 34-handover — Проверка, приёмка и ввод в эксплуатацию (Testing, handover and commissioning)



- **Цель:** 
- **Темы программы:** 99, 100, 101, 102, 103, 104
- **Опирается на:** 31-doors-sanitary-kitchen, 33-landscape
- **На стройке:** 

### 35-operation — Жизнь дома: уход и проблемы (Operation, maintenance and ageing)



- **Цель:** 
- **Темы программы:** 105, 106
- **Опирается на:** 34-handover
- **На стройке:** 
