import { readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const stages = readdirSync('src/education/stages')

/** Every stage and every substage opens without errors and with a non-empty scene. */
for (const stage of stages)
  test(`opens ${stage} and all its steps`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/#/learn/${stage}`)
    await page.waitForFunction(() => window.__cp?.ready === true)
    await expect(page.getByTestId('theory')).toContainText(/\S{4,}/)
    const next = page.getByTestId('substage-next')
    for (let step = 0; step < 15 && (await next.isEnabled()); step++) {
      await next.click()
      await expect.poll(() => page.evaluate(() => window.__cp!.stats()!.meshes)).toBeGreaterThan(0)
    }
    await expect(page.getByTestId('stage-error')).toHaveCount(0)
    expect(errors).toEqual([])
  })
