# Конструкции: факты и источники

Проверено 2026-12-31. Источники: `src/education/references/structures.json`. Инженерные сети — [services.md](services.md) (коды U), оболочка и отделка — [finishes.md](finishes.md) (коды F). Ниже также общая таблица по всем 35 этапам.

**Как читать.** ClaimKind указан для самого утверждения. `regulation` везде с регионом: это **не** нормы Кипра. Числа взяты с открытых страниц; прямое применение к проекту дома недопустимо. Большие руководства (Approved Documents, книга IITK, OBO, EAE) открыты полностью, но прочитаны по нужным разделам.

## Нагрузки, фундамент, грунт
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| S1 | Фундамент передаёт нагрузку здания грунту; отдельные подошвы можно объединить в плиту | physics | `cbd-81-foundation` |
| S2 | Чрезмерная осадка встречается намного чаще, чем исчерпание несущей способности грунта | common-practice | `cbd-81-foundation` |
| S3 | Равномерная осадка и небольшой крен вредят мало (кроме вводов труб); трещины даёт неравномерная осадка | physics | `cbd-148-movements` |
| S4 | Глина может оседать годами: из пор выдавливается вода. Насыпь — тоже нагрузка | physics | `cbd-148-movements` |
| S5 | Глубина прочного слоя меняется даже в пределах участка, поэтому нужны скважины | common-practice | `cbd-81-foundation` |
| S6 | Мягкий грунт может усилить колебания; отдельные фундаменты связывают балками | common-practice | `iitk-eq-tip-30` |
| S7 | Стенки выемки удерживают или откашивают; технику и отвал не ставят у края; осмотр в начале смены | regulation (Великобритания) | `hse-excavations` |
| S8 | Кабели ищут по планам, прибором и ручными шурфами: план показывает место приблизительно | common-practice | `hse-underground-cables` |
| S9 | Мембрана под плитой уменьшает поступление влаги из грунта | common-practice | `nrmca-cip-29` |

## Бетон
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| S10 | Лишняя вода снижает прочность и долговечность, повышает риск трещин. Подвижность поднимают пластификатором | physics | `nrmca-cip-26` |
| S11 | Неуплотнённый бетон пористый, проницаемый и плохо сцеплен с арматурой | physics | `aci-309r-preview` |
| S12 | Вибратор не перетаскивают по бетону; ровная поверхность не означает уплотнения | common-practice | `npca-vibration` |
| S13 | Уход начинают сразу, обычно 3–7 суток; в сухой среде теряется до 50 % потенциальной прочности | common-practice | `nrmca-cip-11` |
| S14 | Ветер, солнце, сухость и жара ускоряют испарение: возможны трещины ещё до твердения | physics | `nrmca-cip-5`, `nrmca-cip-12` |
| S15 | Щёлочной бетон защищает сталь; хлориды и карбонизация снимают защиту, ржавчина раскалывает бетон | physics | `nrmca-cip-25` |
| S16 | Опалубка держит бетон, пока он не сможет держать себя сам | physics | `concrete-centre-formwork` |
| S17 | Стойки снимают по подтверждённой прочности или условиям проекта; осматривают до, во время и после бетонирования | regulation (США) | `osha-1926-703` |
| S18 | Нагрузка на молодое перекрытие во время стройки может быть определяющей | common-practice | `construct-early-loading` |
| S19 | Торчащую арматуру закрывают; конструкцию не нагружают без подтверждения специалиста | regulation (США) | `osha-1926-701` |
| S20 | Временные конструкции проектируют и осматривают так же тщательно, как постоянные | common-practice | `hse-temporary-works`, `hse-temporary-works-faq` |

## Каркас при землетрясении
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| S21 | Путь силы: перекрытие → балки → колонны и стены → фундамент → грунт | physics | `iitk-eq-tip-17` |
| S22 | Цель — не допустить обрушения при сильном толчке; повреждения возможны | common-practice | `iitk-eq-tip-8` |
| S23 | Сильная колонна — слабая балка: повреждения направляют в концы балок | common-practice | `iitk-behaviour-book` |
| S24 | Сталь тянется, бетон ломается хрупко; «больше арматуры» не всегда лучше | physics | `iitk-eq-tip-9` |
| S25 | Хомуты несут сдвиг, держат стержни и обжимают бетон; крюки 135° | common-practice | `iitk-eq-tip-19` |
| S26 | Узлу «балка — колонна» нужны свои хомуты | common-practice | `iitk-eq-tip-20` |
| S27 | Открытый нижний этаж под жёсткими верхними — мягкий этаж | physics | `iitk-eq-tip-21` |
| S28 | Стена неполной высоты рядом с колонной создаёт короткую колонну и X-трещины | physics | `iitk-eq-tip-22` |
| S38 | Шаг хомутов у концов колонны ≤ min(b0/2; 175 мм; 8 dbL), у нахлёста ≤ min(h/4; 100 мм), в узле не реже, чем у концов (средний класс пластичности) | regulation (Еврокод 8) | `en-1998-1-text`, `fardis-rc-buildings` |
| S39 | Коэффициент грунта S и границы спектра типа 1 на Кипре: A 1,0; B 1,2; C 1,15; D 1,35; E 1,4 | regulation (Кипр) | `cy-cys-na-en1998-1` |
| S40 | Железобетонные дома Кипра: до 1986 без норм, 1986–1992 короткие меры, с 1994 кодекс, с 2012 Еврокоды | regional-practice | `cy-etek-preseismic-2025`, `cy-cys-na-en1998-3` |
| S41 | Вода после замеса, как правило, запрещена; свежий бетон не теплее 35 °C | regional-practice (Кипр, 2021) | `cy-etek-concrete-standards-2021` |

**Расхождение источников.** IITK (S25) советует стыковать стержни только в средней части колонны. Еврокод 8 стык у пола допускает, но с очень частыми хомутами. В модели показан второй вариант.

## Кладка и проёмы
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| S29 | Заполнение кладут после твердения каркаса, но жёсткая стена всё равно притягивает силу | physics | `iitk-eq-tip-17` |
| S30 | Тонкое заполнение может выпасть из плоскости; меры — связи с колоннами, сетки, пояса | common-practice | `kaushik-2006-infill` |
| S31 | В обрамлённой кладке порядок обратный: сначала стены, потом бетон; это другая система | common-practice | `iitk-eq-tip-28`, `confined-masonry-network` |
| S32 | Опирание перемычки 150 мм; при пролёте до 1200 мм — 100 мм (малые кладочные здания) | regulation (руководство, Англия) | `ad-a-structure` |
| S33 | Стальная перемычка: 150 мм на растворе; однослойной нужны временные стойки | manufacturer | `catnic-lintels` |
| S34 | Длинной кладке нужны швы; их не ведут через проёмы | common-practice | `labcw-movement-joints` |
| S35 | Скользящий анкер держит верх стены и не мешает прогибу балки | manufacturer | `ancon-head-restraints` |

**Расхождение источников.** IITK (S29) советует плотно заполнять зазор между каркасом и стеной; часть норм в обзоре `kaushik-2006-infill` требует отделять стену от каркаса. Это выбор конструктора для всей системы. В уроке нельзя показывать «правильный» зазор без этой оговорки.

## Безопасность работ
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| S36 | На плоской кровле нужны двойное ограждение и бортовая доска по краю | common-practice | `hse-roof-work` |
| S37 | Влажный цемент обжигает кожу; невидимая кварцевая пыль разрушает лёгкие | physics | `hse-cement`, `hse-silica-dust` |

## Ошибки новичков
- «Бетон сохнет». Он твердеет в реакции с водой, поэтому высушивать его рано вредно (S13).
- «Плита не оседает». Плита уменьшает неравномерность, но не отменяет осадку (S3, S4).
- «Через 28 дней можно снимать всё, раньше — ничего». Решают прочность, нагрузка и проект (S17).
- «Стены заполнения просто висят в каркасе и ни на что не влияют» (S29).
- «Сейсмостойкий дом не треснет» (S22).

## Опасные упрощения
- Не давать универсальных размеров арматуры, защитного слоя, сечений и срока распалубки: они из проекта.
- Не рисовать каркас без хомутов в узлах и не называть их «соединительной проволокой».
- Не показывать стойки, снятые сразу после заливки, или работу у края без ограждения.
- Не переносить осадку, уклон и сейсмику из примеров других стран на участок у Лимасола.

## Таблица: этап → факты и источники
Коды S — этот файл, U — `services.md`, F — `finishes.md`. Местные нормы и цены — в исследовании по Кипру (`cyprus.json`).

| Этап | Факты | Главные источники |
|---|---|---|
| 01-house-overview | S1, S21, F1, U1 | `iitk-eq-tip-17`, `bsc-perfect-wall` |
| 02-building-physics | F1, F2, F3, F4, U13 | `bsc-thermal-control`, `bsc-vapor-barriers`, `level-thermal-mass` |
| 03-drawings | F2, U5, S20 | `basc-air-barrier`, `hse-temporary-works` |
| 04-land-selection | S4, S5, S6 | `cbd-81-foundation`, `iitk-eq-tip-30` |
| 05-survey-relief | S5, S8, F5 | `hse-underground-cables`, `epa-mold-guide` |
| 06-geology-geotechnics | S2, S3, S4, S5 | `cbd-81-foundation`, `cbd-148-movements` |
| 07-water-climate-hazards | S6, S14, F6, F16 | `iitk-eq-tip-30`, `bsc-rain-control` |
| 08-site-suitability | S2, S5, S6 | `cbd-81-foundation`, `iitk-eq-tip-30` |
| 09-architecture-layout | U14, U15, U16 | `level-shading`, `level-noise`, `ad-e-sound` |
| 10-structural-loads | S1, S16, S18, S21 | `iitk-eq-tip-17`, `construct-early-loading` |
| 11-seismic-design | S22, S23, S24, S27, S28, S39, S40 | `iitk-behaviour-book`, `iitk-eq-tip-8` |
| 12-systems-energy-design | U11, U12, U13, U20 | `ad-f-ventilation`, `pvgis-manual`, `level-ventilation` |
| 13-permits-budget | U23, S20 | `hse-domestic-clients` (только как пример; нормы — `cyprus.json`) |
| 14-site-setup | S8, S20, U10, S37 | `hse-electricity-buildings`, `hse-temporary-works` |
| 15-setting-out-earthworks | S7, S8 | `hse-excavations`, `hse-underground-cables` |
| 16-foundation-concepts | S1, S2, S3, S6 | `cbd-81-foundation`, `cbd-148-movements` |
| 17-foundation | S9, S10, S11, S12, S13, S15, U8 | `nrmca-cip-11`, `nrmca-cip-29`, `obo-earthing-guide` |
| 18-underground-services | U3, U4, F7, U9 | `ad-h-drainage`, `ad-c-moisture` |
| 19-concrete-frame | S11, S13, S19, S23, S25, S26, S38, S41 | `iitk-eq-tip-19`, `iitk-eq-tip-20` |
| 20-slabs-stairs-quality | S14, S16, S17, S18, S20 | `osha-1926-703`, `construct-early-loading` |
| 21-masonry-walls | F7, S28, S29, S30, S31, S34, S37 | `iitk-eq-tip-17`, `kaushik-2006-infill` |
| 22-openings-junctions | S32, S33, S34, S35 | `ad-a-structure`, `catnic-lintels`, `ancon-head-restraints` |
| 23-flat-roof | F8, F9, F10, F11, S36 | `iko-bs6229-summary`, `cbd-99-roof` |
| 24-windows-airtightness | F2, F12 | `basc-flashing`, `bsc-air-barriers` |
| 25-water-drainage | U1, U2, U3, U5, U6, U17 | `ad-h-drainage`, `nwl-pressure-testing` |
| 26-electrical | U7, U8, U9, U10, U21 | `obo-earthing-guide`, `iet-rcd-testing` |
| 27-hvac-fire | U11, U12, U18, U19, U22, U26 | `ad-f-ventilation`, `usfa-smoke-alarms`, `daikin-wall-install`, `mitsubishi-wall-install` |
| 28-hot-water-solar | U4a, U6, U20, U24 | `hse-hot-cold-water`, `basc-thermosiphon`, `pvgis-manual` |
| 29-wet-finishes | F13, F14, U18 | `nrmca-cip-28`, `level-tiled-showers` |
| 30-tiles-floors-paint | F13, F14, F15 | `bca-ceramic-tiling`, `usg-paint-prep` |
| 31-doors-sanitary-kitchen | U11, U1, U4a | `ad-f-ventilation`, `ad-g-water` |
| 32-facade | F3, F17, F18 | `eae-etics-guideline`, `baumit-etics-guide` |
| 33-landscape | F5, F19, F20, S7 | `custom-exterior-tile`, `cpsc-pool-barriers` |
| 34-handover | U5, U7, U12, U17, U21 | `manx-commissioning`, `iet-rcd-testing` |
| 35-operation | F5, U6, U19, U22, S15 | `epa-mold-guide`, `usfa-smoke-alarms` |

## Не проверено
- **Еврокоды и JRC.** Портал Еврокодов при двух попытках 2026-12-31 отдавал страницу «сервис временно недоступен». Отчёты JRC с примерами по Еврокоду 8 не открыты. Текст EN 1998-1:2004 прочитан на сайте университета Брюсселя.
- FEMA/NEHRP отказали в автоматическом доступе. Сейсмика опирается на IITK; параметры и коэффициенты брать только из норм Кипра.
- Не найдены открытые источники: срок распалубки в днях, величина защитного слоя по Еврокоду 2, связи заполнения с каркасом для конкретного блока.
- ACI 309R прочитан только в свободном фрагменте (`abstract`).
