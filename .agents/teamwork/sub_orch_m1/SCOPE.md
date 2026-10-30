# SCOPE: Milestone 1 — Foundation, Database & Localization

## Objective
Establish the project foundation for "Sagat":
1. Package management & TypeScript configuration (`package.json`, `tsconfig.json`, `tsconfig.server.json`).
2. Shared TypeScript contracts and types in `src/shared/types.ts` and `src/shared/constants.ts`.
3. Complete trilingual localization dictionaries in `src/shared/i18n/` (`en.json`, `tk.json`, `ru.json`) with 100% key parity across 11 namespaces.
4. Embedded SQLite database connection layer (`src/server/db/connection.ts`) utilizing Node.js v24 native `node:sqlite` (`DatabaseSync`), supporting both `data/sagat.db` and `:memory:`.
5. Full relational schema DDL in `src/server/db/schema.sql` (tables for users, watches, cart_items, orders, order_items, reviews, wishlist_items) with foreign keys and indexes.
6. Idempotent seed script (`src/server/db/seed.ts` and `seed-data.ts`) pre-seeding:
   - 16+ realistic watches across Luxury, Sports, Dress, Daily tiers with full technical horological specifications and TMT prices.
   - Admin user (`admin@sagat.tm` / `Admin123!`) and Customer user (`customer@sagat.tm` / `Customer123!`) with bcrypt password hashing.
7. Unit tests verifying database initialization, schema creation, seeder idempotency, and trilingual dictionary key parity.
