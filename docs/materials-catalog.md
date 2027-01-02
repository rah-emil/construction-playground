# Catalogue of materials, tools, works and prices

Entry file: `src/catalog/index.ts`. Pure data: no Vue, no Babylon, no network.

| What | Where | Count |
|---|---|---|
| Material cards | `src/catalog/materials/*.ts`, grouped by topic | 86 |
| Tools | `src/catalog/tools/{measuring,site,finishing}.ts` | 50 |
| Works, equipment | `src/catalog/works/` | 54 + 8 |
| Tool photos, their licences | `src/catalog/tools/photos.ts`, files in `public/photos/tools` | 48 |
| Material photos, their licences | `src/catalog/materials/photos.ts`, files in `public/photos/materials` | 132, for 76 materials |
| Tool prices of shops and hire companies | `src/catalog/tools/offers.ts` | 96 |
| Explanations of properties | `src/catalog/properties`, sources `src/education/references/properties.json` | 28 guides |
| Units, block formats, consumption rates | `src/catalog/units.ts` | |
| Demo prices | `src/catalog/prices.ts` | one per item, 148 |
| Demo products and suppliers | `src/catalog/products.ts` | 13 products, 3 suppliers |
| Importer of supplier offers | `src/catalog/import.ts` | |
| Sources | `src/education/references/materials.json`, ids start with `mat-` | 36 |

## Properties
- `source` is a reference id or `'typical'`. A reference id means the value was read in that source, for the product named in
  the text. `'typical'` means a generic textbook range: it was **not** checked against a source.
- `numeric` is one representative number for calculators, `value` is what the reader sees.
- A missing property means "not known", never zero.
- Every property has two explanations in `src/catalog/properties`, and a test fails when one is missing:
  - `meanings.ts`: what this value means for this material, shown beside the value on its card. `{weight}` and `{heat}` are
    calculated from `numeric`, so they follow the value; other numbers in the text must be changed by hand with the value.
  - `guides.ts`: what the property is, which way is better and when, a scale with familiar things, what it does not say.
    Shown at `#/properties/<id>`. `index.ts` links the label of a property to its guide.
- The reaction to fire class belongs to a tested product or system. Write "не горит" without a class when no product is named.

## How quantities become a price
```
bought  = net quantity x (1 + wasteFactor)
packs   = ceil(bought / packSize)
cost    = packs x price        (materials: the price is per pack)
cost    = quantity x price     (works and equipment: the price is per unit, no waste)
```
Teaching example, XPS: 14.4 m3 net, waste 5 %, pack 0.3 m3 -> 15.12 m3 -> 51 packs x 57 EUR = 2907 EUR.

The take-off must use the unit from `units.ts` (`unitOf(id)`). Decisions that are easy to miss:

| Item | Rule |
|---|---|
| Insulation | m3, because the thickness is a parameter of the house |
| Bitumen and PVC membrane | m2 of **one layer**: two layers = double area |
| Formwork plywood, timber | contact m2 / m3 for **one use**; reuse is already in the price |
| Blocks | pieces from `BLOCK_FORMATS.perM2`; a thin partition = equivalent pieces by thickness |
| Crushed stone, sand | volume in place; compaction is in the waste factor |
| Sealant, foam | metres of joint |
| Windows | m2 of opening. Doors: pieces |
| Refrigerant pipe | metres of the insulated pair |
| Props, scaffold | m2 for one casting / for the whole rental period |
| PV work | per module |
| Pool | one teaching set, not a take-off |

## Units, packs and waste
| id | Material | Unit | Pack | Pack size | Waste |
|---|---|---|---|---|---|
| `ready-mix-concrete` | Товарный бетон | m3 | 0,5 м³ с доставкой миксером | 0.5 | 3 % |
| `lean-concrete` | Тощий бетон (подбетонка) | m3 | 0,5 м³ с доставкой миксером | 0.5 | 5 % |
| `rebar-b500` | Арматура B500 | kg | пачка 100 кг | 100 | 5 % |
| `tie-wire` | Вязальная проволока | kg | моток 5 кг | 5 | 5 % |
| `rebar-spacer` | Фиксатор защитного слоя | pcs | мешок 100 шт. | 100 | 5 % |
| `formwork-plywood` | Опалубочная фанера | m2 | лист 2,5 × 1,25 м (цена за один оборот) | 3.125 | 10 % |
| `formwork-timber` | Доска и брус для опалубки | m3 | пачка 0,1 м³ (цена за один оборот) | 0.1 | 10 % |
| `crushed-stone` | Щебень | m3 | м³ с доставкой | 1 | 20 % |
| `sand` | Песок | m3 | м³ с доставкой | 1 | 15 % |
| `geotextile` | Геотекстиль | m2 | рулон 2 × 50 м | 100 | 12 % |
| `pe-membrane` | Полиэтиленовая плёнка | m2 | рулон 4 × 25 м | 100 | 15 % |
| `bitumen-membrane` | Битумно-полимерная мембрана | m2 | рулон 1 × 10 м | 10 | 15 % |
| `bitumen-primer` | Битумный праймер | l | ведро 20 л | 20 | 5 % |
| `pvc-membrane` | ПВХ-мембрана для кровли | m2 | рулон 2 × 20 м | 40 | 10 % |
| `drainage-pipe` | Дренажная труба | m | бухта 50 м | 50 | 5 % |
| `vapour-barrier` | Пароизоляция | m2 | рулон 1,5 × 50 м | 75 | 12 % |
| `liquid-waterproofing` | Обмазочная гидроизоляция | kg | комплект 20 кг | 20 | 8 % |
| `sealing-tape` | Гидроизоляционная лента | m | рулон 10 м | 10 | 10 % |
| `roof-gravel` | Кровельный гравий | m3 | м³ с подъёмом на кровлю | 1 | 5 % |
| `xps` | Экструдированный пенополистирол (XPS) | m3 | пачка 0,3 м³ | 0.3 | 5 % |
| `eps` | Пенополистирол (EPS, пенопласт) | m3 | пачка 0,3 м³ | 0.3 | 5 % |
| `mineral-wool` | Минеральная вата (каменная) | m3 | пачка 0,24 м³ | 0.24 | 6 % |
| `hollow-clay-block` | Пустотелый керамический блок | pcs | поддон 80 шт. | 80 | 5 % |
| `aac-block` | Газобетонный блок | pcs | поддон 48 шт. | 48 | 5 % |
| `concrete-block` | Бетонный пустотелый блок | pcs | поддон 60 шт. | 60 | 5 % |
| `masonry-mortar` | Кладочный раствор | kg | мешок 25 кг | 25 | 10 % |
| `thin-bed-adhesive` | Клей для газобетона | kg | мешок 25 кг | 25 | 8 % |
| `precast-lintel` | Сборная перемычка | m | длина с шагом 0,25 м | 0.25 | 0 % |
| `wall-tie` | Связь кладки с каркасом | pcs | коробка 50 шт. | 50 | 3 % |
| `cement-plaster` | Цементная штукатурка | kg | мешок 25 кг | 25 | 10 % |
| `gypsum-plaster` | Гипсовая штукатурка | kg | мешок 30 кг | 30 | 8 % |
| `gypsum-board` | Гипсокартон | m2 | лист 1,2 × 2,5 м | 3 | 10 % |
| `cement-screed` | Цементная стяжка | m3 | 0,5 м³ с подачей | 0.5 | 5 % |
| `tile-adhesive` | Плиточный клей C2TE | kg | мешок 25 кг | 25 | 8 % |
| `tile-grout` | Затирка для швов | kg | мешок 5 кг | 5 | 10 % |
| `wall-putty` | Шпаклёвка | kg | мешок 15 кг | 15 | 8 % |
| `interior-paint` | Интерьерная краска | l | ведро 10 л | 10 | 7 % |
| `etics-adhesive` | Клеевой и базовый состав ETICS | kg | мешок 25 кг | 25 | 8 % |
| `fibreglass-mesh` | Фасадная стеклосетка | m2 | рулон 1 × 50 м | 50 | 15 % |
| `facade-render` | Декоративная фасадная штукатурка | kg | ведро 25 кг | 25 | 7 % |
| `porcelain-tile` | Керамогранит | m2 | коробка 1,44 м² | 1.44 | 10 % |
| `ceramic-wall-tile` | Керамическая плитка для стен | m2 | коробка 1,5 м² | 1.5 | 10 % |
| `laminate` | Ламинат | m2 | пачка 2,22 м² | 2.22 | 8 % |
| `engineered-wood` | Инженерная доска (паркетная) | m2 | пачка 2,0 м² | 2 | 8 % |
| `aluminium-window` | Алюминиевое окно со стеклопакетом | m2 | изготовление по размеру, шаг 0,1 м² | 0.1 | 0 % |
| `external-door` | Наружная дверь | pcs | комплект с коробкой | 1 | 0 % |
| `internal-door` | Межкомнатная дверь | pcs | комплект с коробкой | 1 | 0 % |
| `sealant` | Герметик | m | картридж 300 мл (около 8 м шва) | 8 | 10 % |
| `pu-foam` | Монтажная пена | m | баллон 750 мл (около 15 м шва) | 15 | 10 % |
| `roof-drain` | Кровельная воронка | pcs | шт. | 1 | 0 % |
| `pvc-sewer-pipe` | Канализационная труба ПВХ | m | труба 3 м | 3 | 8 % |
| `inspection-chamber` | Смотровой колодец | pcs | комплект с крышкой | 1 | 0 % |
| `pex-pipe` | Труба из сшитого полиэтилена (PEX) | m | бухта 50 м | 50 | 5 % |
| `pipe-insulation` | Трубная изоляция | m | трубка 2 м | 2 | 5 % |
| `underfloor-pipe` | Труба тёплого пола | m | бухта 200 м | 200 | 5 % |
| `toilet` | Унитаз | pcs | комплект | 1 | 0 % |
| `washbasin` | Умывальник со смесителем | pcs | комплект | 1 | 0 % |
| `shower-set` | Душевой комплект | set | комплект | 1 | 0 % |
| `copper-cable` | Медный кабель | m | бухта 100 м | 100 | 10 % |
| `conduit` | Гофрированная труба для кабеля | m | бухта 50 м | 50 | 8 % |
| `distribution-board` | Распределительный щит | pcs | щит в сборе | 1 | 0 % |
| `earthing-conductor` | Проводник заземления | m | бухта 50 м | 50 | 5 % |
| `socket-switch` | Розетка или выключатель | pcs | шт. с коробкой и рамкой | 1 | 0 % |
| `luminaire` | Светильник LED | pcs | шт. | 1 | 0 % |
| `data-cable` | Кабель витая пара | m | бухта 100 м | 100 | 10 % |
| `smoke-detector` | Датчик дыма | pcs | шт. | 1 | 0 % |
| `ventilation-duct` | Воздуховод | m | труба 3 м | 3 | 8 % |
| `ventilation-fan` | Вытяжной вентилятор | pcs | шт. | 1 | 0 % |
| `split-ac` | Сплит-система (кондиционер) | set | комплект: внутренний и наружный блок | 1 | 0 % |
| `refrigerant-pipe` | Медная трасса кондиционера | m | бухта 25 м (пара) | 25 | 5 % |
| `solar-collector` | Солнечный коллектор | pcs | коллектор около 2 м² | 1 | 0 % |
| `hot-water-tank` | Бак горячей воды | pcs | бак 160–200 л | 1 | 0 % |
| `cold-water-tank` | Бак холодной воды | pcs | бак около 500 л | 1 | 0 % |
| `pressure-set` | Насос с гидробаком | set | комплект | 1 | 0 % |
| `water-heater-switch` | Выключатель нагрева воды | pcs | шт. с коробкой и рамкой | 1 | 0 % |
| `pv-module` | Фотоэлектрический модуль | pcs | модуль | 1 | 0 % |
| `pv-inverter` | Инвертор PV | pcs | шт. | 1 | 0 % |
| `parapet-coping` | Крышка парапета | m | элемент 2 м | 2 | 5 % |
| `kitchen-unit` | Кухонный гарнитур | m | модуль 0,6 м | 0.6 | 0 % |
| `concrete-paver` | Тротуарная плитка | m2 | м² | 1 | 7 % |
| `kerb-stone` | Бордюрный камень | m | камень 1 м | 1 | 3 % |
| `temporary-fence` | Временное ограждение | m | секция 3,5 м (аренда на стройку) | 3.5 | 0 % |
| `metal-fence` | Металлическая ограда | m | панель 2,5 м со столбом | 2.5 | 2 % |
| `plant` | Растение | pcs | шт. в контейнере | 1 | 5 % |
| `drip-irrigation` | Капельный полив | m | бухта 50 м | 50 | 5 % |
| `pool-shell` | Чаша бассейна | set | комплект (учебный) | 1 | 0 % |

Units of works and equipment: `WORK_UNITS`, `EQUIPMENT_UNITS`. Consumption rates (plaster, adhesive, paint and so on):
`CONSUMPTION`. Pack sizes, waste and most rates are teaching values of a plausible size, not data of one product.

## Prices
Every built-in price is **invented**: `demo: true`, region "Кипр (демо)", date 2026-12-31. The interface must show this.
`getPrice(id)` returns the base price used by the estimate. `SUPPLIER_OFFERS` are alternatives for the catalogue page
(category -> type -> product -> supplier -> offer) and are not used by the estimate. Suppliers are fictional; never put a
real shop name on an invented price.

## Photos
`CatalogPhoto` (`src/domain/catalog.ts`) and `CatalogPhoto.vue` serve the whole catalogue. Rules for a new photo:
- Licence: CC0, public domain, CC BY or CC BY-SA, read on the page of the file. Author, licence and source are shown below it.
- A real photo, opened and compared with the card. No generated pictures. No free photo: leave it out, the pictogram stays.
- `public/photos/<group>/<id>.webp`, at most 960 px, and `small/<id>.webp`, 112 x 112 px, for the list.
- Any change besides the size goes into `edit`.

No free photo was found for `cover-meter` and `hot-air-welder`.

A material has up to two photos, `<id>-item.webp` (the material itself) and `<id>-use.webp` (the same material at work). The
list shows the first one there is, so only that one has a small copy. When the author of a photo does not name the grade or
the composition, the caption says so. No free photo was found for `liquid-waterproofing`,
`sealing-tape`, `parapet-coping`, `thin-bed-adhesive`, `precast-lintel`, `wall-tie`, `etics-adhesive`, `fibreglass-mesh`,
`pressure-set` and `aluminium-window`.

## Tool prices
Every offer in `offers.ts` was read on the seller's own page. VAT is `not-stated` unless the seller says otherwise. An offer from
another country is marked on the card. The estimate does not use these prices. Hire companies in Cyprus rarely publish
rates: for cranes, concrete pumps, mixer trucks, drilling rigs, facade scaffold and survey instruments none was found.

## Importing real offers
`importOffers(json)` checks a prepared JSON file and returns `{ offers, errors }`. It does not download or scrape anything and
does not change `PRICES`: the caller decides what to do with valid offers. The format is described at the top of `import.ts`.
Every offer needs an item id, the catalogue unit, amount, currency EUR, region, source, date, price type and `demo`.
The supplier's pack is converted to the pack of the card. Before importing from a real shop, check that its terms allow it.

## Adding a material
1. Request the id in `src/catalog/ids.ts`.
2. Add the unit in `units.ts`, the card in the right file of `materials/`, a price in `prices.ts`. TypeScript and the tests in
   `tests/unit/catalog` report what is missing.
3. Open every new source and record it before citing it. No source: use `'typical'` with a range, or leave the value out.
