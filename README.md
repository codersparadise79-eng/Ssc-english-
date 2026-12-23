# SSC English

A personal Android app for SSC CGL English practice. Works fully offline.

**Keep this repository private.** It contains questions taken from books bought for personal study.

## What is in it

- **5,364 questions in 16 topics**, each with an explanation and an Easy / Medium / Hard level.
- **Daily practice:** 20 questions chosen from what is due for revision, your weakest topics and new questions. Daily goal, streak, reminder and exam countdown.
- **Spaced revision:** a question comes back after 1, 3, 7, 16 and 35 days. A wrong answer starts it again.
- **Bookmarks:** bookmark any question in practice, tests, results or search. Label it (Important, Doubt, Learn), filter by topic and level, then practise or take a timed test on the bookmarks. Add your own notes to questions.
- **Practice by rule:** 1,099 grammar questions sorted by the rule they test, with accuracy per rule and the rule explained.
- **Study plan:** a daily list of topics, rules, words and papers up to the exam date. Missed days are spread over the days left.
- **Tests:** all 53 CGL 2026 Tier 1 papers (25 questions each), mixed mock tests, topic tests and a custom test from all questions, new ones, your mistakes or your bookmarks. Tier 2 English tests with 45 questions, 40 minutes, +3 / -1. Timer, resume, crossing out options, time per topic. Finished tests can be opened again.
- **Learn:** 2,972 words and phrases in 9 lists with Hindi meanings, flashcards, a quiz and a listen mode, saved words, your own words, and short grammar notes.
- **Speed round:** as many correct answers as possible in 1, 3 or 5 minutes.
- **Progress:** practice calendar, score trend, accuracy by difficulty and topic, milestones.
- **Search** across questions and words, share a question, report a wrong question.
- **Settings:** dark mode, text size, daily goal, reminder, exam date, automatic next question, backup and restore. Words can be read aloud.

## Getting the APK

Every push to `main` builds the app on GitHub Actions. When the build finishes:

1. Open the repository's **Releases** page on your phone (signed in to GitHub).
2. Tap the latest `SSC-English-build-N.apk`.
3. Allow your browser to install unknown apps when Android asks, then install.

Newer builds install over the old one and keep your progress.

## Where the questions come from

| Folder | Source |
| --- | --- |
| `src/data/questions/` | Written for this app |
| `src/data/pyq/` | Pinnacle Zero to Hero, CGL 2025 and CHSL 2025 topic-wise sets |
| `src/data/v2/cgl2026.json` | CGL 2026 Tier 1 chapter-wise (all 53 shifts) |
| `src/data/v2/comprehension.json` | Pinnacle English Comprehension, 2nd edition |
| `src/data/v2/vocab.json` | Vocab Prodigy: synonyms, practice sets, spelling, one-word substitution |
| `src/data/v2/perfection.json` | Perfection: only the questions that could be read reliably from the scan |
| `src/data/v2/words.json` | Vocab Prodigy word lists; most Hindi meanings (`h`) were written for this app |
| `src/data/ruleTags.json` | Grammar rule of each question, tagged for this app |

Printed answers that were wrong were corrected; the explanation says so. In the one-word exam questions from Vocab Prodigy the book gives only the phrase and the exam, so the options were written for this app.

Some word meanings in explanations come from WordNet 3.1, Copyright Princeton University, used under the WordNet licence.

## Question format

```json
{ "id": "fb-21", "d": 2, "q": "She is fond ___ music.", "o": ["of", "for", "with", "about"], "a": 0, "e": "The correct phrase is 'fond of'." }
```

- `id` unique, and never changed later (progress is stored against it); `d` difficulty 1-3; `a` index of the correct option; `e` explanation
- `t` topic key (files in `v2/` only); `src` where it appeared; `k` kind: `pyq` (SSC exam), `oth` (other exam), `set` (book practice), `own`
- `i` instruction shown above the question; when present, options keep their order. `g` passage id from `passages.json`
- `[square brackets]` in `q` highlight a word or phrase

Run `node scripts/check-questions.mjs` before pushing.

## Development

```bash
npm install
npx tsc --noEmit
node scripts/check-questions.mjs
```
