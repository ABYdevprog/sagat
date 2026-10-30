# Authoritative Specification: Sagat E-Commerce Platform
**Domain**: User Authentication, RBAC, Customer Reviews & Wishlist, Shopping Cart & Checkout, Admin Dashboard & Store Analytics, and REST API Catalog.  
**Author**: `spec_miner_2` (Specification Miner)  
**Date**: 2026-10-28  
**Currency Standard**: Turkmenistani Manat (`TMT`)  
**Internationalization Codes**: Turkmen (`tk`), Russian (`ru`), English (`en`)  

---

## Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | Auth & RBAC | Customer Registration | Register new user account with email, password, full name, and phone. Creates default `customer` role. | `email`, `password`, `fullName`, `phone` | `201 Created` with User DTO and JWT token | `400 Bad Request` (invalid email, weak password), `409 Conflict` (email already exists) | `ORIGINAL_REQUEST.md` R3, R5 |
| 2 | Auth & RBAC | User Login & Token Issuance | Authenticate customer or admin with email and password; verify bcrypt hash; issue signed JWT token. | `email`, `password` | `200 OK` with User DTO and Bearer JWT token | `400 Bad Request` (missing fields), `401 Unauthorized` (invalid email or password) | `ORIGINAL_REQUEST.md` R3 |
| 3 | Auth & RBAC | Session / Identity Inspection | Retrieve currently authenticated user identity, role, and profile details via Bearer token. | `Authorization: Bearer <token>` | `200 OK` with User profile object (`id`, `email`, `fullName`, `role`, `phone`, `savedAddress`) | `401 Unauthorized` (missing, malformed, or expired token) | `ORIGINAL_REQUEST.md` R3 |
| 4 | Auth & RBAC | Customer Profile & Saved Details Update | Update user profile, contact telephone, and saved default shipping/delivery address for streamlined checkout. | `fullName`, `phone`, `savedAddress` (`addressLine1`, `addressLine2`, `city`, `postalCode`) | `200 OK` with updated user DTO | `400 Bad Request` (invalid phone/address format), `401 Unauthorized` | `ORIGINAL_REQUEST.md` R3 |
| 5 | Auth & RBAC | Role-Based Route Guarding | Enforce access control: public storefront, authenticated customer routes, and admin-only routes. | JWT token in `Authorization` header | Request proceeds to handler | `401 Unauthorized` (unauthenticated), `403 Forbidden` (authenticated customer attempting admin action) | `ORIGINAL_REQUEST.md` R4, R5 |
| 6 | Auth & RBAC | Pre-Seeded Accounts | Seed default test credentials for administrative operations and customer testing. | DB Seed script | Pre-populated Admin and Customer accounts with hashed passwords | Fails seed script if duplicates without upsert | `ORIGINAL_REQUEST.md` R5, Acceptance Criteria |
| 7 | Wishlist | Add to Favorites (Wishlist) | Add a watch to customer wishlist or guest session wishlist. Idempotent addition. | `watchId` in request body or path | `201 Created` or `200 OK` with updated wishlist count/items | `400 Bad Request` (invalid watchId), `404 Not Found` (watch does not exist) | `ORIGINAL_REQUEST.md` R2 |
| 8 | Wishlist | Remove from Favorites | Remove a watch from customer or guest wishlist. | `watchId` in route parameter | `200 OK` or `204 No Content` | `404 Not Found` (if item not in wishlist, or idempotent `204`) | `ORIGINAL_REQUEST.md` R2 |
| 9 | Wishlist | View Wishlist | List all saved watches with real-time stock status, current TMT price, and brand/model info. | `Authorization` token or `x-guest-id` | `200 OK` with array of enriched watch objects | `401 Unauthorized` (if user-scoped without guest fallback) | `ORIGINAL_REQUEST.md` R2 |
| 10 | Wishlist | Wishlist Sync on Login | Merge local guest wishlist array into user database wishlist upon authentication. | Array of `watchId` strings in payload | `200 OK` with merged wishlist | `400 Bad Request` (invalid payload array) | `ORIGINAL_REQUEST.md` R2 |
| 11 | Reviews | Submit Customer Review | Authenticated user submits a 1–5 star rating and written review text for a watch. One review per user-watch pair. | `watchId`, `rating` (1-5), `comment` (text) | `201 Created` with created review DTO | `400 Bad Request` (rating out of bounds, empty comment), `401 Unauthorized`, `409 Conflict` (already reviewed) | `ORIGINAL_REQUEST.md` R2 |
| 12 | Reviews | Dynamic Rating Recalculation | Automatically recompute watch `averageRating` and `reviewCount` immediately upon review addition, update, or deletion. | Internal event / DB trigger / transaction hook | Updated `averageRating` (1 decimal) and `reviewCount` on `Watch` | Atomic rollback if aggregate fails | `ORIGINAL_REQUEST.md` R2 |
| 13 | Reviews | Public Watch Reviews List | Retrieve paginated reviews for a watch, including reviewer name, rating, timestamp, and review comment. | `watchId`, query params: `page`, `limit` | `200 OK` with reviews array and pagination metadata | `404 Not Found` (watch does not exist) | `ORIGINAL_REQUEST.md` R2 |
| 14 | Reviews | Admin Review Moderation & Deletion | Administrative endpoint to inspect customer reviews and delete inappropriate/spam reviews with aggregate recomputation. | `reviewId` | `200 OK` / `204 No Content`, updates watch aggregates | `401 Unauthorized`, `403 Forbidden`, `404 Not Found` (review not found) | `ORIGINAL_REQUEST.md` R4 |
| 15 | Cart | Persistent Shopping Cart | Maintain cart state across requests for both authenticated users (DB-backed) and guest sessions (session/cookie/header). | `x-cart-session-id` header or Bearer token | `200 OK` with line items, quantities, TMT subtotals, grand total | `500 Internal Server Error` on persistence failure | `ORIGINAL_REQUEST.md` R3 |
| 16 | Cart | Add Item to Cart | Add watch to cart with inventory availability verification. | `watchId`, `quantity` (>= 1) | `200 OK` or `201 Created` with updated cart DTO | `400 Bad Request` (quantity <= 0 or exceeds available stock), `404 Not Found` (watch not found) | `ORIGINAL_REQUEST.md` R3 |
| 17 | Cart | Update Cart Item Quantity | Modify quantity of line item with strict validation against available stock count. | `itemId` or `watchId`, `quantity` | `200 OK` with recalculated cart totals in TMT | `400 Bad Request` (requested qty > current stock; qty < 0), `404 Not Found` | `ORIGINAL_REQUEST.md` R3 |
| 18 | Cart | Remove Item & Clear Cart | Delete a specific line item or wipe all items from active cart. | `itemId` (or bulk clear endpoint) | `200 OK` or `204 No Content` | `404 Not Found` (item not in cart) | `ORIGINAL_REQUEST.md` R3 |
| 19 | Cart | Guest to User Cart Merge | When a guest user logs in, merge active guest cart items into their persistent user cart with inventory validation. | Guest cart session identifier, User auth token | `200 OK` with merged cart | `400 Bad Request` if merged quantity exceeds available stock (caps at available stock) | `ORIGINAL_REQUEST.md` R3 |
| 20 | Checkout | Checkout Preparation & Validation | Inspect cart items, verify stock for each item, compute final shipping and grand total in TMT. | Cart ID / Auth session | `200 OK` with order summary breakdown | `400 Bad Request` (cart empty), `409 Conflict` (stock changed/depleted) | `ORIGINAL_REQUEST.md` R3 |
| 21 | Checkout | Atomic Order Placement | Validate stock, atomically decrement inventory, create order record with unique `SAGAT-XXXXXX` reference, create order items snapshot, and clear cart inside ACID transaction. | Customer details, delivery address, payment method (`cash_on_delivery`, `card_on_delivery`, `bank_transfer`) | `201 Created` with confirmed Order DTO and reference number | `400 Bad Request` (invalid address/contact), `409 Conflict` (insufficient stock for atomic decrement) | `ORIGINAL_REQUEST.md` R3 |
| 22 | Checkout | Order History & Tracking | Customer retrieves past orders with line items, prices paid, tracking status, and delivery address. | User auth token, optional `id` parameter | `200 OK` with array of customer orders or single order details | `401 Unauthorized`, `404 Not Found` (order not found or belongs to another user) | `ORIGINAL_REQUEST.md` R3 |
| 23 | Checkout | Public Order Tracking Lookup | Allow guest customers to track order status using unique order reference and phone number. | `orderNumber` (`SAGAT-XXXXXX`), `phone` | `200 OK` with sanitized order status and line items summary | `404 Not Found` (order reference and phone mismatch) | `ORIGINAL_REQUEST.md` R3 |
| 24 | Admin Catalog | Watch CRUD - Create Watch | Admin creates new watch with multi-language descriptions (`en`, `tk`, `ru`), complete technical specs, images, stock count, and TMT price. | Full watch payload including specs, stock, priceTmt | `201 Created` with created watch DTO | `400 Bad Request` (validation errors), `401 Unauthorized`, `403 Forbidden`, `409 Conflict` (duplicate SKU) | `ORIGINAL_REQUEST.md` R4 |
| 25 | Admin Catalog | Watch CRUD - Update Watch | Admin updates existing watch details, specifications, price in TMT, and stock levels. | `watchId`, updated watch fields | `200 OK` with updated watch DTO | `400 Bad Request` (validation errors), `401 Unauthorized`, `403 Forbidden`, `404 Not Found` | `ORIGINAL_REQUEST.md` R4 |
| 26 | Admin Catalog | Watch CRUD - Quick Stock Update | Rapid inventory adjustment endpoint for admin inventory management. | `watchId`, `stock` (integer >= 0) | `200 OK` with updated stock count | `400 Bad Request` (negative stock), `401 Unauthorized`, `403 Forbidden`, `404 Not Found` | `ORIGINAL_REQUEST.md` R4 |
| 27 | Admin Catalog | Watch CRUD - Delete/Archive Watch | Remove watch or mark inactive if existing order references exist. | `watchId` | `200 OK` / `204 No Content` | `401 Unauthorized`, `403 Forbidden`, `404 Not Found` | `ORIGINAL_REQUEST.md` R4 |
| 28 | Admin Orders | Order Management List & Filter | List all customer orders with filtering by status (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`), date range, search query, and pagination. | Query params: `status`, `search`, `page`, `limit` | `200 OK` with paginated orders list and summary counts | `401 Unauthorized`, `403 Forbidden` | `ORIGINAL_REQUEST.md` R4 |
| 29 | Admin Orders | Order Detail Inspection | Inspect full order line items, snapshots of watch specs at purchase time, customer delivery address, contact info, and status history. | `orderId` in path | `200 OK` with complete order detail DTO | `401 Unauthorized`, `403 Forbidden`, `404 Not Found` | `ORIGINAL_REQUEST.md` R4 |
| 30 | Admin Orders | Order Status Transition & Stock Restoration | Update order status. If order is transitioned to `Cancelled`, automatically replenish inventory for all line items atomically. | `orderId`, `status` (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) | `200 OK` with updated order DTO | `400 Bad Request` (invalid status transition), `401 Unauthorized`, `403 Forbidden`, `404 Not Found` | `ORIGINAL_REQUEST.md` R4 |
| 31 | Admin Analytics | Store Sales & Performance Analytics | Provide executive metrics: total revenue in TMT, total order count, order status breakdown, low-stock alerts, and top-selling watches. | None (admin auth required) | `200 OK` with analytics dashboard metrics object | `401 Unauthorized`, `403 Forbidden` | `ORIGINAL_REQUEST.md` R4 |
| 32 | Admin Analytics | Low-Stock Threshold Alerting | List watches whose current inventory is at or below the configured low-stock threshold (default <= 3). | Query param: `threshold` (default: 3) | `200 OK` with array of low-stock watch records | `401 Unauthorized`, `403 Forbidden` | `ORIGINAL_REQUEST.md` R4 |

---

## Edge Cases

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | User Registration | Registration with existing email (case-insensitive, e.g. `User@Sagat.tm` vs `user@sagat.tm`) | Normalized to lowercase; second attempt rejected with `409 Conflict` and message `"An account with this email already exists"`. |
| 2 | User Registration | Weak password (< 8 chars, or missing digit/letter) | Rejected with `400 Bad Request` and detailed validation error array. |
| 3 | User Login | Valid email with incorrect password | Rejected with `401 Unauthorized` and generic message `"Invalid email or password"` to prevent account enumeration. |
| 4 | RBAC Guarding | Non-admin customer Bearer token sent to `/api/admin/*` endpoints | Rejected immediately with `403 Forbidden` (`{"error": "Forbidden", "message": "Administrative privileges required"}`). |
| 5 | RBAC Guarding | Request to protected customer route (`/api/users/profile`, `/api/orders`) without Authorization header | Rejected immediately with `401 Unauthorized` (`{"error": "Unauthorized", "message": "Authentication required"}`). |
| 6 | Wishlist Addition | Adding the same watchId multiple times for the same user | Handled idempotently. DB unique constraint `[userId, watchId]` prevents duplicates; returns `200 OK` or `201 Created` with current wishlist. |
| 7 | Wishlist Sync | Merging guest wishlist containing watchIds that no longer exist in catalog | Non-existent watch IDs are silently pruned or filtered out; only valid watch IDs are linked to user wishlist. |
| 8 | Customer Review | Rating value out of range (e.g. `0`, `6`, `3.5`, `-1`) | Rejected with `400 Bad Request` (`"Rating must be an integer between 1 and 5"`). |
| 9 | Customer Review | Submitting a second review for the same watch by the same user | Unique constraint `[userId, watchId]` triggered. If configured as update, updates existing review and recalculates averages; if strict single-submission, returns `409 Conflict`. |
| 10 | Review Recalculation | Deleting the sole review of a watch | Aggregate calculation yields `COUNT = 0`; `averageRating` safely resets to `0.0` or `null`, `reviewCount` resets to `0` without division-by-zero errors. |
| 11 | Cart Quantity | Adding quantity `0` or negative quantity (`-2`) to cart | Rejected with `400 Bad Request` (`"Quantity must be a positive integer"`). |
| 12 | Cart Inventory Check | Adding quantity that exceeds available inventory (e.g. stock is 2, requesting 3) | Rejected with `400 Bad Request` (`"Cannot add 3 units; only 2 units in stock"`). |
| 13 | Cart Update Race Condition | Watch stock is reduced to 1 by another order while user has 2 in cart | On cart fetch or checkout prepare, item is flagged with `isQuantityExceeded: true` and current available stock; checkout blocked until user adjusts quantity. |
| 14 | Checkout Concurrency | Two users attempt to purchase the last unit (stock = 1) simultaneously | ACID database transaction with atomic decrement (`UPDATE watches SET stock = stock - 1 WHERE id = :id AND stock >= 1`). First user succeeds (rows affected = 1); second user fails (rows affected = 0), transaction rolls back, and returns `409 Conflict` (`"Item out of stock"`). |
| 15 | Order Placement | Cart is empty (`itemCount === 0`) when invoking `/api/checkout` | Rejected with `400 Bad Request` (`"Cannot checkout with an empty cart"`). |
| 16 | Order Reference Collision | Generated order reference (e.g. `SAGAT-7K9B2A`) happens to match an existing order | Order generator executes uniqueness check with retry loop (up to 5 attempts) to guarantee collision-free reference generation. |
| 17 | Order Cancellation | Admin cancels an order previously in `Pending` or `Processing` status | Order status updated to `Cancelled`; an ACID transaction immediately executes `UPDATE watches SET stock = stock + item.quantity` for each order line item. |
| 18 | Order Cancellation Double Reversal | Admin attempts to cancel an already `Cancelled` order | State machine rejects transition with `400 Bad Request` (`"Order is already cancelled; inventory cannot be re-restored"`). |
| 19 | Admin Analytics | Revenue calculation when cancelled or refunded orders exist | Orders with status `Cancelled` are strictly excluded from `totalRevenueTmt` calculations (`WHERE status != 'Cancelled'`). |
| 20 | Watch Price In TMT | Price provided as float with multiple decimal fractions (e.g. `1249.999`) | Sanitized and stored either as integer cents (`124999` in smallest currency unit) or strictly rounded to 2 decimal places (`1250.00` or `1249.99`). |

---

## 1. Domain Specification: User Authentication & Role-Based Access Control (RBAC)

### 1.1 Architecture & Security Standards
- **Password Security**: Passwords must be hashed using `bcrypt` (minimum 10 salt rounds) or `argon2id`. Plaintext passwords must never be logged or stored.
- **Session & Token Management**:
  - Stateless JSON Web Tokens (JWT) signed using HMAC-SHA256 with a strong secret key (`JWT_SECRET` from environment variables).
  - Token payload:
    ```json
    {
      "sub": "usr_8f9e2b1a-3c4d-4e5f-b6a7-8c9d0e1f2a3b",
      "email": "customer@sagat.tm",
      "role": "customer",
      "iat": 1793214000,
      "exp": 1793818800
    }
    ```
  - Expiration: Access tokens expire in 7 days (or 24 hours with refresh tokens).
  - Transport: Client sends token via `Authorization: Bearer <token>` header. Support for HTTP-only, SameSite Secure cookies is also supported for enhanced web security.
- **Input Validation**:
  - Email: Standard RFC 5322 regex, trimmed, converted to lowercase.
  - Password: Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 number.
  - Phone: Validated format (e.g. `+993XXXXXXXX` or international phone regex).

### 1.2 Default Pre-Seeded Accounts
The application database must be automatically seeded on startup with the following test accounts:

1. **System Administrator Account**:
   - **Email**: `admin@sagat.tm`
   - **Password**: `Admin123!`
   - **Full Name**: `Sagat Store Administrator`
   - **Role**: `admin`
   - **Phone**: `+993-12-920000`
   - **Address**: `1972 (Atamyrat Niyazow) Avenue, Ashgabat, Turkmenistan`

2. **Primary Verified Customer Account**:
   - **Email**: `customer@sagat.tm`
   - **Password**: `Customer123!`
   - **Full Name**: `Arslan Berdiyev`
   - **Role**: `customer`
   - **Phone**: `+993-65-112233`
   - **Address**: `Magtymguly Avenue 45, Apt 12, Ashgabat, 744000, Turkmenistan`

3. **Secondary Customer Account (for multi-user review & order testing)**:
   - **Email**: `merdan@sagat.tm`
   - **Password**: `Merdan123!`
   - **Full Name**: `Merdan Orazov`
   - **Role**: `customer`
   - **Phone**: `+993-62-445566`
   - **Address**: `Bitarap Turkmenistan Street 88, Ashgabat, 744005, Turkmenistan`

### 1.3 RBAC Permission Matrix

| Resource / Endpoint | Public / Guest | Customer | Admin |
|---------------------|:--------------:|:--------:|:-----:|
| Browse & Search Catalog (`/api/watches`) | Read | Read | Read / Write |
| View Watch Details & Reviews (`/api/watches/:id`) | Read | Read | Read / Write |
| Manage Shopping Cart (`/api/cart/*`) | Full (Session) | Full (DB) | Full |
| Submit Review (`POST /api/watches/:id/reviews`) | Denied (`401`) | Allowed | Allowed |
| Moderate / Delete Reviews (`/api/admin/reviews/*`) | Denied (`401`) | Denied (`403`) | Allowed |
| Place Order (`POST /api/checkout`) | Allowed (Guest) | Allowed | Allowed |
| View Own Order History (`/api/orders/my-orders`) | Denied (`401`) | Allowed (Own) | Allowed (Own) |
| Manage All Orders & Statuses (`/api/admin/orders/*`) | Denied (`401`) | Denied (`403`) | Allowed |
| Watch Catalog CRUD (`/api/admin/watches/*`) | Denied (`401`) | Denied (`403`) | Allowed |
| View Sales Analytics (`/api/admin/analytics/*`) | Denied (`401`) | Denied (`403`) | Allowed |

---

## 2. Domain Specification: Wishlist & Customer Reviews

### 2.1 Wishlist (Favorites) System
- **Dual-State Persistence**:
  - **Guest Users**: Wishlist watch IDs stored in client-side persistent storage (localStorage key `sagat_wishlist = ["w_1", "w_2"]`) or server guest session.
  - **Authenticated Users**: Persisted in database table `wishlist_items` (`id`, `userId`, `watchId`, `createdAt`).
  - **Merge / Sync on Login**: When a customer logs in, any watch IDs from guest storage are sent to `POST /api/wishlist/sync`. The server performs an idempotent upsert:
    ```sql
    INSERT INTO wishlist_items (id, userId, watchId, createdAt)
    VALUES (:id, :userId, :watchId, CURRENT_TIMESTAMP)
    ON CONFLICT (userId, watchId) DO NOTHING;
    ```
- **Response Hydration**:
  - `GET /api/wishlist` returns fully populated watch DTOs, including:
    - `id`, `brand`, `model`, `priceTmt`, `stock`, `mainImage`, `isAvailable`, `averageRating`.
  - Enables the frontend to immediately render wishlist cards with live pricing in TMT and stock status badges.

### 2.2 Customer Reviews & Dynamic Rating Recalculation
- **Submission Rules**:
  - Only authenticated users can submit a review (`POST /api/watches/:watchId/reviews`).
  - Inputs: `rating` (integer 1..5), `comment` (string, minimum 3 characters, maximum 1000 characters).
  - Single review constraint: Compound unique index on `(userId, watchId)`. If user submits again, server updates the existing review rather than creating duplicate entries.
- **Dynamic Aggregate Recalculation Algorithm**:
  Whenever a review is inserted, updated, or deleted (via customer action or admin moderation), execute recalculation inside the transaction:
  ```sql
  SELECT COUNT(id) AS review_count, COALESCE(AVG(rating), 0) AS avg_rating
  FROM reviews
  WHERE watchId = :watchId;
  
  UPDATE watches
  SET averageRating = ROUND(:avg_rating, 1),
      reviewCount = :review_count
  WHERE id = :watchId;
  ```
- **Admin Moderation**:
  - Admins can list all reviews (`GET /api/admin/reviews`) with sorting and watch filtering.
  - Admins can delete spam or offensive reviews (`DELETE /api/admin/reviews/:id`). Deletion triggers the recalculation algorithm immediately so that the watch's rating stays 100% accurate.

---

## 3. Domain Specification: Persistent Shopping Cart & Checkout Flow

### 3.1 Shopping Cart Mechanics
- **Cart Identity**:
  - Authenticated: Linked to `userId`.
  - Guest: Linked to `guestSessionId` (UUID passed via header `x-cart-session-id` or cookie `sagat_cart_session`).
- **Cart Data Structure**:
  ```json
  {
    "id": "cart_12345",
    "items": [
      {
        "id": "ci_987",
        "watchId": "watch_submariner",
        "brand": "Rolex",
        "model": "Submariner Date 41mm",
        "image": "/images/watches/rolex-submariner-1.webp",
        "unitPriceTmt": 125000.00,
        "quantity": 1,
        "itemTotalTmt": 125000.00,
        "availableStock": 4,
        "isStockAvailable": true
      }
    ],
    "itemCount": 1,
    "subtotalTmt": 125000.00,
    "shippingFeeTmt": 0.00,
    "totalTmt": 125000.00,
    "currency": "TMT"
  }
  ```
- **Cart Business Logic**:
  - Adding item (`POST /api/cart/items`): If watch already in cart, increment quantity; otherwise create item. If total requested quantity exceeds current watch inventory, reject with `400 Bad Request`.
  - Updating item (`PATCH /api/cart/items/:itemId`): If requested `quantity <= 0`, remove item. If `quantity > watch.stock`, return `400 Bad Request` specifying available stock.
  - Currency formatting: All calculations rounded to 2 decimal places in `TMT`. Free delivery applied for orders over 1,000 TMT; standard delivery fee (e.g. 30 TMT) applied otherwise.

### 3.2 Checkout & Atomic Inventory Decrement
- **Unique Order Reference Format**:
  - Format: `SAGAT-` followed by 6 alphanumeric uppercase characters, excluding easily confused characters (e.g. O/0, I/1):
    `SAGAT-[2-9A-HJ-NP-Z]{6}` (e.g. `SAGAT-7B4K9X`, `SAGAT-8M2Y6W`).
- **Atomic Order Placement Pipeline**:
  The endpoint `POST /api/checkout` must execute the following sequence within an ACID database transaction:
  1. **Lock & Verify Cart**:
     - Check cart contains at least 1 item.
     - Retrieve all cart items with current product catalog records.
  2. **Inventory Validation & Decrement**:
     - For each item in the cart, execute an atomic update query:
       ```sql
       UPDATE watches
       SET stock = stock - :orderQuantity
       WHERE id = :watchId AND stock >= :orderQuantity;
       ```
     - Check rows affected: If `affectedRows === 0`, it indicates inventory is insufficient (concurrent purchase occurred).
     - Rollback entire transaction immediately and return:
       ```json
       {
         "statusCode": 409,
         "error": "Conflict",
         "code": "INSUFFICIENT_STOCK",
         "message": "Stock for watch 'Omega Speedmaster' is insufficient to fulfill order.",
         "details": { "watchId": "watch_speedmaster", "requested": 2, "available": 1 }
       }
       ```
  3. **Order Header Record Creation**:
     - Insert into `orders` table:
       - `orderNumber`: Generated unique reference (`SAGAT-XXXXXX`).
       - `userId`: Authenticated user ID (or null for guest checkout).
       - `status`: `'Pending'`.
       - `customerName`, `customerEmail`, `customerPhone`.
       - `shippingAddressLine1`, `shippingAddressLine2`, `city`, `postalCode`.
       - `subtotalTmt`, `shippingFeeTmt`, `totalTmt`, `currency: 'TMT'`.
       - `paymentMethod`: (`cash_on_delivery` | `card_on_delivery` | `bank_transfer`).
       - `paymentStatus`: `'Pending'`.
       - `createdAt`: Current timestamp.
  4. **Order Items Snapshot Creation**:
     - For each item, insert into `order_items` table:
       - `orderId`: FK to created order.
       - `watchId`: FK to watch.
       - `brand`: Snapshot of brand name.
       - `model`: Snapshot of model name.
       - `unitPriceTmt`: Snapshot of unit price in TMT at moment of purchase.
       - `quantity`: Purchased units.
       - `subtotalTmt`: `unitPriceTmt * quantity`.
       - `mainImage`: Snapshot of image path.
  5. **Clear Active Cart**:
     - Delete all items belonging to the active cart.
  6. **Commit Transaction**:
     - Commit the transaction. Return `201 Created` with full order DTO.

### 3.3 Order Status Lifecycle & Inventory Restoration

```
           ┌───────────┐
           │  Pending  │
           └─────┬─────┘
                 │ (Admin confirms order)
                 ▼
           ┌───────────┐
           │Processing │
           └─────┬─────┘
                 │ (Shipped with courier)
                 ▼
           ┌───────────┐
           │  Shipped  │
           └─────┬─────┘
                 │ (Delivered & paid)
                 ▼
           ┌───────────┐
           │ Delivered │
           └───────────┘
                 ▲
                 │ (Can cancel from Pending or Processing)
           ┌─────┴─────┐
           │ Cancelled │───► ATOMIC STOCK RESTORATION
           └───────────┘     UPDATE watches SET stock = stock + item.quantity
```

- **Stock Restoration Protocol**:
  When an admin updates an order's status to `Cancelled` (`PATCH /api/admin/orders/:id/status`):
  - Check current status. If already `Cancelled`, reject transition with `400 Bad Request`.
  - Inside a transaction:
    1. Update order status to `Cancelled`.
    2. For each line item in `order_items`:
       ```sql
       UPDATE watches
       SET stock = stock + :itemQuantity
       WHERE id = :itemWatchId;
       ```
    3. Commit transaction.

---

## 4. Domain Specification: Store Management Admin Dashboard & Analytics

### 4.1 Watch Catalog & Technical Specifications CRUD
- **Attributes Managed**:
  - `brand` (e.g., Rolex, Omega, Seiko, Tissot, Casio, Patek Philippe, Tudor, Longines, Breitling, Tag Heuer, Hamilton, IWC).
  - `model` (e.g., Submariner Date, Speedmaster Professional, Alpinist, PRX Powermatic 80).
  - `sku` (Unique stock keeping unit, e.g., `ROL-SUB-41`, `SEI-ALP-39`).
  - `priceTmt` (Decimal > 0, denominated in TMT).
  - `stock` (Integer >= 0).
  - `movementType` (`Automatic`, `Quartz`, `Mechanical`, `Solar`).
  - `caseDiameterMm` (Float, e.g., 39.5, 40.0, 42.0).
  - `caseThicknessMm` (Float, e.g., 12.4).
  - `waterResistanceAtm` (Integer, e.g., 3, 5, 10, 20, 30, 100).
  - `strapMaterial` (`Leather`, `Stainless Steel`, `Titanium`, `Silicone`, `Ceramic`, `Fabric`).
  - `crystalType` (`Sapphire`, `Mineral`, `Hardlex`, `Acrylic`).
  - `dialColor` (e.g., Black, Blue, Silver, Green, White).
  - `caseMaterial` (e.g., 316L Stainless Steel, Grade 5 Titanium, 18K Yellow Gold).
  - `warrantyMonths` (Integer, e.g., 24, 60).
  - `images` (JSON array of image paths/URLs, minimum 1 image required).
  - `descriptionEn`, `descriptionTk`, `descriptionRu` (Multi-language product descriptions).
  - `isFeatured` (Boolean), `isAvailable` (Boolean).

### 4.2 Order Management Workflow
- **List Orders** (`GET /api/admin/orders`):
  - Filters: `status` (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`), `search` (matches order reference, customer name, phone, or email), `page`, `limit`, `sortBy` (default `createdAt:desc`).
- **Inspect Order** (`GET /api/admin/orders/:id`):
  - Detailed line items with prices, quantities, watch specifications, customer delivery address, contact info, notes, and payment status.
- **Update Order Status** (`PATCH /api/admin/orders/:id/status`):
  - Modifies status with automatic inventory restock on cancellation.

### 4.3 Sales Analytics Engine (`GET /api/admin/analytics/summary`)
The analytics engine must aggregate store metrics in real-time or near-real-time:
1. **Total Revenue (`totalRevenueTmt`)**:
   - Sum of `totalTmt` for all non-cancelled orders:
     ```sql
     SELECT COALESCE(SUM(totalTmt), 0) AS total_revenue
     FROM orders
     WHERE status != 'Cancelled';
     ```
2. **Total Orders Count (`totalOrdersCount`)**:
   - Count of all orders placed:
     ```sql
     SELECT COUNT(id) AS total_orders FROM orders;
     ```
3. **Order Status Breakdown (`statusBreakdown`)**:
   - Map of order count per status:
     ```json
     {
       "pending": 4,
       "processing": 2,
       "shipped": 5,
       "delivered": 18,
       "cancelled": 1
     }
     ```
4. **Low-Stock Inventory Alert (`lowStockThreshold` = 3)**:
   - Identifies watches in urgent need of replenishment:
     ```sql
     SELECT id, brand, model, sku, stock, priceTmt
     FROM watches
     WHERE stock <= :threshold AND isAvailable = true
     ORDER BY stock ASC;
     ```
5. **Top-Selling Watches (`topSellingWatches`)**:
   - Aggregated units sold and total revenue per watch:
     ```sql
     SELECT w.id, w.brand, w.model, w.sku,
            SUM(oi.quantity) AS total_units_sold,
            SUM(oi.subtotalTmt) AS total_revenue_tmt
     FROM order_items oi
     JOIN orders o ON o.id = oi.orderId
     JOIN watches w ON w.id = oi.watchId
     WHERE o.status != 'Cancelled'
     GROUP BY w.id, w.brand, w.model, w.sku
     ORDER BY total_units_sold DESC
     LIMIT 5;
     ```

---

## 5. Master REST API Endpoint Catalog

All endpoints return JSON responses. Protected endpoints require header `Authorization: Bearer <token>`.

### 5.1 Authentication & User Endpoints

#### 1. Register Account
- **Method & Path**: `POST /api/auth/register`
- **Auth**: Public
- **Request Body**:
  ```json
  {
    "email": "customer@sagat.tm",
    "password": "Customer123!",
    "fullName": "Arslan Berdiyev",
    "phone": "+993-65-112233"
  }
  ```
- **Validation**:
  - `email`: valid format, unique.
  - `password`: min 8 chars, 1 uppercase, 1 lowercase, 1 number.
  - `fullName`: string, min 2 chars.
  - `phone`: valid phone string.
- **Success Response** (`201 Created`):
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "usr_c482a9",
      "email": "customer@sagat.tm",
      "fullName": "Arslan Berdiyev",
      "phone": "+993-65-112233",
      "role": "customer",
      "createdAt": "2026-10-28T20:30:00.000Z"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: `{"error": "ValidationError", "message": "Password must be at least 8 characters long and contain uppercase, lowercase, and numeric characters"}`
  - `409 Conflict`: `{"error": "Conflict", "message": "Email is already registered"}`

#### 2. User Login
- **Method & Path**: `POST /api/auth/login`
- **Auth**: Public
- **Request Body**:
  ```json
  {
    "email": "admin@sagat.tm",
    "password": "Admin123!"
  }
  ```
- **Success Response** (`200 OK`):
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "usr_adm001",
      "email": "admin@sagat.tm",
      "fullName": "Sagat Store Administrator",
      "phone": "+993-12-920000",
      "role": "admin"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Missing email or password.
  - `401 Unauthorized`: `{"error": "Unauthorized", "message": "Invalid email or password"}`

#### 3. Current User Profile
- **Method & Path**: `GET /api/auth/me`
- **Auth**: Customer or Admin (`Bearer <token>`)
- **Success Response** (`200 OK`):
  ```json
  {
    "id": "usr_c482a9",
    "email": "customer@sagat.tm",
    "fullName": "Arslan Berdiyev",
    "phone": "+993-65-112233",
    "role": "customer",
    "savedAddress": {
      "addressLine1": "Magtymguly Avenue 45, Apt 12",
      "addressLine2": "",
      "city": "Ashgabat",
      "postalCode": "744000"
    }
  }
  ```
- **Error Responses**:
  - `401 Unauthorized`: Token missing or expired.

#### 4. Update Profile & Saved Delivery Details
- **Method & Path**: `PUT /api/auth/profile`
- **Auth**: Customer or Admin
- **Request Body**:
  ```json
  {
    "fullName": "Arslan Berdiyev",
    "phone": "+993-65-112233",
    "savedAddress": {
      "addressLine1": "Magtymguly Avenue 45, Apt 12",
      "addressLine2": "Near Monument of Neutrality",
      "city": "Ashgabat",
      "postalCode": "744000"
    }
  }
  ```
- **Success Response** (`200 OK`): Updated user object.

---

### 5.2 Wishlist Endpoints

#### 5. Get User Wishlist
- **Method & Path**: `GET /api/wishlist`
- **Auth**: Optional / Customer (or guest session via header `x-guest-id`)
- **Success Response** (`200 OK`):
  ```json
  {
    "items": [
      {
        "watchId": "wtch_01",
        "brand": "Rolex",
        "model": "Submariner Date",
        "priceTmt": 125000.00,
        "stock": 4,
        "mainImage": "/images/watches/rolex-submariner-1.webp",
        "isAvailable": true,
        "averageRating": 4.9,
        "addedAt": "2026-10-28T21:00:00.000Z"
      }
    ],
    "count": 1
  }
  ```

#### 6. Add Watch to Wishlist
- **Method & Path**: `POST /api/wishlist`
- **Auth**: Customer or Guest
- **Request Body**:
  ```json
  {
    "watchId": "wtch_01"
  }
  ```
- **Success Response** (`200 OK` or `201 Created`):
  ```json
  {
    "message": "Watch added to wishlist",
    "watchId": "wtch_01",
    "inWishlist": true
  }
  ```
- **Error Responses**:
  - `404 Not Found`: Watch ID does not exist.

#### 7. Remove Watch from Wishlist
- **Method & Path**: `DELETE /api/wishlist/:watchId`
- **Auth**: Customer or Guest
- **Success Response** (`200 OK` or `204 No Content`):
  ```json
  {
    "message": "Watch removed from wishlist",
    "watchId": "wtch_01",
    "inWishlist": false
  }
  ```

#### 8. Sync Guest Wishlist on Login
- **Method & Path**: `POST /api/wishlist/sync`
- **Auth**: Customer (`Bearer <token>`)
- **Request Body**:
  ```json
  {
    "watchIds": ["wtch_01", "wtch_04", "wtch_09"]
  }
  ```
- **Success Response** (`200 OK`):
  ```json
  {
    "syncedCount": 3,
    "items": ["wtch_01", "wtch_04", "wtch_09"]
  }
  ```

---

### 5.3 Reviews & Ratings Endpoints

#### 9. Submit Customer Review
- **Method & Path**: `POST /api/watches/:watchId/reviews`
- **Auth**: Customer (`Bearer <token>`)
- **Request Body**:
  ```json
  {
    "rating": 5,
    "comment": "Exceptional craftsmanship. The accuracy is within +1 second per day, and the bracelet is extraordinarily comfortable."
  }
  ```
- **Success Response** (`201 Created`):
  ```json
  {
    "id": "rev_7819",
    "watchId": "wtch_01",
    "userId": "usr_c482a9",
    "userName": "Arslan Berdiyev",
    "rating": 5,
    "comment": "Exceptional craftsmanship...",
    "createdAt": "2026-10-28T21:15:00.000Z",
    "watchUpdatedRating": {
      "averageRating": 4.9,
      "reviewCount": 8
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Rating not in 1..5 range, or comment too short (< 3 chars).
  - `401 Unauthorized`: Not logged in.
  - `404 Not Found`: Watch not found.
  - `409 Conflict`: User has already reviewed this watch.

#### 10. List Reviews for Watch
- **Method & Path**: `GET /api/watches/:watchId/reviews`
- **Auth**: Public
- **Query Params**: `page` (default: 1), `limit` (default: 10)
- **Success Response** (`200 OK`):
  ```json
  {
    "watchId": "wtch_01",
    "averageRating": 4.9,
    "reviewCount": 8,
    "reviews": [
      {
        "id": "rev_7819",
        "userName": "Arslan Berdiyev",
        "rating": 5,
        "comment": "Exceptional craftsmanship...",
        "createdAt": "2026-10-28T21:15:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "totalReviews": 8
    }
  }
  ```

---

### 5.4 Shopping Cart Endpoints

#### 11. Get Current Cart
- **Method & Path**: `GET /api/cart`
- **Headers**: Optional `Authorization: Bearer <token>`, Optional `x-cart-session-id: <uuid>`
- **Success Response** (`200 OK`):
  ```json
  {
    "id": "cart_8271",
    "items": [
      {
        "id": "item_01",
        "watchId": "wtch_01",
        "brand": "Rolex",
        "model": "Submariner Date",
        "unitPriceTmt": 125000.00,
        "quantity": 1,
        "itemTotalTmt": 125000.00,
        "availableStock": 4,
        "mainImage": "/images/watches/rolex-submariner-1.webp"
      }
    ],
    "itemCount": 1,
    "subtotalTmt": 125000.00,
    "shippingFeeTmt": 0.00,
    "totalTmt": 125000.00,
    "currency": "TMT"
  }
  ```

#### 12. Add Item to Cart
- **Method & Path**: `POST /api/cart/items`
- **Request Body**:
  ```json
  {
    "watchId": "wtch_01",
    "quantity": 1
  }
  ```
- **Validation**:
  - `quantity`: integer >= 1.
  - `quantity + existingCartQuantity <= watch.stock`.
- **Success Response** (`200 OK` or `201 Created`): Returns updated cart object.
- **Error Responses**:
  - `400 Bad Request`: `{"error": "InsufficientStock", "message": "Cannot add 2 units. Only 1 remaining in stock."}`
  - `404 Not Found`: Watch does not exist.

#### 13. Update Item Quantity
- **Method & Path**: `PATCH /api/cart/items/:itemId`
- **Request Body**:
  ```json
  {
    "quantity": 2
  }
  ```
- **Success Response** (`200 OK`): Returns updated cart object.
- **Error Responses**:
  - `400 Bad Request`: Requested quantity exceeds available stock.
  - `404 Not Found`: Item not in cart.

#### 14. Remove Item from Cart
- **Method & Path**: `DELETE /api/cart/items/:itemId`
- **Success Response** (`200 OK`): Returns updated cart object.

#### 15. Clear Cart
- **Method & Path**: `DELETE /api/cart`
- **Success Response** (`204 No Content` or `200 OK` with empty cart):

---

### 5.5 Checkout & Orders Endpoints

#### 16. Checkout & Order Placement
- **Method & Path**: `POST /api/checkout`
- **Headers**: Optional `Authorization: Bearer <token>`, Optional `x-cart-session-id: <uuid>`
- **Request Body**:
  ```json
  {
    "customer": {
      "fullName": "Arslan Berdiyev",
      "email": "customer@sagat.tm",
      "phone": "+993-65-112233"
    },
    "shippingAddress": {
      "addressLine1": "Magtymguly Avenue 45, Apt 12",
      "addressLine2": "Near Neutrality Monument",
      "city": "Ashgabat",
      "postalCode": "744000"
    },
    "paymentMethod": "cash_on_delivery",
    "notes": "Please call 30 minutes before arrival"
  }
  ```
- **Success Response** (`201 Created`):
  ```json
  {
    "orderNumber": "SAGAT-7B4K9X",
    "id": "ord_91823",
    "status": "Pending",
    "customer": {
      "fullName": "Arslan Berdiyev",
      "email": "customer@sagat.tm",
      "phone": "+993-65-112233"
    },
    "shippingAddress": {
      "addressLine1": "Magtymguly Avenue 45, Apt 12",
      "addressLine2": "Near Neutrality Monument",
      "city": "Ashgabat",
      "postalCode": "744000"
    },
    "items": [
      {
        "watchId": "wtch_01",
        "brand": "Rolex",
        "model": "Submariner Date",
        "unitPriceTmt": 125000.00,
        "quantity": 1,
        "subtotalTmt": 125000.00
      }
    ],
    "subtotalTmt": 125000.00,
    "shippingFeeTmt": 0.00,
    "totalTmt": 125000.00,
    "currency": "TMT",
    "paymentMethod": "cash_on_delivery",
    "paymentStatus": "Pending",
    "createdAt": "2026-10-28T21:30:00.000Z"
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Cart is empty, or required customer/shipping fields are missing.
  - `409 Conflict`: `{"error": "StockDepleted", "message": "Product 'Rolex Submariner Date' is out of stock", "watchId": "wtch_01"}`

#### 17. Customer Order History
- **Method & Path**: `GET /api/orders/my-orders`
- **Auth**: Customer (`Bearer <token>`)
- **Success Response** (`200 OK`):
  ```json
  {
    "orders": [
      {
        "id": "ord_91823",
        "orderNumber": "SAGAT-7B4K9X",
        "status": "Pending",
        "totalTmt": 125000.00,
        "currency": "TMT",
        "itemCount": 1,
        "createdAt": "2026-10-28T21:30:00.000Z"
      }
    ]
  }
  ```

#### 18. Customer Single Order Inspection
- **Method & Path**: `GET /api/orders/:id`
- **Auth**: Customer (must own order) or Admin
- **Success Response** (`200 OK`): Full order DTO with item snapshots and delivery address.
- **Error Responses**:
  - `401 Unauthorized`: Not logged in.
  - `403 Forbidden`: Order belongs to a different user.
  - `404 Not Found`: Order does not exist.

#### 19. Public Guest Order Status Lookup
- **Method & Path**: `GET /api/orders/track`
- **Auth**: Public
- **Query Params**: `orderNumber` (e.g. `SAGAT-7B4K9X`), `phone` (e.g. `+993-65-112233`)
- **Success Response** (`200 OK`):
  ```json
  {
    "orderNumber": "SAGAT-7B4K9X",
    "status": "Pending",
    "totalTmt": 125000.00,
    "currency": "TMT",
    "createdAt": "2026-10-28T21:30:00.000Z",
    "items": [
      {
        "brand": "Rolex",
        "model": "Submariner Date",
        "quantity": 1
      }
    ]
  }
  ```
- **Error Responses**:
  - `404 Not Found`: No matching order found for provided reference and phone number.

---

### 5.6 Store Management Admin Dashboard Endpoints

*All endpoints in this section require `role: "admin"`.*  
*If unauthenticated -> `401 Unauthorized` (`{"error": "Unauthorized", "message": "Authentication required"}`).*  
*If authenticated customer -> `403 Forbidden` (`{"error": "Forbidden", "message": "Admin privileges required"}`).*

#### 20. Admin Watch List (Inventory Management)
- **Method & Path**: `GET /api/admin/watches`
- **Auth**: Admin
- **Query Params**: `page`, `limit`, `search`, `brand`, `lowStock` (boolean: filter stock <= 3), `sortBy`, `sortOrder`
- **Success Response** (`200 OK`):
  ```json
  {
    "watches": [
      {
        "id": "wtch_01",
        "brand": "Rolex",
        "model": "Submariner Date",
        "sku": "ROL-SUB-41",
        "priceTmt": 125000.00,
        "stock": 4,
        "movementType": "Automatic",
        "isAvailable": true,
        "averageRating": 4.9,
        "reviewCount": 8
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 16, "totalPages": 1 }
  }
  ```

#### 21. Create Watch
- **Method & Path**: `POST /api/admin/watches`
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "brand": "Tudor",
    "model": "Black Bay 58",
    "sku": "TUD-BB58-39",
    "priceTmt": 39500.00,
    "stock": 5,
    "movementType": "Automatic",
    "caseDiameterMm": 39.0,
    "caseThicknessMm": 11.9,
    "waterResistanceAtm": 20,
    "strapMaterial": "Stainless Steel",
    "crystalType": "Sapphire",
    "dialColor": "Black",
    "caseMaterial": "316L Stainless Steel",
    "warrantyMonths": 60,
    "images": [
      "/images/watches/tudor-bb58-1.webp",
      "/images/watches/tudor-bb58-2.webp"
    ],
    "descriptionEn": "The Tudor Black Bay 58 is an homage to the brand's historic divers with modern manufacture caliber MT5402.",
    "descriptionTk": "Tudor Black Bay 58 meşhur taryhy çümdürijiler sagadyna bagyşlanan nusgawy we döwrebap mehanizmli sagatdyr.",
    "descriptionRu": "Tudor Black Bay 58 — дань уважения историческим дайверским часам с мануфактурным калибром MT5402.",
    "isFeatured": true,
    "isAvailable": true
  }
  ```
- **Success Response** (`201 Created`): Returns created watch DTO.
- **Error Responses**:
  - `400 Bad Request`: Validation failure on required specs or negative price/stock.
  - `409 Conflict`: SKU already exists.

#### 22. Update Watch Details & Specs
- **Method & Path**: `PUT /api/admin/watches/:id`
- **Auth**: Admin
- **Request Body**: Same schema as creation (all editable fields).
- **Success Response** (`200 OK`): Returns updated watch DTO.
- **Error Responses**:
  - `404 Not Found`: Watch not found.

#### 23. Quick Stock & Price Adjustment
- **Method & Path**: `PATCH /api/admin/watches/:id/inventory`
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "stock": 10,
    "priceTmt": 41000.00
  }
  ```
- **Success Response** (`200 OK`):
  ```json
  {
    "id": "wtch_tudor",
    "stock": 10,
    "priceTmt": 41000.00,
    "updatedAt": "2026-10-28T21:40:00.000Z"
  }
  ```

#### 24. Delete / Archive Watch
- **Method & Path**: `DELETE /api/admin/watches/:id`
- **Auth**: Admin
- **Success Response** (`200 OK` or `204 No Content`):
  ```json
  {
    "message": "Watch successfully deleted or archived",
    "id": "wtch_tudor"
  }
  ```

#### 25. Admin Orders List
- **Method & Path**: `GET /api/admin/orders`
- **Auth**: Admin
- **Query Params**: `status` (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`), `search` (order reference or customer name/phone), `page`, `limit`
- **Success Response** (`200 OK`):
  ```json
  {
    "orders": [
      {
        "id": "ord_91823",
        "orderNumber": "SAGAT-7B4K9X",
        "customerName": "Arslan Berdiyev",
        "customerEmail": "customer@sagat.tm",
        "customerPhone": "+993-65-112233",
        "totalTmt": 125000.00,
        "currency": "TMT",
        "status": "Pending",
        "paymentMethod": "cash_on_delivery",
        "paymentStatus": "Pending",
        "createdAt": "2026-10-28T21:30:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
  }
  ```

#### 26. Admin Order Detail Inspection
- **Method & Path**: `GET /api/admin/orders/:id`
- **Auth**: Admin
- **Success Response** (`200 OK`): Full order DTO including customer delivery address and array of line items with captured unit price in TMT.

#### 27. Update Order Status (With Inventory Reversal on Cancel)
- **Method & Path**: `PATCH /api/admin/orders/:id/status`
- **Auth**: Admin
- **Request Body**:
  ```json
  {
    "status": "Processing"
  }
  ```
- **Allowed Transitions**:
  - `Pending` -> `Processing`, `Cancelled`
  - `Processing` -> `Shipped`, `Cancelled`
  - `Shipped` -> `Delivered`
  - `Delivered` -> Final state (no direct cancellation without refund process)
  - `Cancelled` -> Final state (cannot be un-cancelled)
- **Success Response** (`200 OK`):
  ```json
  {
    "id": "ord_91823",
    "orderNumber": "SAGAT-7B4K9X",
    "previousStatus": "Pending",
    "currentStatus": "Processing",
    "inventoryRestored": false,
    "updatedAt": "2026-10-28T21:45:00.000Z"
  }
  ```

#### 28. Admin Review Moderation List
- **Method & Path**: `GET /api/admin/reviews`
- **Auth**: Admin
- **Query Params**: `watchId`, `rating`, `page`, `limit`
- **Success Response** (`200 OK`):
  ```json
  {
    "reviews": [
      {
        "id": "rev_7819",
        "watchId": "wtch_01",
        "watchModel": "Rolex Submariner Date",
        "userId": "usr_c482a9",
        "userName": "Arslan Berdiyev",
        "userEmail": "customer@sagat.tm",
        "rating": 5,
        "comment": "Exceptional craftsmanship...",
        "createdAt": "2026-10-28T21:15:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1 }
  }
  ```

#### 29. Admin Delete Review (With Aggregate Recomputation)
- **Method & Path**: `DELETE /api/admin/reviews/:id`
- **Auth**: Admin
- **Success Response** (`200 OK`):
  ```json
  {
    "message": "Review deleted and watch rating recomputed",
    "reviewId": "rev_7819",
    "watchId": "wtch_01",
    "newAverageRating": 4.8,
    "newReviewCount": 7
  }
  ```

#### 30. Sales & Store Analytics Summary
- **Method & Path**: `GET /api/admin/analytics/summary`
- **Auth**: Admin
- **Success Response** (`200 OK`):
  ```json
  {
    "totalRevenueTmt": 487200.00,
    "totalOrdersCount": 24,
    "averageOrderValueTmt": 20300.00,
    "currency": "TMT",
    "statusBreakdown": {
      "pending": 3,
      "processing": 2,
      "shipped": 4,
      "delivered": 14,
      "cancelled": 1
    },
    "lowStockAlerts": {
      "threshold": 3,
      "count": 2,
      "items": [
        {
          "id": "wtch_sub",
          "brand": "Rolex",
          "model": "Submariner Date",
          "sku": "ROL-SUB-41",
          "stock": 1,
          "priceTmt": 125000.00
        },
        {
          "id": "wtch_speed",
          "brand": "Omega",
          "model": "Speedmaster Professional",
          "sku": "OMG-SPD-42",
          "stock": 2,
          "priceTmt": 78000.00
        }
      ]
    },
    "topSellingWatches": [
      {
        "watchId": "wtch_seiko_alp",
        "brand": "Seiko",
        "model": "Prospex Alpinist",
        "sku": "SEI-ALP-39",
        "unitsSold": 7,
        "revenueTmt": 61600.00
      },
      {
        "watchId": "wtch_tissot_prx",
        "brand": "Tissot",
        "model": "PRX Powermatic 80",
        "sku": "TIS-PRX-40",
        "unitsSold": 5,
        "revenueTmt": 37500.00
      }
    ]
  }
  ```

---

## 6. Database Relational Schema & Constraints

To enforce data integrity, the schema must adhere to the following relational definitions and constraints:

```
┌──────────────────────┐         ┌──────────────────────┐
│        users         │         │       watches        │
├──────────────────────┤         ├──────────────────────┤
│ id (PK, UUID)        │◄───┐     │ id (PK, UUID)        │◄───┐
│ email (UNIQUE, TEXT) │    │     │ sku (UNIQUE, TEXT)   │    │
│ passwordHash (TEXT)  │    │     │ brand (TEXT)         │    │
│ fullName (TEXT)      │    │     │ model (TEXT)         │    │
│ phone (TEXT)         │    │     │ priceTmt (DECIMAL)   │    │
│ role (customer/admin)│    │     │ stock (INT >= 0)     │    │
│ savedAddress (JSON)  │    │     │ averageRating (FLOAT)│    │
│ createdAt (DATETIME) │    │     │ reviewCount (INT)    │    │
└──────────────────────┘    │     └──────────────────────┘    │
                            │                 ▲               │
┌──────────────────────┐    │                 │               │
│       reviews        │    │                 │               │
├──────────────────────┤    │                 │               │
│ id (PK, UUID)        │    │                 │               │
│ userId (FK) ─────────┼────┘                 │               │
│ watchId (FK) ────────┼──────────────────────┘               │
│ rating (INT 1..5)    │ UNIQUE (userId, watchId)             │
│ comment (TEXT)       │                                      │
│ createdAt (DATETIME) │                                      │
└──────────────────────┘                                      │
                                                              │
┌──────────────────────┐         ┌──────────────────────┐     │
│        orders        │         │     order_items      │     │
├──────────────────────┤         ├──────────────────────┤     │
│ id (PK, UUID)        │◄───┐     │ id (PK, UUID)        │     │
│ orderNumber (UNIQUE) │    └─────┼─ orderId (FK)        │     │
│ userId (FK, NULLABLE)│          │ watchId (FK) ────────┼─────┘
│ status (TEXT)        │          │ unitPriceTmt (DEC)   │
│ totalTmt (DECIMAL)   │          │ quantity (INT > 0)   │
│ customerName (TEXT)  │          │ subtotalTmt (DEC)    │
│ shippingAddress(JSON)│          └──────────────────────┘
└──────────────────────┘
```

### Table DDL Specifications

```sql
-- Users Table
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    passwordHash TEXT NOT NULL,
    fullName TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
    savedAddressLine1 TEXT,
    savedAddressLine2 TEXT,
    savedCity TEXT,
    savedPostalCode TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Watches Table
CREATE TABLE watches (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    priceTmt DECIMAL(12, 2) NOT NULL CHECK(priceTmt >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
    movementType TEXT NOT NULL CHECK(movementType IN ('Automatic', 'Quartz', 'Mechanical', 'Solar')),
    caseDiameterMm REAL NOT NULL CHECK(caseDiameterMm > 0),
    caseThicknessMm REAL,
    waterResistanceAtm INTEGER NOT NULL CHECK(waterResistanceAtm >= 0),
    strapMaterial TEXT NOT NULL,
    crystalType TEXT NOT NULL,
    dialColor TEXT,
    caseMaterial TEXT,
    warrantyMonths INTEGER DEFAULT 24,
    images TEXT NOT NULL, -- JSON array of image paths
    descriptionEn TEXT NOT NULL,
    descriptionTk TEXT NOT NULL,
    descriptionRu TEXT NOT NULL,
    averageRating REAL DEFAULT 0.0 CHECK(averageRating >= 0 AND averageRating <= 5),
    reviewCount INTEGER DEFAULT 0 CHECK(reviewCount >= 0),
    isFeatured BOOLEAN DEFAULT FALSE,
    isAvailable BOOLEAN DEFAULT TRUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Wishlist Table
CREATE TABLE wishlist_items (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

-- Reviews Table
CREATE TABLE reviews (
    id TEXT PRIMARY KEY,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    userName TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

-- Orders Table
CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT NOT NULL UNIQUE,
    userId TEXT REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
    customerName TEXT NOT NULL,
    customerEmail TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    shippingAddressLine1 TEXT NOT NULL,
    shippingAddressLine2 TEXT,
    shippingCity TEXT NOT NULL,
    shippingPostalCode TEXT NOT NULL,
    subtotalTmt DECIMAL(12, 2) NOT NULL,
    shippingFeeTmt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    totalTmt DECIMAL(12, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'TMT',
    paymentMethod TEXT NOT NULL DEFAULT 'cash_on_delivery',
    paymentStatus TEXT NOT NULL DEFAULT 'Pending',
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Order Items Table
CREATE TABLE order_items (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE RESTRICT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    unitPriceTmt DECIMAL(12, 2) NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    subtotalTmt DECIMAL(12, 2) NOT NULL,
    mainImage TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Shopping Cart Table
CREATE TABLE carts (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guestSessionId TEXT UNIQUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Shopping Cart Items Table
CREATE TABLE cart_items (
    id TEXT PRIMARY KEY,
    cartId TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cartId, watchId)
);
```

---

## 7. Verification & Automated Testing Matrix

To guarantee compliance with Acceptance Criteria R1–R5, the following test scenarios must be implemented in the integration test suite:

1. **Authentication & RBAC Suite**:
   - `test_register_success`: Registers valid user, confirms 201 Created and password hash stored.
   - `test_register_duplicate_email`: Confirms 409 Conflict.
   - `test_login_success`: Confirms valid JWT token returned for default `admin@sagat.tm` and `customer@sagat.tm`.
   - `test_admin_route_protection`: Unauthenticated request returns 401; customer token returns 403; admin token returns 200.

2. **Wishlist & Reviews Suite**:
   - `test_wishlist_add_and_remove`: Adds watch to wishlist, verifies `GET /api/wishlist`, removes watch.
   - `test_review_submission_and_rating_recalc`: Submits 5-star review from Customer 1 and 4-star review from Customer 2; asserts `averageRating === 4.5` and `reviewCount === 2`.
   - `test_review_moderation_deletion`: Admin deletes 4-star review; asserts `averageRating` updates to `5.0` and `reviewCount` to `1`.

3. **Cart & Transactional Checkout Suite**:
   - `test_cart_add_stock_exceeded`: Adding quantity > stock returns 400 Bad Request.
   - `test_checkout_atomic_decrement`: Place order for 2 units of watch with initial stock 5; asserts order created with reference `SAGAT-XXXXXX`, stock decremented to 3, and cart cleared.
   - `test_checkout_insufficient_stock_conflict`: Attempting to checkout when another user depleted stock returns 409 Conflict.
   - `test_order_cancellation_inventory_restoration`: Admin transitions order to `Cancelled`; asserts watch stock automatically replenished by 2 units (restored to 5).

4. **Admin Dashboard & Analytics Suite**:
   - `test_admin_watch_crud`: Admin creates new watch with multi-language descriptions, updates price/stock, and verifies changes.
   - `test_analytics_revenue_and_low_stock`: Computes total revenue from completed orders (excluding cancelled), verifies low-stock watches matching inventory <= 3 threshold.
