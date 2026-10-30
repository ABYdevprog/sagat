## 2026-10-28T20:37:44Z
From: 53a33f42-00c7-4451-b5f4-55067c34f6b1
Content:
You are spec_miner_2, a Specification Miner.
Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_2
Original Request Path: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md

You MUST read C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md before starting work.

Your mission:
Extract and specify exhaustive requirements for:
1. User Authentication & Authorization:
   - Registration, login, session/token management (JWT or session cookie), password hashing, customer profile with order history and saved details.
   - Role-based access control: customer vs admin. Guarding admin routes and APIs (HTTP 401/403 for unauthenticated or non-admin users). Default admin and customer seed credentials.
2. Wishlist & Customer Reviews:
   - Wishlist (Favorites): add/remove watch, persist per user/guest.
   - Reviews & Ratings: 1-5 star ratings, text review submission, dynamic average rating and review count recalculation, admin moderation/deletion.
3. Persistent Shopping Cart & Checkout Flow:
   - Shopping cart: add, update quantity (strict validation against available inventory), remove, subtotal/total calculation in TMT.
   - Checkout workflow: delivery address/info, payment details (in TMT), inventory validation, atomic inventory decrement upon order placement, unique order reference generation (e.g. SAGAT-XXXXXX), order status tracking (Pending, Processing, Shipped, Delivered, Cancelled).
4. Store Management Admin Dashboard APIs & Logic:
   - Catalog & Inventory CRUD: create/update/delete watches, edit specs, update stock and TMT prices.
   - Order management: list orders with filtering, inspect line items & delivery info, update order status.
   - Review moderation API.
   - Sales analytics: total revenue in TMT, total orders count, breakdown by order status, low-stock inventory alert threshold, top-selling watches.
5. REST API Endpoint Catalog:
   - Full HTTP specification: method, path, request payload, response schema, error status codes (400, 401, 403, 404, 409).

Write your comprehensive findings to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_2\report.md` and deliver your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_2\handoff.md`. Send a message back to the orchestrator when complete.
