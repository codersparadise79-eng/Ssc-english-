# SSC Reasoning

A personal Android app for SSC reasoning practice (CGL, CHSL, CPO, MTS). Works fully offline. It is the companion of the SSC English app, which is on the `main` branch of this repository. This app is on the `reasoning` branch and installs next to it as a separate app.

**Keep this repository private.** It contains questions taken from books bought for personal study.

## What is in it

- **9,092 questions in 39 topics**, each with an explanation and an Easy / Medium / Hard level. 8,937 are SSC exam questions with the exam, date and shift. More than 1,000 have figures (dice, mirror images, hidden figures, Venn diagrams, figure series and so on); a tap shows the figure on the whole screen.
- **Daily practice:** 20 questions chosen from what is due for revision, your weakest topics and new questions. Daily goal, streak, reminder and exam countdown.
- **Spaced revision:** a question comes back after 1, 3, 7, 16 and 35 days. A wrong answer starts it again.
- **Bookmarks:** bookmark any question, label it (Important, Doubt, Learn), filter by topic and level, then practise or take a timed test on the bookmarks. Add your own notes to questions.
- **Practice by pattern:** 5,920 questions sorted into 48 patterns, such as opposite letters, repeated block or two views of a dice, with accuracy per pattern.
- **Study plan:** a daily list of topics, patterns, facts and papers up to the exam date. Missed days are spread over the days left.
- **Tests:** the reasoning sections of 123 real papers (CGL 2026: 53, CGL 2025: 42, CHSL 2025: 20, CPO 2025: 8), mixed mock tests, topic tests, a custom test, and Tier 2 tests with 30 questions, 30 minutes, +3 / -1. Timer, resume, crossing out options, time per topic. Finished tests can be opened again.
- **Learn:** shortcuts for every topic, 11 quick drills (letter positions, opposite letters, squares, cubes, days, turns, mirror clock and more), 612 facts in 19 lists with flashcards and a quiz, saved cards and your own cards.
- **Speed round:** as many correct answers as possible in 3, 5 or 10 minutes.
- **Progress:** practice calendar, score trend, accuracy by difficulty and topic, milestones.
- **Search** across questions and facts, share a question, report a wrong question.
- **Settings:** dark mode, text size, daily goal, reminder, exam date, automatic next question, backup and restore.

## Getting the APK

Every push to `reasoning` builds the app on GitHub Actions. When the build finishes:

1. Open the repository's **Releases** page on your phone (signed in to GitHub).
2. Tap `SSC-Reasoning-build-N.apk` in the newest "SSC Reasoning" release.
3. Allow your browser to install unknown apps when Android asks, then install.

Newer builds install over the old one and keep your progress.

## Where the questions come from

| Question ids | Source |
| --- | --- |
| `s…` | Official response sheets of CGL 2025, CHSL 2025 and CPO 2025 (1,931 questions) |
| `c…` | CGL 2026 Tier 1 chapter-wise book, translated from Hindi (1,253 of 1,325 questions) |
| `p…` | Pinnacle 7200 reasoning book, exam questions of 2019 to 2021 (5,779 of 6,813 questions) |
| `o…` | Made for this app: calendar, clock, inequality, direction, ranking and ages (151 questions) |

The Pinnacle PDF has no answers, because its solution pages are missing. The answers were worked out for this app, and only questions with a certain answer were taken. Most of the figure questions that were left out are figure series, hidden figures and paper folding.

Printed answers that were wrong were corrected; the explanation says so. Questions that came in more than one source are kept once, with all their exam names. The levels were set by the length and the number of steps of a question compared with the others in its topic.

## Question format

```json
{ "id": "pse40", "t": "ser_num", "d": 1, "q": "…", "o": ["215", "125", "225", "375"], "a": 1, "e": "…", "src": "SSC CGL 11 Jun 2019 (Morning)", "k": "pyq" }
```

- `id` unique, and never changed later (progress is stored against it); `t` topic; `d` difficulty 1-3; `a` index of the correct option; `e` explanation
- `src` exam, date and shift; `k` kind: `pyq` (SSC exam), `set` (exam not given in the book), `own`
- `f` question figure, `of` option figures: names of pictures in `assets/q/`, listed in `src/data/figs.ts`
- `tb` table below the question; `n: 1` the options keep their order

Run `node scripts/check-questions.mjs` before pushing.
