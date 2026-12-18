# SSC English

A personal Android app for SSC CGL English grammar practice. Works fully offline.

## Features

- **10 topics:** spotting errors, fill in the blanks, sentence improvement, active/passive voice, direct/indirect speech, synonyms, antonyms, idioms & phrases, one word substitution, spelling.
- **Practice mode:** instant feedback with an explanation of the rule; filter by all, quick 10, only new, or only your mistakes.
- **Mock test:** 25 mixed questions, 15-minute timer, +2 / −0.5 marking, question palette, review of wrong and skipped answers.
- **Progress:** accuracy per topic (weakest first), mistakes to revise, bookmarks, test history.

## Getting the APK

Every push to `main` builds the app on GitHub Actions. When the build finishes:

1. Open the repository's **Releases** page on your phone (signed in to GitHub).
2. Tap the latest `SSC-English-build-N.apk`.
3. Allow your browser to install unknown apps when Android asks, then install.

Newer builds install over the old one and keep your progress.

## Adding questions

Questions live in `src/data/questions/<topic>.json`. Each entry:

```json
{
  "id": "fb-21",
  "d": 2,
  "q": "She is fond ___ music.",
  "o": ["of", "for", "with", "about"],
  "a": 0,
  "e": "The correct phrase is 'fond of'."
}
```

- `id`: unique, topic prefix + number
- `d`: difficulty 1–3
- `q`: question text. In sentence improvement, wrap the part to replace in `[square brackets]`.
- `o`: exactly four options (`"No error"` / `"No improvement"` last where used)
- `a`: index of the correct option (0–3)
- `e`: explanation

Run `node scripts/check-questions.mjs` before pushing.

## Development

```bash
npm install
npx tsc --noEmit
node scripts/check-questions.mjs
```
