# Инженерные системы: факты и источники

Проверено 2026-12-31. Источники: `src/education/references/services.json`. Правила чтения и таблица 35 этапов — в [structures.md](structures.md).

## Вода и канализация
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| U1 | Вода в сифоне не пускает газы из канализации | physics | `ad-h-drainage` |
| U2 | Стоку нужен воздух: без вентиляции перепад давления может лишить сифон воды; остаться должно не менее 25 мм | regulation (руководство, Англия) | `ad-h-drainage` |
| U3 | Наименьший уклон зависит от диаметра и расхода; одного «правильного» уклона нет | common-practice | `ad-h-drainage` |
| U4 | Труба под домом имеет гибкую обсыпку, а проход через стену допускает осадку | regulation (руководство, Англия) | `ad-h-drainage` |
| U4a | Подача в ванну не выше 48 °C: горячая вода хранится горячее, чем безопасно для кожи | regulation (Англия) | `ad-g-water` |
| U5 | Трубы испытывают давлением до ввода; пластик расширяется, и это учитывают в методике | regulation (Великобритания) | `nwl-pressure-testing` |
| U6 | Хранить горячую воду не ниже 60 °C, холодную по возможности ниже 20 °C; тупики и застой опасны. Легионеллу вдыхают с аэрозолем | common-practice | `hse-hot-cold-water`, `who-legionellosis`, `maine-legionella-heater` |
| U17 | После монтажа систему промывают: грязь портит воду и помогает бактериям | regulation (Остров Мэн) | `manx-commissioning` |
| U25 | Слишком высокое давление тратит воду и изнашивает систему; без точек измерения контур горячей воды трудно сбалансировать | common-practice | `level-water-layout`, `csemag-dhw-balancing` |

## Электричество
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| U7 | УЗО ≤ 30 мА — дополнительная защита человека; оно не заменяет автомат и заземление | common-practice | `abb-rcd-home` |
| U8 | Заземлитель в бетоне: замкнутое кольцо, соединённое с арматурой, не менее 5 см бетона вокруг | manufacturer | `obo-earthing-guide` |
| U9 | **Если между бетоном и грунтом мембрана или утеплитель, нужен кольцевой заземлитель снаружи или под фундаментом** | manufacturer | `obo-earthing-guide` |
| U10 | На стройке УЗО проверяют ежедневно; оно видит не все неисправности | common-practice | `hse-electricity-buildings` |
| U21 | Сдача — это осмотр, измерения, сертификат и надписи; кнопка «Тест» не заменяет прибор | regulation (Англия) | `ad-p-electrical`, `iet-rcd-testing` |

## Воздух, климат, пожар, солнце
| Код | Факт | ClaimKind | Источник |
|---|---|---|---|
| U11 | Воздух идёт из комнат к вытяжке в мокрых зонах, поэтому под дверью нужен проход | regulation (руководство, Англия) | `ad-f-ventilation` |
| U12 | Герметичному дому нужна продуманная вентиляция; механическую систему измеряют и налаживают | common-practice | `level-ventilation`, `ad-f-ventilation` |
| U13 | Тепловая масса летом помогает, только если тепло потом удаляют | physics | `level-thermal-mass`, `concrete-centre-thermal-mass` |
| U14 | Низкое солнце востока и запада затенить труднее, чем полуденное | physics | `level-shading` |
| U15 | Шум идёт по воздуху и по конструкции; планировка — первый и дешёвый инструмент | common-practice | `level-noise` |
| U16 | Есть обходные пути звука, и воздуховод через стену портит изоляцию | common-practice | `ad-e-sound`, `level-noise` |
| U18 | Контуры тёплого пола испытывают до стяжки; стыки в стяжке не прячут; прогрев — до чистового пола | common-practice | `pbc-ufh-screeds` |
| U19 | Сплит-системе нужны отвод конденсата, правильная заправка и чистка | common-practice | `basc-mini-split` |
| U26 | Трасса сплит-системы: газовая и жидкостная медные трубы рядом, у каждой своя изоляция, сверху общая лента. Кабель и дренажный шланг часто в той же связке, шланг снизу | manufacturer | `daikin-wall-install`, `mitsubishi-wall-install` |
| U20 | Выработка зависит от наклона, азимута, теней, потерь и нагрева; без продува модуль горячее до 15 °C | physics | `pvgis-manual` |
| U22 | Датчик дыма: каждая спальня, рядом со спальнями, каждый уровень; проверка ежемесячно, замена раз в 10 лет | common-practice | `usfa-smoke-alarms` |
| U23 | Частный заказчик обычно не ведёт безопасность сам, но должен знать, кто отвечает | regulation (Великобритания) | `hse-domestic-clients` |
| U24 | В термосифоне бак выше коллектора; вес проверяет инженер, проходки герметизируют | common-practice | `basc-thermosiphon` |

## Ошибки новичков
- «Чем круче канализация, тем лучше» и «вентиляция стояка нужна от запаха». Главная задача вентиляции — сохранить затворы (U1, U2).
- «УЗО делает заземление ненужным» (U7).
- «Арматура в плите всегда заземляет дом». Мембрана отделяет её от грунта (U9).
- «Бак на 45 °C экономит без последствий» (U6).
- «Кондиционер проветривает». Обычный сплит охлаждает воздух комнаты, а не заменяет вентиляцию.
- «Испытали давлением — значит, систему наладили» (U18).

## Опасные упрощения
- Не давать схему, по которой можно собрать щит: показывать назначение и зоны ответственности электрика.
- Не советовать горячую воду 60 °C без смесителя, ограничивающего температуру: ожог (U4a, U6).
- Не изображать подключённые панели обесточенными «выключателем в доме»: на свету модуль сам даёт напряжение.
- Числа Англии, США и Новой Зеландии подписывать регионом.

## Не проверено
- Система заземления сети на Кипре, требуемое сопротивление заземлителя и правила EAC: взять из `cyprus.json` или у кипрского электрика.
- Прежние страницы Energy Saver (US DOE) не открылись. CDC, NFPA и `electrical-installation.org` не дали доступ или текст; на них ссылок нет.
- Разделы WBDG по кровлям, акустике и сдаче отдали пустую страницу.
- Не проверены требования к пожарным датчикам на Кипре и значения расширительного бака и предохранительного клапана.
- Руководство OBO основано на старой редакции DIN 18014; действующую (2023) мы не читали.

## Электрика: дополнение от 2026-12-31

| Что | Источник | Где используется |
|---|---|---|
| Таблица потерь медного кабеля, мВ на ампер и метр | `cable-size-guide` (справочник сообщества) | этап 26, шаг `cable` |
| Пределы потерь 3 % для света и 5 % для остального (Британия) | `niceic-voltage-drop` | этап 26, шаг `cable` |
| Розетка не ближе 2,5 м от зоны 1 (действующая форма; в текстах 2013 и 2019 годов 3 м); вентилятор IPX4 (Британия) | `iet-inspection-forms`, `iet-bathroom-faq` | этап 26, шаг `bathroom` |
| Скачки напряжения и выбор владельца (Британия) | `iet-spd` | этап 26, теория |
| Порядок измерений, изоляция не меньше 1 МОм | `lv-testing-guide` | этап 26, шаг `tests` |
| Сухой грунт увеличивает сопротивление заземлителя | `iet-tt-electrode` | этап 26, теория |

Не найдено в открытом виде: кипрские требования к зонам ванной, к защите от перенапряжений и к сопротивлению заземлителя;
страница EAC о пределе однофазного подключения не открылась (404), поэтому число в курс не попало.

## Foam under floor heating (2027-01-02)

Question: does EPS under the heating pipes suffer from heat, and would XPS be better?

- Order confirmed: insulation on the concrete, pipes on it, screed around them (NHBC Foundation, UK). Source water 35–45 °C;
  the house uses 30–40 °C (teaching value).
- Jablite floor EPS: up to 80 °C. Sikatherm XPS 300 SL: up to +75 °C. Heat is no reason to change EPS for XPS.
- Load: BEWI allows EPS 70 in homes under a sand and cement screed of 65 mm or more, EPS 150 under a 35 mm flowing screed.
  That table is for BEWI's own 16–20 mm pipe boards, 1.5 kN/m² and a 2 kN point load, so it is indirect; Jablite names its
  grade 70 for homes under a screed over the slab. The house: EPS 70 under 75 mm. The plan keeps EPS.
- Found missing and added to the estimate: polyethylene film between the boards and the screed (Timoleon TX 106). The edge
  strip is still not counted: no catalogue item.
- Cyprus: one seller's specification puts insulation under the screed of every floor and has water floor heating; the
  material is not named. HHP Residences (Nicosia) has a similar roof order; the purpose of its 4 mm membrane is not
  stated, gravel is not mentioned. No count of what is usual was found.
- Not found: a Cypriot rule on the grade of floor insulation; long-term creep of EPS 70 under a heated screed.
