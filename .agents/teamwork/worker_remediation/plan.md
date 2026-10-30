# Worker Remediation Plan
1. Add `common.selectLanguage` to `src/shared/i18n/{en,tk,ru}.json` symmetrically with 100% parity.
2. Fix TypeScript type errors in `tests/unit/challenger-2-adversarial.test.ts`.
3. Verify `npm run lint`, `npm run test:unit`, `npx vitest run tests/e2e/production-refactor-acceptance.test.ts`, and `npm run test:all`.
