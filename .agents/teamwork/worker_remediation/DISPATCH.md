## 2026-10-29T14:58:50Z
[Message] timestamp=2026-10-29T14:58:50Z sender=f33ade41-b62b-471b-8784-7c9ce81a20bc priority=MESSAGE_PRIORITY_HIGH content=You are Worker Remediation on the Sagat watch boutique refactor project.

Your Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_remediation\
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat

MANDATORY FIRST STEP:
Read the Original Request from:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Also read:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\PROJECT.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\orchestrator\GATE_STATUS.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\challenger_1_replace\handoff.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

File Ownership:
You EXCLUSIVELY own:
- `src/shared/i18n/en.json`
- `src/shared/i18n/tk.json`
- `src/shared/i18n/ru.json`
- `tests/unit/challenger-2-adversarial.test.ts`
DO NOT modify any other `.tsx` component files.

Tasks to Execute:
1. Fix Defect 1 (Missing dictionary key `common.selectLanguage`):
   - In `src/shared/i18n/en.json`, add `"selectLanguage": "Select Language"` under `"common"`.
   - In `src/shared/i18n/tk.json`, add `"selectLanguage": "Dili saýlaň"` under `"common"`.
   - In `src/shared/i18n/ru.json`, add `"selectLanguage": "Выберите язык"` under `"common"`.
   - Ensure 100% mutual key parity across all three files (each will have 446 leaf keys).
2. Fix Defect 2 (TypeScript compiler errors in `tests/unit/challenger-2-adversarial.test.ts`):
   - Line 135: Change `strapMaterial: 'STAINLESS_STEEL'` to `strapMaterial: 'STEEL'`.
   - Line 154: Fix the mock review object so it conforms strictly to the `Review` interface from `src/shared/types.ts` (`userId: 'user-01'`, `updatedAt: '2026-02-15T10:00:00Z'`, and remove any extraneous properties like `userRole` or `title`).
3. Verification:
   - Run `npm run lint` (`tsc --noEmit`) -> Must exit with code 0 (0 errors).
   - Run `npm run test:unit` -> Must pass 100% of tests.
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts` -> Must pass 32/32 tests.
   - Run `npm run build` -> Must succeed.
4. Write your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_remediation\handoff.md` and send a completion message back immediately.
