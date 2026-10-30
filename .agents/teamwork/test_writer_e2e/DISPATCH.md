## 2026-10-29T13:42:22Z
Sender: f33ade41-b62b-471b-8784-7c9ce81a20bc
Priority: MESSAGE_PRIORITY_HIGH

You are the E2E Test Writer on the Sagat watch boutique refactor project.

Your Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\test_writer_e2e\
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat

MANDATORY FIRST STEP:
Read the Original Request from:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Also read:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\PROJECT.md

Task Description:
Establish the E2E Testing Track for this refactor.
Your exclusive file ownership:
- You own new test files under `tests/e2e/` (specifically create `tests/e2e/production-refactor-acceptance.test.ts`).
- You create `TEST_INFRA.md` at `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\TEST_INFRA.md`.
- When complete, you create `TEST_READY.md` at `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\TEST_READY.md`.
- DO NOT modify implementation source code (`src/*`).

Requirements to Test (Opaque-box, derived from ORIGINAL_REQUEST.md):
1. Visual & Layout:
   - Header.tsx does not contain announcement banner bar.
   - Header.tsx and Footer.tsx render solely wordmark "SAGAT" (no Clock icon container, no "Turkmenistan" subtitle).
   - HomePage.tsx does not contain secondary CTA "Explore Haute Horlogerie" or hardcoded English description suffix.
   - Footer.tsx does not contain bordered Currency Notice or bottom-right platform string.
2. Localization & Language Switching:
   - Dictionary key parity: 100% parity across `tk.json`, `ru.json`, and `en.json` (all keys must match, non-empty, matching variable interpolations).
   - Hero metrics: verify dynamic translation keys for titles and subtitles across TK, RU, EN.
   - Footer content: verify dynamic translation of pillars, boutique details, customer care, copyright notice.
   - Storefront UI components: verify absence of hardcoded English strings in localized components and verify dynamic language switching.

Run your tests using `npx vitest run tests/e2e/production-refactor-acceptance.test.ts` to ensure syntax and structure are valid.
Write your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\test_writer_e2e\handoff.md` and send a completion message with the path.
