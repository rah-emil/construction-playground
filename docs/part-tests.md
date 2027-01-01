# Tests of the parts

Every part of the programme (А, Б, В … in the list of stages) ends with a test. It is meant to be taken several times:
each attempt brings other questions, so passing it again shows understanding, not a remembered list of answers.

## Where the questions come from
The app has no server, and a model that writes questions on the fly may invent facts. So the questions are written in
advance, checked, and kept beside the lesson: `src/education/stages/<NN-slug>/bank.json`, at least 24 per stage
(`BankQuestion[]`). An attempt draws 12 of them from all stages of the part: first those not seen yet, then those
answered wrong last time, then those seen longest ago. The order of the options is different each time.

A part of two stages has 48 questions: four attempts without a single repeat. `quiz.json` is something else: the fixed
questions on the summary page of a stage. The bank does not repeat them.

## Rules for a question
```json
{
  "id": "half-rock-half-clay",
  "step": "pressure-spread",
  "basis": "exact words of the lesson the right answer rests on",
  "question": "…?",
  "options": ["…", "…", "…", "…"],
  "correct": 2,
  "explanations": ["…", "…", "…", "…"]
}
```
1. **Only what the lesson says.** The right answer follows from the lesson page named in `step`: its theory, its step card
   (`substages.ts`) or the explanations of its mistakes (`mistakes.json`). `step` may also be `overview` (theory before
   the first marker, manifest) or `summary` (theory after the last step, quality, economics and key claims of `index.ts`).
   Use the literal values of `OVERVIEW` and `SUMMARY` in `src/services/lessonText.ts`.
2. **`basis` is a quotation**, 25–300 characters, copied without changes from that page (Markdown marks and `[[ref:…]]`,
   `{{…}}` inside it may be left out). It must really prove the answer. Never quote `says` or `example` of a mistake:
   `says` is the wrong argument, `example` is an invented situation. A test fails when the lesson no longer contains it.
3. **No new facts.** No number, norm, price, property or cause that the lesson does not give — neither in the question
   nor in an explanation. If the lesson is careful ("обычно", "зависит от проекта"), the question is as careful.
   If the lesson looks wrong, do not ask about it and report it.
4. **Understanding before memory.** Prefer a situation on site ("Бригада предлагает … Что ответить?"), a cause ("Почему …"),
   a consequence, an order of works, a choice under conditions. Do not ask for prices, dates, numbers of standards, or
   words such as "how many steps". A number is asked only if an owner must know it.
5. **Exactly one right answer** for an expert as well. Wrong options are real, plausible misconceptions, clearly wrong
   according to the lesson. No jokes, no "все варианты верны", no "ни один", no reference to the position of an option:
   options are shuffled.
6. **Not recognisable.** Four options, similar in length, tone and detail. The right one must not be the longest, the
   most careful or the only specific one. Avoid "всегда", "никогда", "только" as a sign of the wrong ones.
7. **Stands alone.** It does not say "в этом уроке", "на сцене", "на предыдущем шаге", and gives no answer to another
   question. Each question checks a different idea; cover all steps of the stage.
8. **Explanations**: one per option, 1–2 short sentences, the cause and not just "неверно". The right one starts with
   "Верно.".
9. Russian for an adult without building education; a term is explained or clear from the sentence.

Check one stage: `STAGE=16-foundation-concepts npx vitest run tests/integration/bank.test.ts`.
