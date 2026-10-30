## 2026-10-28T22:30:07Z
You are explorer_m3_1 (Codebase Explorer).
Your working directory is C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_1.

You MUST read the following authoritative files first:
1. C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
2. C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md
3. Trilingual dictionaries: `src/shared/i18n/en.json`, `src/shared/i18n/tk.json`, `src/shared/i18n/ru.json`
4. Shared types: `src/shared/types.ts` and `src/shared/constants.ts`

TASK:
Explore and design the State Management & Localization Architecture for Milestone 3 (Customer Storefront UI):
1. Design `I18nContext.tsx`: dynamic language switching between `tk`, `ru`, `en`, localStorage persistence, hook `useI18n()` with translation key interpolation (`t('namespace.key')`).
2. Design `AuthContext.tsx`: login, register, logout, persistent JWT token in localStorage/session, user profile state, `useAuth()` hook.
3. Design `CartContext.tsx` & `WishlistContext.tsx`: guest vs authenticated cart management, sync on login, optimistic UI updates, inventory bounds checking, TMT calculation via `calculateCartTotals`.
4. Design `src/client/utils/api.ts`: API client with baseUrl `/api`, automatic Bearer token injection, session headers (`x-cart-session-id`), error normalization.
5. Design `src/client/utils/formatters.ts`: formatting prices in TMT (`formatTMT(amount, lang)` -> e.g. "45,000 TMT"), date formatters.

Do NOT write code or modify files. Provide a complete, structured blueprint in your handoff report.
Write your report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_1\handoff.md`.
Send a completion message back to your caller agent.
