# Constraints

Last reviewed: 2026-12-11

## Floor (always enforced, no setup required)

- No suppression comments: `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `istanbul ignore`
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`, unresolved `TODO` in shipped code
- No skipped or deleted tests (`.skip`, `.only`) without explicit approval
- No secrets in source
- This file (`CONSTRAINTS.md`) is never weakened to make a failing check pass

## Enforced with numbers

| Dimension | Rule | Rationale | Checked by | Runs at |
| :--- | :--- | :--- | :--- | :--- |
| Floor Guard | Zero floor violations | Prevents quiet quality erosion | `node scripts/floor-guard.mjs` | every edit (`check:fast`) |
| Types | Zero TypeScript errors (`strict: true`) | Prevents data/state drift | `npx tsc --noEmit` | every edit (`check:fast`) |
| Lint | Zero ESLint errors | Keeps React/TS hygiene consistent | `npm run lint` | every edit (`check:fast`) |
| Content Fidelity | 100% match with `study_data/EX1.md`: 60/60 questions, 4 tenses, 14 Futur irregulars, 16 `être` verbs, 12 irregular PP, 3 traps, 48 vocab items; 0 empty answers/explanations; diacritics preserved | Zero Content Hallucination guarantee | `npm run check:data` | every edit (`check:fast`) |
| Anti-AI-Slop Design | Zero `backdrop-blur`, `bg-gradient-`, `linear-gradient`, glow `box-shadow`, or button emojis in `src/` | Enforces Editorial Paper aesthetic | `node scripts/design-guard.mjs` | every edit (`check:fast`) |
| Engine Coverage | ≥ 85% line coverage on `src/lib/**` | Proves accent diff, 2-step hints & mistake queue work | `npm run check:coverage` | task end (`check:task`) |
| Production Build | Zero Vite build errors | Guarantees deployable static bundle | `npm run build` | task end (`check:task`) |
| Accessibility (External) | Zero critical or serious WCAG 2.1 AA violations | Independent external quality bar (`axe-core`) | `npm run test:e2e` | Phase 3 / pre-ship (`check:full`) |

## Measured, not yet enforced (Ratchets)

| Metric | Baseline | Direction |
| :--- | :--- | :--- |
| Main JS bundle (gzip) | TBD after Phase 2 build | must not grow > 10% |
| Main CSS bundle (gzip) | TBD after Phase 2 build | must not grow > 10% |

## Exceptions

| ID | Rule | Path | Reason | Owner | Expires |
| :--- | :--- | :--- | :--- | :--- | :--- |
| — | None | — | — | — | — |
