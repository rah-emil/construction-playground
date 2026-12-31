import { describe, expect, it } from 'vitest'
import { BUDGET_VERDICTS, TOOL_BUDGET, TOOL_IDS, budgetMoments } from '@/catalog'
import type { BudgetText } from '@/domain/catalog'
import type { Substage } from '@/domain/education'
import { REFERENCES, STAGES, loadStage } from '@/education'

const budgets = Object.entries(TOOL_BUDGET)
const steps = new Map<string, Substage>()
for (const { id } of STAGES)
  for (const step of (await loadStage(id)).module.substages) steps.set(`${id}/${step.id}`, step)

describe('building on a tight budget', () => {
  it('has a note with known, opened sources for every tool', () => {
    expect(Object.keys(TOOL_BUDGET).sort()).toEqual([...TOOL_IDS].sort())
    for (const [id, budget] of budgets) {
      expect(Object.keys(BUDGET_VERDICTS), id).toContain(budget.verdict)
      expect(budget.cheaper.length, id).toBeGreaterThan(0)
      const texts: BudgetText[] = [budget.owner, ...budget.cheaper, budget.risk, budget.limit ?? []].flat()
      for (const item of texts) {
        expect((typeof item === 'string' ? item : item.text).length, id).toBeGreaterThan(10)
        if (typeof item === 'string') continue
        expect(item.referenceIds.length, id).toBeGreaterThan(0)
        for (const reference of item.referenceIds)
          expect(REFERENCES.get(reference)?.url, `${id}: ${reference}`).toMatch(/^https:/)
      }
    }
  })

  it('says where to stop when there is no substitute', () => {
    for (const [id, budget] of budgets) if (budget.verdict === 'never') expect(budget.limit, id).toBeTruthy()
  })

  it('quotes the common mistakes of the lessons word for word', () => {
    for (const [id, budget] of budgets)
      for (const { step, mistake } of budget.mistakes ?? [])
        expect(steps.get(step)?.commonMistakes.map((item) => item.mistake) ?? [], `${id} ${step}`).toContain(
          mistake,
        )
  })

  it('appears only in steps that use the tool', () => {
    for (const [id, budget] of budgets)
      for (const { step } of budget.moments) {
        expect(steps.get(step)?.tools ?? [], `${id} ${step}`).toContain(id)
        expect(budgetMoments(step).filter((item) => item.toolId === id)).toHaveLength(1)
      }
  })
})
