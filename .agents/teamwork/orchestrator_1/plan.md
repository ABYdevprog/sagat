# Master Execution Plan: "Sagat" Watch E-Commerce Platform

## 1. Survey & Requirements Mining (Current Phase)
- Map full scope via 3 Survey agents:
  - `spec_miner_1`: Catalog data model, technical attributes, 16+ pre-seeded watches, TMT pricing, and trilingual i18n specifications (tk, ru, en).
  - `spec_miner_2`: API specifications, business logic, cart persistence, inventory checkout decrement, order management, reviews/ratings, admin role security, and sales analytics.
  - `explorer_1`: Tech stack analysis (Node/TypeScript/Express/React or Next.js, SQLite/Prisma), environment verification on Windows, test runner setup, and architecture design.

## 2. Global Specification & Architecture Definition
- Synthesize survey findings into root `PROJECT.md`:
  - Feature Inventory (every single requirement from R1 to R5 mapped to a milestone)
  - Code Layout and Boundaries
  - Interface Contracts
  - Milestone Decomposition
  - E2E Test Strategy & Infrastructure

## 3. Dual-Track Execution
- **E2E Testing Track**: Spawn E2E Testing Orchestrator to build the opaque-box test suite (Tiers 1-4) covering all features in PROJECT.md. Publishes `TEST_READY.md`.
- **Implementation Track**: Decompose into independent/sequential sub-orchestrators for milestones:
  - M1: Foundation, Data Models, Database, Seed Data (16+ watches), i18n dictionaries (tk, ru, en)
  - M2: Core REST API & Business Logic (Catalog filtering/search, Auth, Cart, Checkout with atomic stock decrement, Reviews, Admin APIs)
  - M3: Customer Storefront UI (Trilingual UI, Responsive Catalog Filtering, Product Details with multi-angle imagery & tech specs, Wishlist, Cart, Checkout)
  - M4: Role-Protected Admin Panel UI (Auth guarding, Watch/Inventory management, Order management, Review moderation, Sales analytics in TMT)
  - M5: Final Integration, E2E Test Pass (100% Tiers 1-4) & Phase 2 Adversarial Coverage Hardening (Tier 5)

## 4. Verification & Auditing
- Every milestone runs through Worker -> Reviewers (2) -> Challengers (2) -> Forensic Auditor -> Gate.
- Final victory audit before reporting completion to Sentinel.
