/**
 * Theory text -> safe HTML (raw HTML is disabled). On top of Markdown:
 * - glossary terms become links on their first use;
 * - [[ref:source-id]] becomes a numbered source badge;
 * - {{physics}} and other claim kinds become small badges.
 */
import MarkdownIt from 'markdown-it'
import type { ClaimKind, Reference } from '@/domain/common'
import type { GlossaryTerm } from '@/domain/education'
import { CLAIMS } from './format'

const LETTER = 'a-zа-яё0-9'
const MARK = /\[\[ref:([^\]\s]+)\]\]|\{\{([a-z-]+)\}\}/g

type Part = { text: string } | { html: string }

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Russian words change their endings: match the stem plus a short ending. */
function wordPattern(word: string): string {
  if (word.length < 5 || !/^[а-яё-]+$/.test(word)) return escapeRegExp(word)
  const stem = word.replace(/(ый|ий|ой|ая|яя|ое|ее|ые|ие|[аеёиоуыэюяйь])$/, '')
  return `${escapeRegExp(stem)}[а-яё]{0,3}`
}

function termPattern(term: string): RegExp {
  // "Мостик холода (тепловой мост)": only the part before the brackets.
  const words = term
    .toLowerCase()
    .replace(/\s*\(.*\)/, '')
    .trim()
    .split(/\s+/)
  return new RegExp(`(?<![${LETTER}])${words.map(wordPattern).join('\\s+')}(?![${LETTER}])`, 'i')
}

export class TheoryRenderer {
  private readonly markdown = new MarkdownIt({ html: false, linkify: true })
  private readonly escape = this.markdown.utils.escapeHtml
  private readonly terms: { id: string; pattern: RegExp }[]

  constructor(terms: readonly GlossaryTerm[]) {
    this.terms = [...terms]
      .sort((a, b) => b.ru.length - a.ru.length)
      .map((term) => ({ id: term.id, pattern: termPattern(term.ru) }))
    const { rules } = this.markdown.renderer
    rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>\n'
    rules.table_close = () => '</table></div>\n'
    rules.link_open = (tokens, index, options, _env, self) => {
      const token = tokens[index]!
      if (/^https?:/.test(String(token.attrGet('href') ?? ''))) {
        token.attrSet('target', '_blank')
        token.attrSet('rel', 'noopener noreferrer')
      }
      return self.renderToken(tokens, index, options)
    }
    // Only this class creates such tokens, their content is already escaped.
    rules.trusted_html = (tokens, index) => tokens[index]!.content
  }

  render(source: string, references: readonly Reference[] = []): string {
    const tokens = this.markdown.parse(source, {})
    const usedTerms = new Set<string>()
    let inHeading = false
    for (const block of tokens) {
      if (block.type === 'heading_open') inHeading = true
      if (block.type === 'heading_close') inHeading = false
      if (block.type !== 'inline' || !block.children) continue
      let linkDepth = 0
      block.children = block.children.flatMap((token) => {
        if (token.type === 'link_open') linkDepth++
        if (token.type === 'link_close') linkDepth--
        if (token.type !== 'text' || linkDepth > 0) return [token]
        const parts = this.splitMarks(token.content, references).flatMap((part) =>
          'html' in part || inHeading ? [part] : this.splitTerms(part.text, usedTerms),
        )
        return parts.map((part) => {
          const child = Object.assign(Object.create(Object.getPrototypeOf(token)) as typeof token, token)
          child.type = 'html' in part ? 'trusted_html' : 'text'
          child.content = 'html' in part ? part.html : part.text
          return child
        })
      })
    }
    return this.markdown.renderer.render(tokens, this.markdown.options, {})
  }

  private splitMarks(text: string, references: readonly Reference[]): Part[] {
    const parts: Part[] = []
    let last = 0
    for (const match of text.matchAll(MARK)) {
      const html = match[1] ? this.sourceBadge(match[1], references) : this.claimBadge(match[2]!)
      if (html === null) continue
      parts.push({ text: text.slice(last, match.index) }, { html })
      last = match.index + match[0].length
    }
    parts.push({ text: text.slice(last) })
    return parts.filter((part) => 'html' in part || part.text)
  }

  private sourceBadge(id: string, references: readonly Reference[]): string {
    const index = references.findIndex((reference) => reference.id === id)
    if (index < 0)
      return '<span class="ref-badge" data-missing title="Источник не найден в списке этапа">?</span>'
    const title = this.escape(`${references[index]!.title} — ${references[index]!.publisher}`)
    const label = `Источник ${index + 1}: ${title}`
    return `<button type="button" class="ref-badge" data-ref="${this.escape(id)}" title="${title}" aria-label="${label}">${index + 1}</button>`
  }

  private claimBadge(kind: string): string | null {
    const claim = Object.hasOwn(CLAIMS, kind) ? CLAIMS[kind as ClaimKind] : null
    return claim && `<span class="claim" data-kind="${kind}" title="${claim.hint}">${claim.label}</span>`
  }

  private splitTerms(text: string, used: Set<string>): Part[] {
    let best: { start: number; end: number; id: string } | null = null
    for (const { id, pattern } of this.terms) {
      if (used.has(id)) continue
      const match = pattern.exec(text)
      if (match && (!best || match.index < best.start)) {
        best = { start: match.index, end: match.index + match[0].length, id }
      }
    }
    if (!best) return text ? [{ text }] : []
    used.add(best.id)
    const id = encodeURIComponent(best.id)
    const word = this.escape(text.slice(best.start, best.end))
    const html = `<a class="term" href="#/glossary/${id}" data-term="${id}" target="_blank" rel="noopener">${word}</a>`
    const before: Part[] = best.start > 0 ? [{ text: text.slice(0, best.start) }] : []
    return [...before, { html }, ...this.splitTerms(text.slice(best.end), used)]
  }
}
