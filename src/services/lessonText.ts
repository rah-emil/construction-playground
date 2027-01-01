/**
 * theory.md is one text, but it is read step by step. A line `<!-- step: substage-id -->` says which step the text
 * after it belongs to. The text before the first marker opens the stage (`overview`), `summary` closes it.
 */
const MARKER = /^<!--\s*step:\s*([a-z0-9-]+)\s*-->[ \t]*$/m

/** Step id of the lesson overview, the one before the first substage. */
export const OVERVIEW = 'overview'
/** Step id of the last page of a lesson: checks, tasks, questions, estimate and sources of the whole stage. */
export const SUMMARY = 'summary'

/** Step id -> its theory. Several pieces of one step are joined in their order. Steps without theory are absent. */
export function splitTheory(source: string): Map<string, string> {
  const [intro = '', ...rest] = source.split(MARKER)
  const pieces = new Map<string, string>()
  const add = (step: string, text: string) => {
    if (text.trim()) pieces.set(step, [pieces.get(step), text.trim()].filter(Boolean).join('\n\n'))
  }
  add(OVERVIEW, intro)
  // split() with a group returns the id of every marker followed by its text.
  for (let i = 0; i < rest.length; i += 2) add(rest[i]!, rest[i + 1]!)
  return pieces
}
