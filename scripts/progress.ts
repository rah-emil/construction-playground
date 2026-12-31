/** Generates docs/stage-progress.md and docs/educational-roadmap.md from the stage folders. Run: npm run docs:progress */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { StageManifest } from '../src/domain/education'

const root = join(import.meta.dirname, '..')
const stagesDir = join(root, 'src/education/stages')
const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '')
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length

const stages = readdirSync(stagesDir)
  .filter((name) => existsSync(join(stagesDir, name, 'manifest.json')))
  .map((name) => {
    const dir = join(stagesDir, name)
    const manifest = JSON.parse(read(join(dir, 'manifest.json'))) as StageManifest
    const code = readdirSync(dir)
      .filter((file) => file.endsWith('.ts'))
      .map((file) => read(join(dir, file)))
      .join('\n')
    return {
      manifest,
      theory: read(join(dir, 'theory.md')).length,
      substages: count(code, /visualChange:/g),
      overlays: count(read(join(dir, 'scene.ts')), /title:/g),
      tasks: [...code.matchAll(/type: '(choice|order|sort|find|parameter|calculation)'/g)].map((m) => m[1]!),
      quiz: count(read(join(dir, 'quiz.json')), /"question"/g),
      references: existsSync(join(dir, 'references.json'))
        ? (JSON.parse(read(join(dir, 'references.json'))) as unknown[]).length
        : 0,
    }
  })
  .sort((a, b) => a.manifest.order - b.manifest.order)

const cell = (items: string[]) => items.map((item) => item.replaceAll('|', '/')).join('; ') || '—'
const calculated = new Set(['parameter', 'calculation'])

const rows = stages.map(
  ({ manifest: m, ...s }) =>
    `| ${m.id} | ${m.title} | ${m.status} | ${(s.theory / 1000).toFixed(1)} тыс. зн. | ${s.substages} | ${s.overlays} схем | ${s.tasks.length} (${[...new Set(s.tasks)].join(', ') || '—'}) | ${s.tasks.filter((t) => calculated.has(t)).length} | ${s.quiz} | ${s.references} | общий набор | ${cell(m.progress.simplifications)} | ${cell(m.progress.next)} |`,
)
writeFileSync(
  join(root, 'docs/stage-progress.md'),
  `# Готовность этапов

Файл создаётся командой \`npm run docs:progress\` из папок этапов. Не правьте его вручную.
«Тесты: общий набор» — проверки \`tests/integration/stages.test.ts\`: структура, виды, задания, источники, все сценарии среды.

| ID | Название | Статус | Теория | Подэтапы | Визуализация | Задания | Расчётные | Вопросы | Источники | Тесты | Известные пробелы | Следующие задачи |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}
`,
)

const roadmap = stages.map(
  ({ manifest: m }) =>
    `### ${m.id} — ${m.title} (${m.titleEn})\n\n${m.summary}\n\n- **Цель:** ${m.goal}\n- **Темы программы:** ${m.topics.map((t) => String(t).padStart(2, '0')).join(', ')}\n- **Опирается на:** ${m.dependsOn.join(', ') || 'ничего'}\n- **На стройке:** ${m.placeInProcess}\n`,
)
writeFileSync(
  join(root, 'docs/educational-roadmap.md'),
  `# Образовательная программа

Файл создаётся командой \`npm run docs:progress\`. 107 тем исходной программы объединены в ${stages.length} этапов.
Порядок изучения и порядок стройки различаются: порядок работ — в \`src/construction/operations.ts\` и
\`docs/construction-dependencies.md\`.

\`\`\`mermaid
graph TD
${stages.flatMap(({ manifest: m }) => m.dependsOn.map((d) => `  ${d.slice(0, 2)}["${d}"] --> ${m.id.slice(0, 2)}["${m.id}"]`)).join('\n')}
\`\`\`

${roadmap.join('\n')}`,
)
console.log(`${stages.length} stages written`)
