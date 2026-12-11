# Spec: French A1–A2 Final Exam Study Web App

## Objective
Static, offline-capable study web app (Vite + React + TypeScript + Tailwind CSS + `localStorage`) built from `study_data/` markdown materials (`study_data/EX1.md`, *Leçons 30–36*: *Futur proche, Futur simple, Imparfait, Passé composé*) with 100% content fidelity, active-recall cheat sheets, 2-step guided practice with French accent diagnostics, and a 2-streak Mistake Queue.

## Capability Map

| Module ID | Responsibility | Depends on |
| :--- | :--- | :--- |
| `content-data` | Lossless dataset (`src/data/sets/ex1.ts`, `src/data/frenchData.ts`) + `tests/dataIntegrity.test.ts` | `—` |
| `learning-engine` | Accent-aware evaluation (`answerEvaluator.ts`), 2-step hint & mistake queue transitions (`practiceEngine.ts`), versioned `localStorage` (`storage.ts`) | `content-data` |
| `editorial-ui` | Editorial Paper UI (`CheatSheetView`, `PracticeView`, `MistakeQueueView`, `AccentToolbar`, `useKeyboardShortcuts`) | `content-data`, `learning-engine` |
| `browser-qa` | Playwright E2E flows + external WCAG 2.1 AA `@axe-core/playwright` checks | `editorial-ui` |

Build order: `content-data` → `learning-engine` → `editorial-ui` → `browser-qa`.

## Tech Stack
- Vite 6, React 19, TypeScript 5.8 (`strict: true`), Tailwind CSS v4, `lucide-react`
- Vitest + `@vitest/coverage-v8`
- ESLint 9 + `typescript-eslint`
- Playwright + `@axe-core/playwright`

## Commands
- Fast check: `npm run check:fast`
- Data integrity check: `npm run check:data`
- Coverage check: `npm run check:coverage`
- Task gate: `npm run check:task`
- Full E2E + accessibility gate: `npm run check:full`

## Project Structure
- `study_data/` — Canonical markdown source exercises (`EX1.md`, extensible to `EX2.md`, ...)
- `src/types/french.ts` — Strongly-typed data & state models
- `src/data/` — Extracted lossless study datasets (`src/data/sets/*.ts`, `src/data/frenchData.ts`)
- `src/lib/` — Pure learning engine (`answerEvaluator.ts`, `practiceEngine.ts`, `storage.ts`)
- `src/hooks/` — Keyboard shortcut hook
- `src/components/` — Focused UI components (`CheatSheet/`, `Practice/`, `MistakeQueue/`)
- `tests/` — Data integrity and unit tests
- `e2e/` — Playwright + axe-core browser tests
- `scripts/` — Floor and design constraint guards

## Boundaries
- **Always:** Preserve 100% of source questions, answers, explanations, and French diacritics (`é, è, ê, à, ù, ç, ô, î`); keep components < 200 lines; run `npm run check:fast` after edits.
- **Ask first:** Changing `study_data/` markdown files, weakening `CONSTRAINTS.md`, or adding external runtime dependencies.
- **Never:** Hardcode study content inside React components; spoil answers on Attempt 1; use gradients, glassmorphism, glow shadows, dark neon palettes, or emojis on buttons.

## Success Criteria
1. `tests/dataIntegrity.test.ts` proves 100% parity with `study_data/EX1.md` (60/60 questions, 48 vocab, full grammar tables, 0 missing answers/explanations/accents).
2. `src/lib/**` unit tests reach ≥ 85% line coverage.
3. Playwright E2E + `@axe-core/playwright` verify Active Recall, 2-step Guided Practice, French accent warning & toolbar, Mistake Queue 2-streak graduation with `localStorage` persistence, and 0 critical/serious WCAG 2.1 AA violations.
