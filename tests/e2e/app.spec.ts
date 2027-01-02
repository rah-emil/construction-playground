import { expect, test, type Page } from '@playwright/test'

/** Fails the test on any console error or uncaught exception. */
test.beforeEach(({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  Object.assign(page, { collectedErrors: errors })
})
test.afterEach(({ page }) => {
  expect((page as Page & { collectedErrors: string[] }).collectedErrors).toEqual([])
})

const id = (page: Page, testId: string) => page.getByTestId(testId)

async function open(page: Page, path: string) {
  await page.goto(`/#${path}`)
  await page.waitForFunction(() => window.__cp?.ready === true)
}

/** Share of pixels that differ from the top-left corner: an empty scene is one flat colour. */
async function sceneVariety(page: Page): Promise<number> {
  const shot = (await id(page, 'scene-canvas').screenshot()).toString('base64')
  return page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 160
    canvas.height = 100
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0, 160, 100)
    const pixels = context.getImageData(0, 0, 160, 100).data
    const colours = new Set<number>()
    for (let i = 0; i < pixels.length; i += 4)
      colours.add(((pixels[i]! >> 4) << 8) | ((pixels[i + 1]! >> 4) << 4) | (pixels[i + 2]! >> 4))
    return colours.size
  }, shot)
}

test('starts on the first lesson with a rendered scene', async ({ page }) => {
  await open(page, '/')
  await expect(id(page, 'stage-title')).toContainText('Знакомство с домом')
  await expect(id(page, 'theory')).toContainText(/\S{4,}/)
  await expect.poll(() => sceneVariety(page)).toBeGreaterThan(20)
})

test('opens a late stage directly with everything built before it', async ({ page }) => {
  await open(page, '/learn/30-tiles-floors-paint')
  await expect(id(page, 'stage-title')).toContainText('Плитка')
  const meshes = await page.evaluate(() => window.__cp!.stats()!.meshes)
  expect(meshes).toBeGreaterThan(20)
})

test('walks through substages forwards and back', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await id(page, 'substage-next').click()
  await expect(page).toHaveURL(/read-ground/)
  await id(page, 'substage-next').click()
  await expect(page).toHaveURL(/gravel/)
  await id(page, 'substage-prev').click()
  await expect(page).toHaveURL(/read-ground/)
})

test('shows material, quantity and cost of a selected element', async ({ page }) => {
  await open(page, '/explore')
  await page.evaluate(() => window.__cp!.pickElement('column.B2'))
  const panel = id(page, 'element-panel')
  await expect(panel).toContainText('Колонна')
  await expect(panel).toContainText('м³')
  await expect(panel).toContainText('€')
})

test('selects an element with a real click on the canvas', async ({ page }) => {
  await open(page, '/explore')
  await page.waitForTimeout(1200)
  const box = (await id(page, 'scene-canvas').boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(id(page, 'element-panel')).toContainText(/м²|м³|шт|кг| м/)
})

test('names the material of a demonstration body, by a list and by a click on the model', async ({
  page,
}) => {
  await open(page, '/learn/01-house-overview/technologies')
  await id(page, 'step-samples').getByRole('button', { name: 'Листовая обшивка: OSB' }).click()
  const card = id(page, 'element-card')
  await expect(card).toContainText('щепки')
  await expect(card).toContainText('в смету не входит')
  await id(page, 'element-close').click()
  await expect(card).toBeHidden()
  // The catalogue's general replacements may be wrong for the one use a sample shows.
  await id(page, 'step-samples').getByRole('button', { name: 'Заполнение каркаса' }).click()
  await expect(card).toContainText('Пустотелый керамический блок')
  await expect(card).not.toContainText('Чем заменяют')
  await id(page, 'element-close').click()
  await expect(card).toBeHidden()
  // The camera has to stand still first. The point lies on the sheet, below its label.
  await restingDistance(page)
  const box = (await id(page, 'scene-canvas').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.13, box.y + box.height * 0.76)
  await expect(card).toContainText('Листовая обшивка: OSB')
})

test('a click on a teaching arrow selects the part of the house behind it', async ({ page }) => {
  await open(page, '/learn/01-house-overview/skeleton')
  await restingDistance(page)
  const box = (await id(page, 'scene-canvas').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.417, box.y + box.height * 0.469)
  await expect(id(page, 'element-card')).toContainText('Балка')
  await expect(id(page, 'element-card')).not.toContainText('учебный образец')
})

const cameraDistance = (page: Page) => page.evaluate(() => window.__cp!.cameraDistance()!)

/** The camera has to stand still first: a new scene may still fly to its view. */
async function restingDistance(page: Page): Promise<number> {
  let last = -1
  await expect
    .poll(async () => {
      const before = last
      last = await cameraDistance(page)
      return Math.abs(last - before) < 1e-6
    })
    .toBe(true)
  return last
}

test('zooms the model with the buttons', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  const start = await restingDistance(page)
  await page.getByRole('button', { name: 'Приблизить модель' }).click()
  await expect.poll(() => cameraDistance(page)).toBeCloseTo(start / 1.3, 3)
  const back = page.getByRole('button', { name: 'Отдалить модель' })
  await back.click()
  await back.click()
  await expect.poll(() => cameraDistance(page)).toBeCloseTo(start * 1.3, 3)
})

test('a trackpad pinch zooms the model and not the page', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  const start = await restingDistance(page)
  await page.evaluate(() => {
    const seen: boolean[] = []
    Object.assign(window, { seen })
    // Whether the browser is still allowed to zoom the page; read after every other listener.
    for (const type of ['wheel', 'gesturestart', 'gesturechange', 'gestureend'])
      window.addEventListener(type, (event) => setTimeout(() => seen.push(event.defaultPrevented)), true)
  })
  const prevented = () => page.evaluate(() => (window as unknown as { seen: boolean[] }).seen)

  // Chrome, Edge, Firefox: a wheel with Ctrl. Over the model, then over a button above it.
  await id(page, 'scene-canvas').hover()
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -10)
  await expect.poll(() => cameraDistance(page)).toBeCloseTo(start / Math.exp(0.1), 3)
  await page.getByRole('button', { name: 'Приблизить модель' }).hover()
  await page.mouse.wheel(0, 10)
  await expect.poll(() => cameraDistance(page)).toBeCloseTo(start, 3)
  await page.keyboard.up('Control')
  await expect.poll(prevented).toEqual([true, true])

  // Safari: gesture events.
  await id(page, 'scene-canvas').evaluate((canvas) => {
    for (const [type, scale] of [
      ['gesturestart', 1],
      ['gesturechange', 1.2],
      ['gesturechange', 1.5],
      ['gestureend', 1.5],
    ] as const)
      canvas.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale }))
  })
  await expect.poll(() => cameraDistance(page)).toBeCloseTo(start / 1.5, 3)
  await expect.poll(prevented).toEqual([true, true, true, true, true, true])
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1)
})

test('hides and shows a layer', async ({ page }) => {
  await open(page, '/explore')
  await id(page, 'layers-toggle').click()
  const before = await sceneVariety(page)
  expect(before).toBeGreaterThan(20)
  const picture = async () => (await id(page, 'scene-canvas').screenshot()).toString('base64')
  const withRoof = await picture()
  await id(page, 'layer-roof').click()
  await expect.poll(async () => (await picture()) !== withRoof).toBe(true)
})

test('explains what a new scenario changes', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await id(page, 'scenario-select').selectOption({ label: 'Холодный континентальный' })
  if (!(await id(page, 'env-panel').isVisible())) await id(page, 'env-open').click()
  await expect(id(page, 'env-changes')).toContainText(/промерзан/i)
})

test('changes climate and soil independently', async ({ page }) => {
  await open(page, '/learn/06-geology-geotechnics')
  await id(page, 'env-open').click()
  const climate = await id(page, 'climate-select').inputValue()
  await id(page, 'soil-select').selectOption('rock')
  await expect(id(page, 'climate-select')).toHaveValue(climate)
  await expect(id(page, 'env-changes')).toContainText(/скал/i)
})

test('solves a task and a quiz, keeps the progress after a reload', async ({ page }) => {
  await open(page, '/learn/17-foundation/summary')
  await id(page, 'task-open-0').click()
  await id(page, 'task-option-more-gravel').click()
  await id(page, 'task-check').click()
  await expect(id(page, 'task-result')).toContainText('просядет')
  await id(page, 'task-retry').click()
  await id(page, 'task-option-stop').click()
  await id(page, 'task-check').click()
  await expect(id(page, 'task-result')).toContainText('Проект рассчитан на другой грунт')

  await id(page, 'step-done').check()
  const correct = [1, 2, 1, 0, 2, 0]
  for (const [question, option] of correct.entries())
    await id(page, `quiz-option-${question}-${option}`).click()
  const check = page.getByRole('button', { name: /провер/i })
  if (await check.isVisible()) await check.click()
  await expect(id(page, 'quiz-result')).toContainText('6')

  const progress = await id(page, 'progress-value').textContent()
  await page.waitForTimeout(1500) // debounced save
  await page.reload()
  await page.waitForFunction(() => window.__cp?.ready === true)
  await expect(id(page, 'progress-value')).toHaveText(progress!)
})

test('takes the test of a part twice, with a reload in the middle', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await id(page, 'test-link-E').click()
  await expect(page.locator('[aria-current="page"][data-testid^="stage-link-"]')).toHaveCount(0)
  await id(page, 'test-begin').click()
  const questions = page.locator('fieldset')
  await expect(questions).toHaveCount(12)
  const first = await questions.locator('legend').allTextContents()
  const answer = (index: number) => questions.nth(index).getByRole('radio').first().check()
  for (let index = 0; index < 5; index++) await answer(index)
  await page.waitForTimeout(1500) // debounced save
  await page.reload()
  await expect(id(page, 'test-answered')).toContainText('5 из 12')
  expect(await questions.locator('legend').allTextContents()).toEqual(first)
  for (let index = 5; index < 12; index++) await answer(index)
  await id(page, 'test-check').click()

  const score = id(page, 'test-result').getByRole('heading', { level: 2 })
  await expect(score).toContainText(/ из 12/)
  await expect(score).toBeFocused()
  const text = await score.textContent()
  await id(page, 'test-lesson').first().click()
  await expect(page).toHaveURL(/\/learn\/1[678]-/)
  await expect(id(page, 'theory')).toBeVisible()
  await page.goBack()
  await expect(score).toHaveText(text!)

  await id(page, 'test-restart').click()
  await expect(questions).toHaveCount(12)
  const second = await questions.locator('legend').allTextContents()
  const plain = (legend: string) => legend.replace(/^\d+\. /, '')
  expect(second.map(plain).filter((legend) => first.map(plain).includes(legend))).toEqual([])
})

test('two tabs keep the progress of both', async ({ page, context }) => {
  const other = await context.newPage()
  await open(page, '/learn/17-foundation')
  await open(other, '/learn/19-concrete-frame')
  const stateOf = (tab: Page, stage: string) => id(tab, `stage-link-${stage}`).locator('.bubble')

  await id(page, 'tick-gravel').check()
  // The other tab shows it without a reload, then saves its own progress on top.
  await expect(stateOf(other, '17-foundation')).toHaveAttribute('data-state', 'started')
  await id(other, 'tick-overview').check()
  await expect(stateOf(page, '19-concrete-frame')).toHaveAttribute('data-state', 'started')
  await other.close()

  await page.reload()
  await page.waitForFunction(() => window.__cp?.ready === true)
  await expect(page).toHaveURL(/17-foundation/)
  for (const stage of ['17-foundation', '19-concrete-frame'])
    await expect(stateOf(page, stage)).toHaveAttribute('data-state', 'started')
})

test('saves a change made right before the page is closed', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await page.waitForTimeout(1000)
  await id(page, 'tick-gravel').check()
  const progress = await id(page, 'progress-value').textContent()
  await page.reload()
  await page.waitForFunction(() => window.__cp?.ready === true)
  await expect(id(page, 'progress-value')).toHaveText(progress!)
})

test('replaces an unknown step in the address', async ({ page }) => {
  await open(page, '/learn/17-foundation/no-such-step')
  await expect(page).toHaveURL(/\/learn\/17-foundation\/?$/)
})

test('opens a step from the list with its theory and does not tick it', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await page.locator('a[href$="/learn/17-foundation/gravel"]').first().click()
  await expect(id(page, 'step-title')).toContainText('2. Щебёночная')
  await expect(id(page, 'theory')).toContainText(/\S{4,}/)
  await expect(id(page, 'tick-gravel')).not.toBeChecked()
  await id(page, 'step-done').check()
  await expect(id(page, 'tick-gravel')).toBeChecked()
})

test('returns to the same place of a step', async ({ page }) => {
  await open(page, '/learn/17-foundation/gravel')
  const body = page.locator('#lesson-body')
  const place = () => body.evaluate((element) => element.scrollTop)
  await body.evaluate((element) => (element.scrollTop = 300))
  await id(page, 'substage-next').click()
  await expect.poll(place).toBe(0)
  await id(page, 'substage-prev').click()
  await expect.poll(place).toBe(300)
})

test('explains a term in place and opens the glossary in a new tab', async ({ page, context }) => {
  await open(page, '/learn/17-foundation')
  await id(page, 'theory').locator('.term').first().click()
  const [glossary] = await Promise.all([context.waitForEvent('page'), id(page, 'term-open').click()])
  await expect(glossary).toHaveURL(/\/glossary\//)
  await expect(page).toHaveURL(/17-foundation/)
  await expect(id(page, 'lesson-note')).toBeVisible()
})

test('shows an element over the lesson and returns to it', async ({ page }) => {
  await open(page, '/learn/17-foundation/gravel')
  await id(page, 'step-elements').getByRole('button').first().click()
  await expect(id(page, 'element-card')).toContainText('м³')
  await id(page, 'element-close').click()
  await expect(id(page, 'element-card')).toHaveCount(0)
  await expect(id(page, 'step-panel')).toBeVisible()
})

test('keeps a find task open when its page is clicked again', async ({ page }) => {
  await open(page, '/learn/01-house-overview/summary')
  const summary = page.locator('a[href$="/learn/01-house-overview/summary"]').first()
  const tasks = page.locator('[data-testid^="task-open-"]')
  for (let i = 0; i < (await tasks.count()); i++) {
    await tasks.nth(i).click()
    if ((await id(page, 'task').getAttribute('data-task-type')) === 'find') break
  }
  await expect(id(page, 'task')).toHaveAttribute('data-task-type', 'find')
  await summary.click()
  await page.evaluate(() => window.__cp!.pickElement('column.B2'))
  await expect(id(page, 'element-card')).toHaveCount(0)
  await expect(id(page, 'task')).toBeVisible()
})

test('closes the element card by a link to the page under it', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await page.evaluate(() => window.__cp!.pickElement('column.B2'))
  await expect(id(page, 'element-card')).toBeVisible()
  await page.locator('a[aria-current="step"]').click()
  await expect(id(page, 'element-card')).toHaveCount(0)
})

test('returns the focus when the conditions are closed with Escape', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  await id(page, 'env-open').click()
  await expect(id(page, 'env-insulation')).toContainText('сейчас 8 см')
  await page.keyboard.press('Escape')
  await expect(id(page, 'env-panel')).toHaveCount(0)
  await expect(id(page, 'env-open')).toBeFocused()
})

test('exports the estimate as CSV and JSON', async ({ page }) => {
  await page.goto('/#/budget')
  await expect(id(page, 'budget-total')).toContainText('€')
  const read = async (testId: string) => {
    const [download] = await Promise.all([page.waitForEvent('download'), id(page, testId).click()])
    const chunks: Buffer[] = []
    for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer)
    return Buffer.concat(chunks).toString('utf8')
  }
  const csv = await read('export-csv')
  expect(csv.split('\n').length).toBeGreaterThan(60)
  expect(csv).toContain(';')
  const json = JSON.parse(await read('export-json')) as object
  expect(JSON.stringify(json)).toContain('ready-mix-concrete')
})

test('runs an experiment with the shared model', async ({ page }) => {
  await open(page, '/playground')
  const list = page.locator('[data-testid^="experiment-"]:not([data-testid="experiment-control"])')
  expect(await list.count()).toBeGreaterThanOrEqual(6)
  await list.first().click()
  await expect(id(page, 'experiment')).toBeVisible()
})

test('compares two variants and frees the second scene', async ({ page }) => {
  await open(page, '/compare')
  await expect(id(page, 'scene-canvas-b')).toBeVisible()
  await expect(id(page, 'compare-metrics')).toContainText('Бетон')
  await id(page, 'mode-explore').click()
  await expect(id(page, 'scene-canvas-b')).toHaveCount(0)
})

test('does not leak meshes when stages are switched many times', async ({ page }) => {
  await open(page, '/learn/17-foundation')
  // The first outline creates one shared depth texture for good: have it before counting.
  const textures = () => page.evaluate(() => window.__cp!.stats()!.textures)
  await page.waitForTimeout(1500)
  const withoutOutline = await textures()
  await page.evaluate(() => window.__cp!.pickElement('terrain.topsoil-rest'))
  // Wait for the texture itself: a busy software renderer may need more than a fixed second.
  await expect.poll(textures).toBeGreaterThan(withoutOutline)
  await page.evaluate(() => window.__cp!.pickElement(null))
  await page.waitForTimeout(1500)
  const stats = async () => {
    const { meshes, geometries, materials, textures } = await page.evaluate(() => window.__cp!.stats()!)
    return JSON.stringify({ meshes, geometries, materials, textures })
  }
  // A software renderer needs longer than a graphics card: wait until the counts stop changing.
  const settled = async () => {
    let last = await stats()
    for (let same = 0; same < 3;) {
      await page.waitForTimeout(500)
      const next = await stats()
      same = next === last ? same + 1 : 0
      last = next
    }
    return last
  }
  const before = await settled()
  for (let round = 0; round < 4; round++)
    for (const stage of [
      '06-geology-geotechnics',
      '19-concrete-frame',
      '26-electrical',
      '33-landscape',
      '17-foundation',
    ]) {
      await page.evaluate((next) => (location.hash = `/learn/${next}`), stage)
      await page.waitForTimeout(350)
    }
  // A leak never returns to the first counts, a slow renderer only needs time to get there.
  await expect.poll(stats, { timeout: 60_000, intervals: [500] }).toBe(before)
  await expect.poll(() => sceneVariety(page)).toBeGreaterThan(20)
})

test('is readable on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#/learn/17-foundation')
  await expect(id(page, 'stage-title')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('says what a property means beside its value and opens the guide', async ({ page }) => {
  await page.goto('/#/materials/eps')
  const fire = id(page, 'material-properties').getByRole('row', { name: /Реакция на огонь/ })
  await expect(fire).toContainText('маленькое пламя')
  await fire.getByRole('link').click()
  await expect(page).toHaveURL(/\/properties\/reaction-to-fire$/)
  await expect(id(page, 'property-card')).toContainText('Классы от лучшего к худшему')
  await id(page, 'property-materials').getByRole('link', { name: /EPS/ }).click()
  await expect(page).toHaveURL(/\/materials\/eps$/)
})

test('orders the values of a property and fits them on a phone', async ({ page }) => {
  await page.goto('/#/properties/thermal-conductivity')
  const ordered = id(page, 'property-materials').first().getByRole('listitem')
  await expect(ordered.first()).toContainText('Монтажная пена')
  await expect(ordered.last()).toContainText('380')
  await expect(id(page, 'property-materials').last()).toContainText('Porotherm 30 Profi')
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of ['/properties/reaction-to-fire', '/materials/xps']) {
    await page.goto(`/#${path}`)
    await expect(id(page, path.includes('xps') ? 'material-card' : 'property-card')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  }
})
