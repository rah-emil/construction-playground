import { describe, expect, it } from 'vitest'
import type { Reference } from '@/domain/common'
import type { GlossaryTerm } from '@/domain/education'
import { TheoryRenderer } from '@/services/markdown'

const term = (id: string, ru: string): GlossaryTerm => ({
  id,
  ru,
  en: id,
  definition: '',
  related: [],
  stageIds: [],
})
const renderer = new TheoryRenderer([
  term('rebar', 'Арматура'),
  term('slab', 'Фундаментная плита'),
  term('plate', 'Плита'),
])
const reference = { id: 'src-1', title: 'A "quoted" <b>title</b>', publisher: 'X' } as Reference

describe('theory renderer', () => {
  it('does not let HTML or script links through', () => {
    const html = renderer.render('<img src=x onerror=alert(1)> [x](javascript:alert(1))')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('href="javascript')
  })

  it('links a term once, in any case form, longest first, not in headings', () => {
    const html = renderer.render(
      '## Арматура\n\nСтержни арматуры лежат в фундаментной плите. Арматура ржавеет.',
    )
    expect(html.match(/data-term="rebar"/g)).toHaveLength(1)
    expect(html).toContain('>арматуры</a>')
    expect(html).toContain('data-term="slab"')
    expect(html).not.toContain('data-term="plate"')
    expect(html).toContain('<h2>Арматура</h2>')
    expect(html).toMatch(/<a class="term" href="#\/glossary\/rebar"[^>]*target="_blank"/)
  })

  it('numbers sources and survives unknown ones', () => {
    const html = renderer.render('Факт. [[ref:src-1]] Другой. [[ref:none]]', [reference])
    expect(html).toContain('data-ref="src-1"')
    expect(html).toContain('>1</button>')
    expect(html).not.toContain('<b>title')
    expect(html).toContain('data-missing')
  })

  it('turns claim marks into badges and leaves unknown marks as text', () => {
    const html = renderer.render('{{physics}} Тёплый воздух легче.\n\n{{magic}} Текст')
    expect(html).toContain('data-kind="physics"')
    expect(html).toContain('{{magic}}')
  })

  it('opens external links in a new tab', () => {
    expect(renderer.render('[x](https://example.com)')).toContain('rel="noopener noreferrer"')
  })
})
