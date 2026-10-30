## 2026-10-28T20:55:42Z
You are worker_m1, the Worker for Milestone 1: Foundation, Database & Localization.
Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m1
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat
Original Request Path: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Master Project Specification: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Read these blueprints carefully before starting work:
1. Build, package, scripts blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m1_1\analysis.md
2. Database, DDL, 16-watch seed blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m1_2\analysis.md
3. Shared types, constants, trilingual i18n blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m1_3\analysis.md

Write Ownership:
You exclusively own:
- `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.js`, `postcss.config.js`
- `src/shared/types.ts`, `src/shared/constants.ts`, `src/shared/i18n/` (`en.json`, `tk.json`, `ru.json`)
- `src/server/db/connection.ts`, `src/server/db/schema.sql`, `src/server/db/seed.ts`, `src/server/db/seed-data.ts`
- `tests/unit/i18n.test.ts`, `tests/unit/db.test.ts`, `tests/unit/constants.test.ts`
DO NOT modify `tests/e2e/` (owned by test track).

Your implementation tasks:
1. Create `package.json` with verified dependencies (express, cors, bcryptjs, jsonwebtoken, tsx, vitest, supertest, etc. - zero node-gyp C++ dependencies). Run `npm install`.
2. Create `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.js`, `postcss.config.js`.
3. Implement `src/shared/types.ts`, `src/shared/constants.ts`, and full trilingual dictionaries in `src/shared/i18n/` (`en.json`, `tk.json`, `ru.json`) with 100% key parity across all 11 namespaces.
4. Implement `src/server/db/connection.ts` with native `node:sqlite` (`DatabaseSync`), supporting both persistent `data/sagat.db` and `:memory:`, with transaction helper `runTransaction`.
5. Implement `src/server/db/schema.sql` (or schema initialization function) with all tables (`users`, `watches`, `carts`, `cart_items`, `orders`, `order_items`, `reviews`, `wishlist_items`), foreign keys (`PRAGMA foreign_keys = ON`), constraints, and indexes.
6. Implement `src/server/db/seed-data.ts` and `src/server/db/seed.ts` seeding at least 16 realistic watches with full horological specs and TMT prices, plus Admin (`admin@sagat.tm` / `Admin123!`) and Customer (`customer@sagat.tm` / `Customer123!`) accounts. Run `npm run db:seed`.
7. Write unit tests in `tests/unit/` (`i18n.test.ts`, `db.test.ts`, `constants.test.ts`). Run `npm test` and `npm run lint`.
8. Report all executed commands, terminal outputs, and test results in `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m1\handoff.md`. Send a message when complete.
