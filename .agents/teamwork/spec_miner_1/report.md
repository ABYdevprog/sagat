# Comprehensive Specification Report: Product Catalog, Localization, Currency & Filtering

**Author**: `spec_miner_1` (Specification Miner)  
**Date**: 2026-10-28  
**Project**: Sagat — Trilingual Luxury & Lifestyle Watch E-Commerce Platform  
**Target Currency**: Turkmenistani Manat (`TMT`)  
**Target Languages**: Turkmen (`tk`), Russian (`ru`), English (`en`)

---

## 1. Executive Summary

This specification document provides the exhaustive blueprint for Sagat's watch catalog data model, seed inventory, trilingual localization dictionaries, Turkmenistani Manat (`TMT`) financial and pricing calculations, and multi-faceted catalog filtering and search engine.

All specifications adhere strictly to:
- Production-grade schema design with rich horological attributes.
- Trilingual equivalence across Turkmen (`tk`), Russian (`ru`), and English (`en`) with zero untranslated keys.
- Deterministic monetary calculations strictly denominated in `TMT`.
- Boolean intersection logic for multi-criteria watch discovery.

---

## 2. Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | Catalog Data Model | Technical Attributes Schema | Complete horological data model including movement, caliber, case diameter, thickness, lug width, water resistance, crystal, strap, dial color, warranty. | Watch object payload | Persisted Watch record with UUID/ID | 400 Bad Request with validation errors on missing/malformed attributes | `ORIGINAL_REQUEST.md` R1 & R2 |
| 2 | Catalog Data Model | Multi-Angle Imagery | Store 4–5 high-resolution image URLs per watch (front, 45° angle, side profile, caseback, wrist/detail). | Array of image URLs / paths | Image gallery array on PDP | Defaults to placeholder image if empty; rejects non-URL strings | `ORIGINAL_REQUEST.md` R2 |
| 3 | Catalog Data Model | 16+ Pre-seeded Watches | Pre-configured realistic watches across Luxury, Sports, Dress, Daily tiers with authentic specs & TMT prices. | Database seed runner | 16+ fully populated records in DB | Deterministic idempotent upsert | `ORIGINAL_REQUEST.md` R1 & AC |
| 4 | Localization | Trilingual Dictionary System | Hierarchical dictionary keys in JSON for Turkmen (`tk`), Russian (`ru`), English (`en`). | Locale code (`tk`, `ru`, `en`), translation key | Localized UI string | Fallback to `en`, then fallback to key; log missing key warning | `ORIGINAL_REQUEST.md` R1 & AC |
| 5 | Localization | Dynamic Language Switching | Instant client-side/server-side language toggle preserving page state, route, and query filters. | Target locale string | Re-rendered UI with active locale | Falls back to default locale (`tk` or `en`) if invalid code | `ORIGINAL_REQUEST.md` R1 |
| 6 | Localization | Pluralization & Interpolation | Support message formatting with variable injection (e.g. `{count} items left`, `Order #{id}`). | Translation key, variables object | Formatted localized string | Omits missing variables or prints placeholder | Horological UI requirement |
| 7 | Currency & Pricing | TMT Pricing Model | All catalog prices, discounts, cart items, order records stored & processed strictly in TMT. | Monetary amounts (numeric) | Formatted TMT strings (`X,XXX.XX TMT`) | Rejects negative prices or non-numeric amounts (400 Bad Request) | `ORIGINAL_REQUEST.md` R1, R3, R4 |
| 8 | Currency & Pricing | Financial Formatting Engine | Standardized helper function for rendering TMT currency across storefront and admin views. | Amount (number), decimals flag (boolean) | String e.g. `12,800 TMT` or `1,250.50 TMT` | Returns `0.00 TMT` on null/undefined/NaN | `ORIGINAL_REQUEST.md` R1, AC |
| 9 | Currency & Pricing | Cart & Order Total Calculations | Computes subtotal, tiered shipping fee (free over 1,000 TMT, otherwise 50 TMT), and order grand total. | Cart items `[{ price, quantity }]` | `{ subtotal, shipping, total }` in TMT | Throws on negative quantities or empty invalid items | `ORIGINAL_REQUEST.md` R3 |
| 10 | Currency & Pricing | Admin Sales Analytics | Aggregates gross revenue, average order value (AOV), and category sales in TMT excluding cancelled orders. | Order collection query | Analytics summary object in TMT | Returns 0 for zero non-cancelled orders | `ORIGINAL_REQUEST.md` R4 |
| 11 | Catalog Filtering | Multi-Criteria Intersection | Filter catalog by Movement, Case Diameter, Water Resistance, Strap Material, Brand, Price Range, and Stock. | Filter query parameters | Array of matching watches + pagination metadata | Empty array `[]` when no items match criteria (200 OK) | `ORIGINAL_REQUEST.md` R1, AC |
| 12 | Catalog Filtering | Case Diameter Range Filter | Filter watches by minimum and maximum case diameter in millimeters (e.g. 36mm to 42mm). | `caseDiameterMin`, `caseDiameterMax` | Filtered watch collection | Ignores invalid non-numeric inputs or auto-bounds `min <= max` | Horological filter requirement |
| 13 | Catalog Filtering | Water Resistance Filter | Filter by minimum water resistance in ATM or meter equivalent (e.g. >= 10 ATM / 100m). | `waterResistanceMin` (number/ATM) | Filtered watch collection | Treats non-numeric as unfiltered | `ORIGINAL_REQUEST.md` R1 |
| 14 | Catalog Filtering | Stock Availability Toggle | Filter for only currently available items (`stockCount > 0`). | `inStockOnly=true` | Watches with stock > 0 | When false, returns both in-stock and out-of-stock | `ORIGINAL_REQUEST.md` R1 |
| 15 | Catalog Filtering | Full-Text Keyword Search | Multi-field search across Brand, Model Name, Reference Number, Caliber, and Description. | `search=keyword` string | Ranked matching watches | Empty search query returns all watches unfiltered | `ORIGINAL_REQUEST.md` R1 |
| 16 | Catalog Sorting | Multi-Option Sorting Engine | Order catalog by `price_asc`, `price_desc`, `rating` (desc), or `newest` (createdAt desc). | `sortBy` parameter | Ordered watch list | Defaults to `newest` if sortBy is absent or invalid | `ORIGINAL_REQUEST.md` R1 |
| 17 | Catalog Faceting | Dynamic Facet Aggregation | Compute matching item counts per filter facet (e.g. Rolex: 1, Seiko: 2) for active query scope. | Filter query parameters | Facet breakdown `{ brands: {...}, movements: {...} }` | Returns empty buckets gracefully | E-Commerce UX requirement |

---

## 3. Edge Cases & Boundary Conditions

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | Currency Formatting | Amount is `0` | Returns `'0.00 TMT'` or `'0 TMT'` without errors. |
| 2 | Currency Formatting | Amount has floating point precision noise (e.g., `199.99999999999997`) | Rounds strictly to 2 decimal places using `Math.round(val * 100) / 100` -> `'200.00 TMT'`. |
| 3 | Currency Formatting | Negative amount input | Throws ValidationError on entity creation; formatting helper displays `'-50.00 TMT'` for credit notes if allowed. |
| 4 | Cart Calculation | Cart contains multiple items exceeding inventory threshold | Validation rejects quantity exceeding `watch.stockCount` and notifies customer with available stock limit. |
| 5 | Filter Intersection | Mutually exclusive filters (e.g. Brand='Casio' AND Movement='Mechanical') | Correctly computes empty set `[]` with `{ total: 0, totalPages: 0 }`, does not crash or error. |
| 6 | Filter Diameter Range | `caseDiameterMin` (e.g. 44) > `caseDiameterMax` (e.g. 38) | Swaps values or returns empty set without SQL/runtime error. |
| 7 | Water Resistance Filter | Watch has 30 ATM, filter requests `waterResistanceMin=10` | 30 >= 10 is true, so watch is correctly included. |
| 8 | Search Special Characters | Search string contains SQL/Regex injection chars (e.g. `'; DROP TABLE watches; --` or `.*+?`) | Parameterized SQL query / sanitized string safely matches literal string; zero injection risk. |
| 9 | Localization Missing Key | Key requested does not exist in `tk` dictionary | Falls back to `en` dictionary; if missing in both, returns raw key name and logs development warning. |
| 10 | Language Switcher | Active URL has query filters `?brand=Rolex&priceMin=50000` when language switches | URL query parameters and filter state remain preserved; only UI text rerenders. |
| 11 | Stock Status Display | `stockCount === 0` | Displays localized "Out of Stock" badge, disables "Add to Cart" button, prevents cart addition. |
| 12 | Low Stock Alert | `stockCount > 0 && stockCount <= 3` | Displays localized warning badge "Only X left in stock!" on PDP and triggers Admin low-stock alert. |
| 13 | Admin Analytics | No orders placed in the system yet | Returns `totalRevenue: 0`, `totalOrders: 0`, `aov: 0`, empty category breakdown without Division by Zero. |
| 14 | Admin Analytics | All placed orders have status `Cancelled` | `totalRevenue` is strictly `0 TMT`; cancelled orders are excluded from gross revenue. |

---

## 4. Product Catalog & Data Model Specification

### 4.1 Domain Schema & Data Types

The watch domain requires high precision and specific horological attributes. Below is the complete schema definition in TypeScript and Prisma schema syntax:

```prisma
// Prisma Schema Definition for Watch Catalog

enum MovementType {
  AUTOMATIC
  QUARTZ
  MECHANICAL  // Manual hand-wound
  SOLAR       // Solar Quartz / Eco-Drive
}

enum CrystalType {
  SAPPHIRE
  MINERAL
  HARDLEX
  ACRYLIC
}

enum StrapMaterial {
  LEATHER
  STEEL
  TITANIUM
  SILICONE
  FABRIC
}

enum WatchCategory {
  LUXURY
  SPORTS
  DRESS
  DAILY
}

enum GenderTarget {
  MEN
  WOMEN
  UNISEX
}

model Watch {
  id                String         @id @default(uuid())
  brand             String         // e.g. "Rolex", "Seiko", "Tissot"
  modelName         String         // e.g. "Submariner Date", "PRX Powermatic 80"
  referenceNumber   String         @unique // e.g. "126610LN", "T137.407.11.041.00"
  category          WatchCategory  // LUXURY, SPORTS, DRESS, DAILY
  gender            GenderTarget   @default(UNISEX)
  
  // Horological Technical Specifications
  movement          MovementType
  caliber           String         // e.g. "Calibre 3235", "Powermatic 80.111"
  powerReserve      String         // e.g. "70 hours", "80 hours", "N/A (Quartz)"
  caseMaterial      String         // e.g. "316L Stainless Steel", "Oystersteel (904L)"
  caseDiameter      Float          // In millimeters, e.g. 40.0, 42.5
  caseThickness     Float          // In millimeters, e.g. 12.3, 10.9
  lugWidth          Float          // In millimeters, e.g. 20.0, 22.0
  lugToLug          Float?         // In millimeters, e.g. 47.6, 49.0
  waterResistanceATM Int           // In ATM (e.g. 3, 5, 10, 20, 30, 100)
  waterResistanceMeters Int        // In meters (e.g. 30, 50, 100, 200, 300, 1000)
  dialColor         String         // e.g. "Black", "Sunburst Blue", "Silver"
  crystalType       CrystalType    // SAPPHIRE, MINERAL, HARDLEX, ACRYLIC
  caseback          String         // e.g. "Transparent Exhibition Sapphire", "Solid Screw-Down"
  bezelType         String         // e.g. "Unidirectional Cerachrom Ceramic", "Smooth Fixed Steel"
  strapMaterial     StrapMaterial  // LEATHER, STEEL, TITANIUM, SILICONE, FABRIC
  strapColor        String         // e.g. "Silver", "Black", "Dark Brown"
  claspType         String         // e.g. "Oysterlock folding clasp", "Butterfly deployant"
  functions         String[]       // ["Hours", "Minutes", "Seconds", "Date", "Chronograph", "Luminescence"]
  warrantyYears     Int            // e.g. 2, 3, 5
  countryOfOrigin   String         // e.g. "Switzerland", "Japan", "Germany"
  
  // Commercial & Inventory Attributes
  priceTMT          Float          // Strictly in Turkmenistani Manat
  originalPriceTMT  Float?         // Pre-discount price if on sale
  stockCount        Int            @default(0)
  isFeatured        Boolean        @default(false)
  
  // Descriptions & Media
  descriptionEn     String         // Comprehensive English horological overview
  descriptionTk     String         // Comprehensive Turkmen horological overview
  descriptionRu     String         // Comprehensive Russian horological overview
  thumbnailUrl      String         // Primary thumbnail image URL
  imageUrls         String[]       // Multi-angle imagery gallery (4-5 images)
  
  // Rating Aggregates
  averageRating     Float          @default(0.0)
  reviewCount       Int            @default(0)
  
  // Relations & Audit
  orderItems        OrderItem[]
  wishlistItems     WishlistItem[]
  reviews           Review[]
  
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt

  @@index([brand])
  @@index([category])
  @@index([movement])
  @@index([strapMaterial])
  @@index([priceTMT])
  @@index([caseDiameter])
  @@index([waterResistanceATM])
}
```

### 4.2 TypeScript Interface Contract

```typescript
export type MovementType = 'AUTOMATIC' | 'QUARTZ' | 'MECHANICAL' | 'SOLAR';
export type CrystalType = 'SAPPHIRE' | 'MINERAL' | 'HARDLEX' | 'ACRYLIC';
export type StrapMaterial = 'LEATHER' | 'STEEL' | 'TITANIUM' | 'SILICONE' | 'FABRIC';
export type WatchCategory = 'LUXURY' | 'SPORTS' | 'DRESS' | 'DAILY';
export type GenderTarget = 'MEN' | 'WOMEN' | 'UNISEX';

export interface WatchTechnicalSpecs {
  movement: MovementType;
  caliber: string;
  powerReserve: string;
  caseMaterial: string;
  caseDiameter: number; // mm
  caseThickness: number; // mm
  lugWidth: number; // mm
  lugToLug?: number; // mm
  waterResistanceATM: number;
  waterResistanceMeters: number;
  dialColor: string;
  crystalType: CrystalType;
  caseback: string;
  bezelType: string;
  strapMaterial: StrapMaterial;
  strapColor: string;
  claspType: string;
  functions: string[];
  warrantyYears: number;
  countryOfOrigin: string;
}

export interface Watch extends WatchTechnicalSpecs {
  id: string;
  brand: string;
  modelName: string;
  referenceNumber: string;
  category: WatchCategory;
  gender: GenderTarget;
  priceTMT: number;
  originalPriceTMT?: number;
  stockCount: number;
  isFeatured: boolean;
  descriptionEn: string;
  descriptionTk: string;
  descriptionRu: string;
  thumbnailUrl: string;
  imageUrls: string[];
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}
```

---

## 5. Blueprint for 16 Pre-Seeded Realistic Watches

The catalog must pre-seed 16 realistic, diverse watches spanning the 4 categories, all 4 movement types, all 4 crystal types, diverse strap materials, case diameters (33.7mm to 54.4mm), water resistance ratings (3 ATM to 30 ATM), and realistic TMT prices ranging from 450 TMT to 420,000 TMT.

### 5.1 Overview Matrix of Seed Catalog

| # | Brand | Model Name | Reference | Category | Movement | Crystal | Strap | Case (mm) | ATM | Price (TMT) | Stock |
|---|-------|------------|-----------|----------|----------|---------|-------|-----------|-----|-------------|-------|
| 1 | Rolex | Submariner Date | 126610LN | LUXURY | AUTOMATIC | SAPPHIRE | STEEL | 41.0 | 30 | 175,000 | 2 |
| 2 | Omega | Speedmaster Professional | 310.30.42.50.01.001 | LUXURY | MECHANICAL | SAPPHIRE | STEEL | 42.0 | 5 | 115,000 | 3 |
| 3 | Patek Philippe | Calatrava | 5227G-010 | LUXURY | AUTOMATIC | SAPPHIRE | LEATHER | 39.0 | 3 | 420,000 | 1 |
| 4 | Audemars Piguet | Royal Oak Selfwinding | 15510ST.OO.1320ST.06 | LUXURY | AUTOMATIC | SAPPHIRE | STEEL | 41.0 | 5 | 385,000 | 1 |
| 5 | Seiko | Prospex "Captain Willard" | SPB151J1 | SPORTS | AUTOMATIC | SAPPHIRE | STEEL | 42.7 | 20 | 16,500 | 8 |
| 6 | TAG Heuer | Aquaracer Professional 300 | WBP201A.BA0632 | SPORTS | AUTOMATIC | SAPPHIRE | STEEL | 43.0 | 30 | 45,000 | 4 |
| 7 | Casio | G-Shock Mudmaster Master of G | GWG-2000-1A1 | SPORTS | SOLAR | SAPPHIRE | SILICONE | 54.4 | 20 | 11,200 | 12 |
| 8 | Breitling | Navitimer B01 Chronograph 43 | AB0138241G1P1 | SPORTS | AUTOMATIC | SAPPHIRE | LEATHER | 43.0 | 3 | 128,000 | 3 |
| 9 | Cartier | Tank Must Large | WSTA0041 | DRESS | QUARTZ | SAPPHIRE | LEATHER | 33.7 | 3 | 48,000 | 5 |
| 10 | Longines | Master Collection Moonphase | L2.673.4.78.3 | DRESS | AUTOMATIC | SAPPHIRE | LEATHER | 40.0 | 3 | 42,500 | 4 |
| 11 | Tissot | Le Locle Powermatic 80 | T006.407.16.033.00 | DRESS | AUTOMATIC | SAPPHIRE | LEATHER | 39.3 | 3 | 8,400 | 10 |
| 12 | Orient | Bambino Version 7 Small Seconds | RA-AC0M03S10B | DRESS | AUTOMATIC | MINERAL | LEATHER | 38.4 | 3 | 3,200 | 15 |
| 13 | Tissot | PRX Powermatic 80 | T137.407.11.041.00 | DAILY | AUTOMATIC | SAPPHIRE | STEEL | 40.0 | 10 | 9,800 | 14 |
| 14 | Seiko | 5 Sports Automatic | SRPD55K1 | DAILY | AUTOMATIC | HARDLEX | STEEL | 42.5 | 10 | 4,200 | 20 |
| 15 | Citizen | Promaster Attesa Titanium Eco-Drive | AT8185-62E | DAILY | SOLAR | SAPPHIRE | TITANIUM | 42.0 | 10 | 13,500 | 7 |
| 16 | Casio | Vintage Illuminator Digital | A168WA-1YES | DAILY | QUARTZ | ACRYLIC | STEEL | 36.3 | 3 | 480 | 35 |

---

### 5.2 Detailed Specification for Each of the 16 Seed Watches

#### Watch 1: Rolex Submariner Date
- **Brand**: Rolex
- **Model**: Submariner Date
- **Reference**: `126610LN`
- **Category**: `LUXURY` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Rolex Manufacture 3235 (Superlative Chronometer, -2/+2 sec/day)
- **Power Reserve**: 70 hours
- **Case**: Oystersteel 904L, 41.0 mm diameter, 12.3 mm thickness, 21.0 mm lug width, 48.1 mm lug-to-lug
- **Water Resistance**: 30 ATM (300 meters / 1,000 feet), Triplock triple waterproofness screw-down crown
- **Crystal**: Scratch-resistant Sapphire with Cyclops lens over the date and double anti-reflective coating
- **Bezel**: Unidirectional rotatable 60-minute graduated, Cerachrom ceramic insert in black with platinum numerals
- **Dial**: Gloss black with Chromalight display (long-lasting blue luminescence)
- **Caseback**: Solid screw-down Oystersteel
- **Strap**: Oyster 3-piece solid link 904L Oystersteel bracelet with Oysterlock folding safety clasp and Glidelock extension system
- **Functions**: Centre hour, minute and seconds hands, instantaneous date with rapid setting, stop-seconds for precise time setting
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Geneva)
- **Price (TMT)**: `175,000.00 TMT`
- **Stock**: 2 (Low stock tag triggered in admin)
- **Rating**: 4.95 (28 reviews)
- **Image URLs**:
  - `https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80` (Primary/Front)
  - `https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80` (Angle)
  - `https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80` (Detail)
  - `https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80` (Side/Wrist)

#### Watch 2: Omega Speedmaster Professional Moonwatch
- **Brand**: Omega
- **Model**: Speedmaster Professional "Moonwatch" Co-Axial Master Chronometer
- **Reference**: `310.30.42.50.01.001`
- **Category**: `LUXURY` | **Gender**: `UNISEX`
- **Movement**: `MECHANICAL` (Manual-winding) | **Caliber**: Omega Co-Axial Master Chronometer Calibre 3861 (METAS certified)
- **Power Reserve**: 50 hours
- **Case**: 316L Stainless Steel, 42.0 mm diameter, 13.2 mm thickness, 20.0 mm lug width, 47.5 mm lug-to-lug
- **Water Resistance**: 5 ATM (50 meters / 167 feet)
- **Crystal**: Domed scratch-resistant Sapphire crystal with anti-reflective treatment inside
- **Bezel**: Black anodised aluminium bezel ring with famous "Dot over 90" (DON) tachymeter scale
- **Dial**: Step dial in matte black with transfer Omega logo and Super-LumiNova markers
- **Caseback**: Transparent sapphire crystal caseback showing Calibre 3861 with rhodium-plated finish
- **Strap**: Brushed-polished 5-link stainless steel bracelet with folding clasp and satin-finished Omega logo
- **Functions**: Chronograph with 12-hour, 30-minute counters and small seconds, Tachymeter, Anti-magnetic to 15,000 gauss
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Biel/Bienne)
- **Price (TMT)**: `115,000.00 TMT`
- **Stock**: 3
- **Rating**: 4.90 (22 reviews)

#### Watch 3: Patek Philippe Calatrava
- **Brand**: Patek Philippe
- **Model**: Calatrava Officer's Style
- **Reference**: `5227G-010`
- **Category**: `LUXURY` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Manufacture Calibre 324 S C, 21k gold central rotor, Gyromax balance, Spiromax balance spring
- **Power Reserve**: 45 hours
- **Case**: 18k White Gold, 39.0 mm diameter, 9.24 mm ultra-thin thickness, 19.0 mm lug width, 46.0 mm lug-to-lug
- **Water Resistance**: 3 ATM (30 meters)
- **Crystal**: Scratch-resistant Sapphire crystal
- **Bezel**: Fixed smooth mirror-polished 18k White Gold
- **Dial**: Black lacquered dial, gold applied faceted baton hour markers
- **Caseback**: Invisible-hinged dust cover opening over a sapphire crystal exhibition caseback
- **Strap**: Hand-stitched shiny black Alligator leather strap with square scales and 18k white gold prong buckle
- **Functions**: Hours, Minutes, Sweep Seconds, Date in an aperture
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Geneva)
- **Price (TMT)**: `420,000.00 TMT`
- **Stock**: 1 (Ultra-rare)
- **Rating**: 5.0 (6 reviews)

#### Watch 4: Audemars Piguet Royal Oak Selfwinding
- **Brand**: Audemars Piguet
- **Model**: Royal Oak Selfwinding "50th Anniversary"
- **Reference**: `15510ST.OO.1320ST.06`
- **Category**: `LUXURY` | **Gender**: `UNISEX`
- **Movement**: `AUTOMATIC` | **Caliber**: Manufacture Calibre 4302 (28,800 vph, 32 jewels)
- **Power Reserve**: 70 hours
- **Case**: Stainless Steel, 41.0 mm diameter, 10.5 mm thickness, integrated lug design
- **Water Resistance**: 5 ATM (50 meters)
- **Crystal**: Glareproofed Sapphire crystal and caseback
- **Bezel**: Iconic octagonal steel bezel with 8 white gold hexagonal visible screws
- **Dial**: "Bleu Nuit, Nuage 50" dial with "Grande Tapisserie" guilloche pattern, white gold applied hour-markers with luminescent coating
- **Caseback**: Exhibition glareproofed sapphire crystal caseback with 22k pink gold oscillating weight
- **Strap**: Integrated stainless steel bracelet with AP folding clasp
- **Functions**: Hours, minutes, centre seconds and date
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Le Brassus)
- **Price (TMT)**: `385,000.00 TMT`
- **Stock**: 1
- **Rating**: 4.95 (14 reviews)

#### Watch 5: Seiko Prospex "Captain Willard"
- **Brand**: Seiko
- **Model**: Prospex 1970 Diver's Modern Re-interpretation
- **Reference**: `SPB151J1`
- **Category**: `SPORTS` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Seiko 6R35 automatic movement (manual winding capable, 21,600 vph, 24 jewels)
- **Power Reserve**: 70 hours
- **Case**: 316L Stainless Steel with Super-Hard Coating (DiaShield), 42.7 mm diameter, 13.2 mm thickness, 20.0 mm lug width, 46.6 mm lug-to-lug
- **Water Resistance**: 20 ATM (200 meters / 660 feet Diver's ISO 6425 compliant), Screw-down crown at 4 o'clock with crown guard
- **Crystal**: Curved Sapphire crystal with anti-reflective coating on inner surface
- **Bezel**: Unidirectional rotating black stainless steel bezel with 120 clicks
- **Dial**: Matte black with Lumibrite indices and hands
- **Caseback**: Solid screw-down caseback with tsunami emblem
- **Strap**: Solid stainless steel bracelet with three-fold clasp, secure lock, push button release with diver extender
- **Functions**: Hours, Minutes, Seconds, Date display, Stop second hand function
- **Warranty**: 3 Years Manufacturer
- **Origin**: Japan
- **Price (TMT)**: `16,500.00 TMT`
- **Stock**: 8
- **Rating**: 4.82 (18 reviews)

#### Watch 6: TAG Heuer Aquaracer Professional 300
- **Brand**: TAG Heuer
- **Model**: Aquaracer Professional 300 Date
- **Reference**: `WBP201A.BA0632`
- **Category**: `SPORTS` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Calibre 5 Automatic (28,800 vph, 26 jewels)
- **Power Reserve**: 38 hours
- **Case**: Fine-brushed and polished Stainless Steel, 43.0 mm diameter, 12.2 mm thickness, 21.5 mm lug width
- **Water Resistance**: 30 ATM (300 meters / 1,000 feet), Screw-down crown
- **Crystal**: Flat Sapphire crystal with double anti-reflective treatment
- **Bezel**: 12-sided unidirectional rotating bezel with black scratch-resistant ceramic ring and 60-minute scale
- **Dial**: Black sunray brushed dial with horizontal engraved lines, octagonal indices filled with Super-LumiNova
- **Caseback**: Screw-down solid steel caseback engraved with vintage diving helmet motif
- **Strap**: 3-row steel bracelet with folding clasp, double safety push-buttons and micro-adjustment system
- **Functions**: Hours, minutes, seconds, date window at 6 o'clock with magnifying lens
- **Warranty**: 2 Years International
- **Origin**: Switzerland (La Chaux-de-Fonds)
- **Price (TMT)**: `45,000.00 TMT`
- **Stock**: 4
- **Rating**: 4.75 (16 reviews)

#### Watch 7: Casio G-Shock Mudmaster Master of G
- **Brand**: Casio
- **Model**: G-Shock Mudmaster Triple Sensor Carbon Core Guard
- **Reference**: `GWG-2000-1A1`
- **Category**: `SPORTS` | **Gender**: `MEN`
- **Movement**: `SOLAR` | **Caliber**: Casio Module 5678 (Tough Solar power system, Multi-Band 6 Atomic Radio-controlled time calibration)
- **Power Reserve**: 6 months on rechargeable battery without light exposure, 25 months in power-saving mode
- **Case**: Forged Carbon, Resin, and Stainless Steel with Carbon Core Guard structure, 54.4 mm diameter, 16.1 mm thickness, 61.2 mm lug-to-lug
- **Water Resistance**: 20 ATM (200 meters), Mud-resistant cylinder button structure with gaskets
- **Crystal**: Sapphire crystal with interior anti-reflective coating
- **Bezel**: Forged carbon composite bezel
- **Dial**: Analog-digital dual display with high-brightness Double LED Super Illuminator (Neon Illuminator for face, LED backlight for digital display)
- **Caseback**: Forged carbon reinforced resin back cover
- **Strap**: High-durability textured resin / silicone strap with stainless steel double-pin buckle
- **Functions**: Triple Sensor (Digital Compass, Barometer/Altimeter, Thermometer), World Time (29 time zones / 55 cities), 1/100-second stopwatch, Countdown timer, 5 daily alarms, Full auto-calendar to year 2099, Battery level indicator
- **Warranty**: 2 Years Manufacturer
- **Origin**: Japan (Yamagata Premium Production Line)
- **Price (TMT)**: `11,200.00 TMT`
- **Stock**: 12
- **Rating**: 4.88 (31 reviews)

#### Watch 8: Breitling Navitimer B01 Chronograph 43
- **Brand**: Breitling
- **Model**: Navitimer B01 Chronograph 43
- **Reference**: `AB0138241G1P1`
- **Category**: `SPORTS` | **Gender**: `UNISEX`
- **Movement**: `AUTOMATIC` | **Caliber**: Breitling Manufacture Caliber 01 (COSC-certified chronometer, column wheel, vertical clutch)
- **Power Reserve**: 70 hours
- **Case**: 316L Stainless Steel, 43.0 mm diameter, 13.6 mm thickness, 22.0 mm lug width, 49.0 mm lug-to-lug
- **Water Resistance**: 3 ATM (30 meters / 100 feet)
- **Crystal**: Cambered Sapphire crystal, glareproofed on both sides
- **Bezel**: Bidirectional rotating bezel with circular slide rule flight computer
- **Dial**: Silver dial with contrasting black chronograph sub-dials, red chronograph seconds hand, AOPA wings emblem at 12 o'clock
- **Caseback**: Screwed-in Sapphire crystal exhibition caseback
- **Strap**: Black genuine Louisiana Alligator leather strap with white contrast stitching and stainless steel folding deployant buckle
- **Functions**: 1/4th second chronograph, 30-minute and 12-hour totalizers, Date window at 6 o'clock, Slide rule calculations (fuel consumption, speed, distance)
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Grenchen)
- **Price (TMT)**: `128,000.00 TMT`
- **Stock**: 3
- **Rating**: 4.91 (11 reviews)

#### Watch 9: Cartier Tank Must Large
- **Brand**: Cartier
- **Model**: Tank Must de Cartier Large Model
- **Reference**: `WSTA0041`
- **Category**: `DRESS` | **Gender**: `UNISEX`
- **Movement**: `QUARTZ` | **Caliber**: High-Autonomy Cartier Quartz Movement (8-year battery life autonomy)
- **Power Reserve**: Approx. 8 Years
- **Case**: Stainless Steel, 33.7 mm length x 25.5 mm width, 6.6 mm ultra-thin thickness
- **Water Resistance**: 3 ATM (30 meters)
- **Crystal**: Scratch-resistant Sapphire crystal
- **Bezel**: Integrated polished rectangular brancards
- **Dial**: Silvered opaline dial, blued-steel sword-shaped hands, Roman numeral hours, inner railroad minute track
- **Crown**: Beaded steel crown set with a synthetic cabochon-shaped blue spinel
- **Caseback**: Solid stainless steel secured with 4 screws
- **Strap**: Grained black interchangeable calfskin leather strap with steel ardillon pin buckle
- **Functions**: Hours, Minutes
- **Warranty**: 8 Years (via Cartier Care registration)
- **Origin**: Switzerland (La Chaux-de-Fonds)
- **Price (TMT)**: `48,000.00 TMT`
- **Stock**: 5
- **Rating**: 4.89 (19 reviews)

#### Watch 10: Longines Master Collection Moonphase
- **Brand**: Longines
- **Model**: Master Collection Chronograph Moonphase
- **Reference**: `L2.673.4.78.3`
- **Category**: `DRESS` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Longines Calibre L687 (ETA A08.L91 based, 28,800 vph, monocrystalline silicon balance spring)
- **Power Reserve**: 66 hours
- **Case**: Stainless Steel, 40.0 mm diameter, 14.3 mm thickness, 21.0 mm lug width, 46.5 mm lug-to-lug
- **Water Resistance**: 3 ATM (30 meters)
- **Crystal**: Scratch-resistant Sapphire crystal with multi-layered anti-reflective coating
- **Bezel**: Fixed smooth polished steel
- **Dial**: Silver "barleycorn" textured guilloche dial, painted Arabic numerals, blued steel hands
- **Caseback**: Transparent exhibition sapphire crystal caseback
- **Strap**: Brown alligator leather strap with triple safety folding clasp and push-piece opening mechanism
- **Functions**: Moonphase display with 12-hour chronograph counter at 6 o'clock, 24-hour subdial and small seconds at 9 o'clock, 30-minute counter with Day and Month apertures at 12 o'clock, Half-moon central date hand
- **Warranty**: 5 Years International
- **Origin**: Switzerland (Saint-Imier)
- **Price (TMT)**: `42,500.00 TMT`
- **Stock**: 4
- **Rating**: 4.86 (15 reviews)

#### Watch 11: Tissot Le Locle Powermatic 80
- **Brand**: Tissot
- **Model**: Le Locle Powermatic 80
- **Reference**: `T006.407.16.033.00`
- **Category**: `DRESS` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Powermatic 80.111 (Nivachron anti-magnetic balance spring, 21,600 vph, 23 jewels)
- **Power Reserve**: 80 hours
- **Case**: 316L Stainless Steel, 39.3 mm diameter, 9.8 mm thickness, 19.0 mm lug width, 47.0 mm lug-to-lug
- **Water Resistance**: 3 ATM (30 meters / 100 feet)
- **Crystal**: Scratch-resistant Sapphire crystal
- **Bezel**: Smooth polished 316L steel
- **Dial**: Silver dial with central Clous de Paris guilloche pattern, classic Roman numerals, leaf hands
- **Caseback**: Exhibition split-engraved see-through caseback
- **Strap**: Embossed cow leather strap in black with alligator print and stainless steel butterfly clasp with push-buttons
- **Functions**: Hours, Minutes, Central Seconds, Date display at 3 o'clock
- **Warranty**: 2 Years International
- **Origin**: Switzerland (Le Locle)
- **Price (TMT)**: `8,400.00 TMT`
- **Stock**: 10
- **Rating**: 4.79 (24 reviews)

#### Watch 12: Orient Bambino Version 7 38mm Small Seconds
- **Brand**: Orient
- **Model**: Bambino Version 7 Small Seconds 38mm
- **Reference**: `RA-AC0M03S10B`
- **Category**: `DRESS` | **Gender**: `UNISEX`
- **Movement**: `AUTOMATIC` | **Caliber**: In-house Orient Calibre F6724 (hand-winding and hacking seconds, 21,600 vph, 22 jewels)
- **Power Reserve**: 40 hours
- **Case**: Stainless Steel, 38.4 mm diameter, 12.5 mm thickness (including domed glass), 20.0 mm lug width, 44.0 mm lug-to-lug
- **Water Resistance**: 3 ATM (30 meters)
- **Crystal**: Domed Mineral Crystal Glass
- **Bezel**: Fixed smooth rounded steel
- **Dial**: Warm champagne sunburst dial, applied polished index markers, dauphine hands
- **Caseback**: Exhibition mineral crystal caseback showing decorated rotor
- **Strap**: Supple dark brown calfskin leather strap with matching stitching and stainless steel pin buckle
- **Functions**: Hours, Minutes, Central Seconds, Date aperture at 3 o'clock
- **Warranty**: 2 Years International
- **Origin**: Japan
- **Price (TMT)**: `3,200.00 TMT`
- **Stock**: 15
- **Rating**: 4.74 (35 reviews)

#### Watch 13: Tissot PRX Powermatic 80
- **Brand**: Tissot
- **Model**: PRX Powermatic 80 Blue Dial
- **Reference**: `T137.407.11.041.00`
- **Category**: `DAILY` | **Gender**: `UNISEX`
- **Movement**: `AUTOMATIC` | **Caliber**: Powermatic 80.111 (Nivachron balance spring, 80h power reserve)
- **Power Reserve**: 80 hours
- **Case**: 316L Stainless Steel tonneau-shaped case, 40.0 mm diameter, 10.9 mm thickness, 44.0 mm lug-to-lug
- **Water Resistance**: 10 ATM (100 meters / 330 feet)
- **Crystal**: Scratch-resistant Sapphire crystal with anti-reflective coating
- **Bezel**: Fixed mirror-polished steel bezel ring
- **Dial**: Sunburst navy blue with embossed waffle (tapisserie) texture, Super-LumiNova coated hands and applied indices
- **Caseback**: Exhibition transparent sapphire crystal caseback
- **Strap**: Integrated solid 316L stainless steel single-link bracelet with quick-release system and butterfly clasp
- **Functions**: Hours, Minutes, Seconds, Date window at 3 o'clock
- **Warranty**: 2 Years International
- **Origin**: Switzerland (Le Locle)
- **Price (TMT)**: `9,800.00 TMT`
- **Stock**: 14
- **Rating**: 4.88 (48 reviews)

#### Watch 14: Seiko 5 Sports "Midi / Suits"
- **Brand**: Seiko
- **Model**: Seiko 5 Sports Automatic Sports Style
- **Reference**: `SRPD55K1`
- **Category**: `DAILY` | **Gender**: `MEN`
- **Movement**: `AUTOMATIC` | **Caliber**: Seiko 4R36 automatic (manual-winding capable, hacking seconds, 24 jewels)
- **Power Reserve**: 41 hours
- **Case**: 316L Stainless Steel, 42.5 mm diameter, 13.4 mm thickness, 22.0 mm lug width, 46.0 mm lug-to-lug
- **Water Resistance**: 10 ATM (100 meters / 330 feet)
- **Crystal**: Hardlex Crystal (proprietary toughened mineral glass)
- **Bezel**: Unidirectional rotating black coin-edge bezel with 60-minute graduation
- **Dial**: Glossy black dial, bold round and trapezoidal hour indices filled with LumiBrite
- **Caseback**: Transparent exhibition screw-down Hardlex caseback
- **Strap**: 3-fold stainless steel bracelet with push button release and secure clasp
- **Functions**: Day and Date display at 3 o'clock (bilingual English/Spanish day wheel), Hours, Minutes, Seconds
- **Warranty**: 2 Years International
- **Origin**: Japan
- **Price (TMT)**: `4,200.00 TMT`
- **Stock**: 20
- **Rating**: 4.70 (52 reviews)

#### Watch 15: Citizen Promaster Attesa Titanium Eco-Drive
- **Brand**: Citizen
- **Model**: Attesa ACT Line Titanium Eco-Drive Radio-Controlled
- **Reference**: `AT8185-62E`
- **Category**: `DAILY` | **Gender**: `MEN`
- **Movement**: `SOLAR` | **Caliber**: Citizen Eco-Drive Calibre H800 (Light-powered quartz, Radio-Controlled Multi-Band 6 Atomic Clock synchronization)
- **Power Reserve**: 6 months on full charge; up to 10 months in power-save mode
- **Case**: Super Titanium with Duratect DLC (Diamond-Like Carbon) scratch-resistant coating, 42.0 mm diameter, 10.8 mm thickness, 21.0 mm lug width
- **Water Resistance**: 10 ATM (100 meters)
- **Crystal**: Dual-spherical Sapphire crystal with 99% Clarity anti-reflective coating
- **Bezel**: Fixed black DLC Super Titanium with world time city abbreviations
- **Dial**: Multi-layer textured black dial, orange accents, luminous hands and markers
- **Caseback**: Solid Super Titanium screw-down caseback
- **Strap**: Super Titanium DLC bracelet with push-button folding clasp and Fit Adjuster
- **Functions**: World Time (26 cities), Perpetual Calendar (no leap-year setting required), 1/20-second chronograph, Power reserve indicator, Day/Date
- **Warranty**: 3 Years International
- **Origin**: Japan
- **Price (TMT)**: `13,500.00 TMT`
- **Stock**: 7
- **Rating**: 4.84 (17 reviews)

#### Watch 16: Casio Vintage Illuminator Digital
- **Brand**: Casio
- **Model**: Casio Vintage ElectroLuminescent Digital Chrono
- **Reference**: `A168WA-1YES`
- **Category**: `DAILY` | **Gender**: `UNISEX`
- **Movement**: `QUARTZ` | **Caliber**: Casio Digital Module 3298 (CR2016 lithium cell, approx. 7-year battery life)
- **Power Reserve**: 7 Years
- **Case**: Chrome-plated Resin case, 36.3 mm length x 38.6 mm width, 9.6 mm thickness
- **Water Resistance**: 3 ATM (Water Resistant / Splash resistant according to ISO 22810)
- **Crystal**: Domed Acrylic Glass
- **Bezel**: Rectangular mirror-chrome resin bezel
- **Dial**: Digital LCD display with blue-green ElectroLuminescent (EL) backlight
- **Caseback**: Stainless steel plate fastened by 4 screws
- **Strap**: Stainless steel link bracelet with sliding adjustable clasp (no tools required)
- **Functions**: 1/100-second digital stopwatch, Daily alarm, Hourly time signal, Auto-calendar, 12/24-hour timekeeping format
- **Warranty**: 2 Years Manufacturer
- **Origin**: Japan
- **Price (TMT)**: `480.00 TMT`
- **Stock**: 35
- **Rating**: 4.76 (64 reviews)

---

## 6. Multi-Language Localization (`tk`, `ru`, `en`) Specification

### 6.1 Localization Strategy & Principles
1. **Turkmen (`tk`) Authenticity**: Sagat ("Sagat" = "Watch/Clock") uses official, contemporary Turkmen Latin orthography (`ý`, `ň`, `ç`, `ş`, `ž`, `ä`, `ö`, `ü`).
2. **Zero Raw Translation Keys**: The UI must render 100% human-readable labels in all 3 languages. Under no circumstance should a key like `"catalog.filter.movement"` or `"undefined"` appear on screen.
3. **Structured Namespace Architecture**:
   - `common`: Global branding, header, footer, actions, buttons, pagination, status badges.
   - `nav`: Main navigation items, category links, user menus.
   - `catalog`: Filters, sort options, attributes, stock indicators, view modes.
   - `product`: PDP details, specifications table, image gallery, warranty, rating summary.
   - `cart`: Shopping cart drawer/page, line items, quantity, subtotal, shipping notes.
   - `checkout`: Multi-step form, delivery address, cities, phone input, payment options, order confirmation.
   - `orders`: Order history, status badges, line items summary, reorder.
   - `reviews`: Star ratings, review form, submission alerts, review moderation.
   - `admin`: Admin dashboard, analytics cards, watch creation/editing modal, inventory counts, orders table.
   - `auth`: Login, registration, profile, logout, error states.
   - `errors`: Form validation messages, stock errors, network errors.

---

### 6.2 Complete Trilingual Dictionary Content

Below is the definitive JSON dictionary structure. Every single key in `en` is mirrored with exact translations in `tk` and `ru`.

#### English (`en.json`)
```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Timeless Elegance & Precision Timepieces",
    "search": "Search watches by model, brand, reference...",
    "searchPlaceholder": "Search by brand, model, caliber...",
    "viewAll": "View All",
    "loading": "Loading...",
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "close": "Close",
    "back": "Back",
    "apply": "Apply",
    "reset": "Reset",
    "currency": "TMT",
    "all": "All",
    "yes": "Yes",
    "no": "No",
    "inStock": "In Stock",
    "outOfStock": "Out of Stock",
    "lowStock": "Only {count} left!",
    "itemsCount": "{count} watches found",
    "page": "Page {page} of {totalPages}"
  },
  "nav": {
    "home": "Home",
    "catalog": "Catalog",
    "luxury": "Luxury",
    "sports": "Sports",
    "dress": "Dress",
    "daily": "Everyday",
    "brands": "Brands",
    "wishlist": "Wishlist",
    "cart": "Shopping Cart",
    "account": "My Account",
    "orders": "Order History",
    "login": "Sign In",
    "register": "Sign Up",
    "logout": "Sign Out",
    "admin": "Admin Panel",
    "language": "Language"
  },
  "catalog": {
    "title": "Watch Collection",
    "filterTitle": "Filter Collection",
    "clearAll": "Clear All Filters",
    "sortBy": "Sort By",
    "sortNewest": "Newest Arrivals",
    "sortPriceAsc": "Price: Low to High",
    "sortPriceDesc": "Price: High to Low",
    "sortRating": "Highest Customer Rating",
    "filterMovement": "Movement Type",
    "filterBrand": "Brand",
    "filterCategory": "Category",
    "filterStrap": "Strap Material",
    "filterCrystal": "Crystal Type",
    "filterDiameter": "Case Diameter (mm)",
    "filterWaterResistance": "Water Resistance",
    "filterPrice": "Price Range (TMT)",
    "filterStockOnly": "In Stock Only",
    "minPrice": "Min TMT",
    "maxPrice": "Max TMT",
    "movements": {
      "AUTOMATIC": "Automatic",
      "QUARTZ": "Quartz",
      "MECHANICAL": "Mechanical (Manual Wind)",
      "SOLAR": "Solar"
    },
    "straps": {
      "STEEL": "Stainless Steel",
      "LEATHER": "Genuine Leather",
      "TITANIUM": "Titanium",
      "SILICONE": "Silicone / Rubber",
      "FABRIC": "Fabric / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Sapphire Crystal",
      "MINERAL": "Mineral Glass",
      "HARDLEX": "Hardlex",
      "ACRYLIC": "Acrylic"
    },
    "categories": {
      "LUXURY": "Luxury",
      "SPORTS": "Sports & Diving",
      "DRESS": "Dress & Classic",
      "DAILY": "Everyday & Casual"
    },
    "waterResistances": {
      "3": "3 ATM (30m) - Splash Resistant",
      "5": "5 ATM (50m) - Everyday Swimming",
      "10": "10 ATM (100m) - Watersports & Snorkeling",
      "20": "20 ATM (200m) - Professional Diving",
      "30": "30 ATM (300m+) - Deep Sea Exploration"
    },
    "noResults": "No watches match your chosen filters.",
    "resetSuggestion": "Try resetting your filters or modifying search keywords."
  },
  "product": {
    "specifications": "Technical Specifications",
    "movement": "Movement",
    "caliber": "Caliber",
    "powerReserve": "Power Reserve",
    "caseMaterial": "Case Material",
    "caseDiameter": "Case Diameter",
    "caseThickness": "Case Thickness",
    "lugWidth": "Lug Width",
    "lugToLug": "Lug-to-Lug Distance",
    "waterResistance": "Water Resistance",
    "dialColor": "Dial Color",
    "crystal": "Crystal Type",
    "caseback": "Caseback",
    "bezel": "Bezel",
    "strap": "Strap Material",
    "strapColor": "Strap Color",
    "clasp": "Clasp Type",
    "functions": "Complications & Functions",
    "warranty": "Warranty Period",
    "origin": "Country of Manufacture",
    "reference": "Reference Number",
    "addToCart": "Add to Cart",
    "addToWishlist": "Save to Wishlist",
    "removeFromWishlist": "Remove from Wishlist",
    "addedToCartSuccess": "Successfully added to your shopping cart!",
    "relatedWatches": "You May Also Admire",
    "reviewsTitle": "Customer Reviews & Ratings",
    "noReviews": "No customer reviews yet. Be the first to share your experience with this timepiece!",
    "writeReview": "Write a Review",
    "yourRating": "Your Rating",
    "yourReview": "Your Written Review",
    "reviewAuthor": "Your Full Name",
    "submitReview": "Submit Review",
    "reviewSuccess": "Thank you! Your review has been submitted for publication."
  },
  "cart": {
    "title": "Your Shopping Cart",
    "empty": "Your shopping cart is empty.",
    "emptySubtitle": "Explore our curated collection of luxury and sport timepieces.",
    "startShopping": "Explore Collection",
    "item": "Watch",
    "price": "Price",
    "quantity": "Quantity",
    "total": "Line Total",
    "subtotal": "Subtotal",
    "shipping": "Delivery Fee",
    "freeShipping": "Free Delivery",
    "freeShippingThreshold": "Free delivery across Turkmenistan on orders over 1,000 TMT",
    "grandTotal": "Order Grand Total",
    "proceedCheckout": "Proceed to Checkout",
    "continueShopping": "Continue Shopping",
    "remove": "Remove item",
    "stockLimitReached": "Maximum available inventory reached ({count} items)"
  },
  "checkout": {
    "title": "Complete Your Order",
    "deliveryDetails": "Delivery & Recipient Details",
    "fullName": "Full Recipient Name",
    "fullNamePlaceholder": "e.g. Aman Myradow",
    "phone": "Phone Number (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Delivery City / Velayat",
    "cities": {
      "ashgabat": "Ashgabat City",
      "mary": "Mary Velayat",
      "lebap": "Turkmenabat (Lebap)",
      "dashoguz": "Dashoguz Velayat",
      "balkan": "Balkanabat / Turkmenbashi (Balkan)",
      "ahal": "Ahal Velayat (Arkadag / Anau)"
    },
    "address": "Street Address & Apartment / Landmark",
    "addressPlaceholder": "Magtymguly Avenue, Bldg 42, Apt 18",
    "deliveryNotes": "Order Notes / Special Delivery Instructions (optional)",
    "paymentMethod": "Select Payment Method",
    "payments": {
      "cod": "Cash on Delivery (Pay upon arrival)",
      "card": "Bank Card upon Delivery (Altyn Asyr POS Terminal)"
    },
    "orderSummary": "Order Summary",
    "placeOrder": "Confirm & Place Order",
    "orderPlacedSuccess": "Thank you! Your order has been placed successfully.",
    "orderReference": "Your Order Reference Number:",
    "keepReference": "Please save this reference number to track your timepiece dispatch."
  },
  "orders": {
    "myOrders": "My Order History",
    "orderId": "Order #",
    "date": "Placed Date",
    "status": "Order Status",
    "totalAmount": "Total Amount",
    "items": "Items",
    "viewDetails": "View Details",
    "noOrders": "You haven't placed any orders yet.",
    "statuses": {
      "PENDING": "Pending Confirmation",
      "PROCESSING": "Processing & Assembly",
      "SHIPPED": "Dispatched for Delivery",
      "DELIVERED": "Successfully Delivered",
      "CANCELLED": "Order Cancelled"
    }
  },
  "admin": {
    "dashboard": "Admin Control Center",
    "analytics": "Sales & Revenue Analytics",
    "totalRevenue": "Total Revenue (Gross)",
    "totalOrders": "Total Orders Placed",
    "averageOrderValue": "Average Order Value (AOV)",
    "lowStockAlerts": "Low Stock Alerts (<= 3 remaining)",
    "topSelling": "Top Performing Watches",
    "manageWatches": "Watch Inventory Management",
    "addNewWatch": "Add New Watch",
    "editWatch": "Edit Watch Details",
    "deleteWatch": "Delete Watch",
    "confirmDelete": "Are you sure you want to permanently remove this watch from catalog?",
    "manageOrders": "Order Management & Fulfillment",
    "orderStatus": "Update Status",
    "manageReviews": "Customer Review Moderation",
    "approveReview": "Approve",
    "deleteReview": "Remove Review",
    "filterOrders": "Filter Orders by Status",
    "table": {
      "id": "ID",
      "image": "Preview",
      "model": "Brand & Model",
      "ref": "Reference #",
      "category": "Category",
      "movement": "Movement",
      "price": "Price (TMT)",
      "stock": "Inventory",
      "actions": "Actions"
    }
  },
  "auth": {
    "signInTitle": "Welcome Back to Sagat",
    "signUpTitle": "Create Your Sagat Account",
    "email": "Email Address",
    "password": "Password",
    "confirmPassword": "Confirm Password",
    "name": "Full Name",
    "signInButton": "Sign In",
    "signUpButton": "Create Account",
    "dontHaveAccount": "Don't have an account?",
    "alreadyHaveAccount": "Already registered?",
    "invalidCredentials": "Invalid email or password combination.",
    "emailInUse": "An account with this email address already exists.",
    "profile": "Customer Profile"
  },
  "errors": {
    "required": "This field is required.",
    "invalidEmail": "Please provide a valid email address.",
    "passwordMin": "Password must contain at least 6 characters.",
    "passwordsMustMatch": "Passwords do not match.",
    "outOfStock": "This watch is currently out of stock.",
    "generic": "An unexpected error occurred. Please try again."
  }
}
```

---

#### Turkmen (`tk.json`)
```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Wagtyň dowamynda öçmejek gözellik we anyklyk",
    "search": "Model, marka, salgylanma boýunça sagat gözläň...",
    "searchPlaceholder": "Marka, model, kalibr boýunça gözläň...",
    "viewAll": "Ählisini görkez",
    "loading": "Ýüklenilýär...",
    "save": "Ýatda sakla",
    "cancel": "Ýatyr",
    "delete": "Poz",
    "edit": "Üýtget",
    "close": "Ýap",
    "back": "Yza",
    "apply": "Ulan",
    "reset": "Arassala",
    "currency": "TMT",
    "all": "Ählisi",
    "yes": "Hawa",
    "no": "Ýok",
    "inStock": "Ammarda bar",
    "outOfStock": "Ammarda ýok",
    "lowStock": "Diňe {count} sany galdy!",
    "itemsCount": "{count} sagat tapyldy",
    "page": "Sahypa {page} / {totalPages}"
  },
  "nav": {
    "home": "Baş sahypa",
    "catalog": "Katalog",
    "luxury": "Lýuks",
    "sports": "Sport",
    "dress": "Klassik",
    "daily": "Gündelik",
    "brands": "Markalar",
    "wishlist": "Halananlar",
    "cart": "Sebet",
    "account": "Şahsy otagym",
    "orders": "Sargytlarym",
    "login": "Giriş",
    "register": "Agza bol",
    "logout": "Çykyş",
    "admin": "Admin paneli",
    "language": "Dil"
  },
  "catalog": {
    "title": "Sagatlar ýygyndysy",
    "filterTitle": "Gözlegi süzgüçlemek",
    "clearAll": "Süzgüçleri arassala",
    "sortBy": "Tertipleşdir",
    "sortNewest": "Iň täzeler",
    "sortPriceAsc": "Baha: Arzandan gymmada",
    "sortPriceDesc": "Baha: Gymmatdan arzana",
    "sortRating": "Iň ýokary baha berlenler",
    "filterMovement": "Mehanizm görnüşi",
    "filterBrand": "Marka",
    "filterCategory": "Kategoriýa",
    "filterStrap": "Remen materialy",
    "filterCrystal": "Aýna görnüşi",
    "filterDiameter": "Korpus diametri (mm)",
    "filterWaterResistance": "Suwa çydamlylyk",
    "filterPrice": "Baha aralygy (TMT)",
    "filterStockOnly": "Diňe ammarda barlar",
    "minPrice": "Iň pes TMT",
    "maxPrice": "Iň ýokary TMT",
    "movements": {
      "AUTOMATIC": "Awtomatik",
      "QUARTZ": "Kwars",
      "MECHANICAL": "Mehaniki (El bilen burawlanýan)",
      "SOLAR": "Gün energiýaly (Solar)"
    },
    "straps": {
      "STEEL": "Poslamaýan polat",
      "LEATHER": "Hakyky deri",
      "TITANIUM": "Titan",
      "SILICONE": "Silikon / Rezina",
      "FABRIC": "Mata / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Sapfir aýna",
      "MINERAL": "Mineral aýna",
      "HARDLEX": "Hardlex aýna",
      "ACRYLIC": "Akril aýna"
    },
    "categories": {
      "LUXURY": "Lýuks",
      "SPORTS": "Sport we suwasty",
      "DRESS": "Klassik we dabaraly",
      "DAILY": "Gündelik amatly"
    },
    "waterResistances": {
      "3": "3 ATM (30m) - Çabga we damja çydamly",
      "5": "5 ATM (50m) - Gündelik suwa düşmek",
      "10": "10 ATM (100m) - Suw sporty we ýüzmek",
      "20": "20 ATM (200m) - Hünärmen suwasty ýüzüşi",
      "30": "30 ATM (300m+) - Çuň suwasty ekspedisiýa"
    },
    "noResults": "Saýlanan süzgüçlere laýyk gelýän sagat tapylmady.",
    "resetSuggestion": "Süzgüçleri arassalap ýa-da gözleg sözüni üýtgedip görüň."
  },
  "product": {
    "specifications": "Tehniki aýratynlyklar",
    "movement": "Mehanizm",
    "caliber": "Kalibr",
    "powerReserve": "Ätiýaçlyk kuwwaty",
    "caseMaterial": "Korpus materialy",
    "caseDiameter": "Korpus diametri",
    "caseThickness": "Korpus galyňlygy",
    "lugWidth": "Lug giňligi",
    "lugToLug": "Lug-to-Lug aralygy",
    "waterResistance": "Suwa çydamlylyk",
    "dialColor": "Siferblat reňki",
    "crystal": "Aýna görnüşi",
    "caseback": "Yzky gapak",
    "bezel": "Bezel halkasy",
    "strap": "Remen materialy",
    "strapColor": "Remen reňki",
    "clasp": "Gulp görnüşi",
    "functions": "Funksiýalar we aýratynlyklar",
    "warranty": "Kepillik möhleti",
    "origin": "Öndürilen ýurdy",
    "reference": "Salgylanma belgisi (Ref)",
    "addToCart": "Sebede goş",
    "addToWishlist": "Halananlara goş",
    "removeFromWishlist": "Halananlardan aýyr",
    "addedToCartSuccess": "Sagat üstünlikli sebede goşuldy!",
    "relatedWatches": "Meňzeş beýleki sagatlar",
    "reviewsTitle": "Müşderi synlary we baha bermeler",
    "noReviews": "Bu sagat boýunça entek syn ýok. Ilkinji bolup öz pikiriňizi paýlaşyň!",
    "writeReview": "Syn ýazmak",
    "yourRating": "Siziň bahaňyz",
    "yourReview": "Siziň teswiriňiz",
    "reviewAuthor": "Doly adyňyz",
    "submitReview": "Syny iber",
    "reviewSuccess": "Sag boluň! Siziň synyňyz üstünlikli kabul edildi."
  },
  "cart": {
    "title": "Siziň sebediňiz",
    "empty": "Siziň sebediňiz boş.",
    "emptySubtitle": "Lýuks we gündelik sagatlarymyzyň ajaýyp ýygyndysy bilen tanyşyň.",
    "startShopping": "Söwda başlaň",
    "item": "Sagat",
    "price": "Baha",
    "quantity": "Mukdary",
    "total": "Jemi baha",
    "subtotal": "Aralyk jemi",
    "shipping": "Eltip berme hyzmaty",
    "freeShipping": "Mugt eltip bermek",
    "freeShippingThreshold": "1,000 TMT-den ýokary sargytlara Türkmenistan boýunça eltip bermek mugt",
    "grandTotal": "Jemi töleg",
    "proceedCheckout": "Sargydy resmileşdir",
    "continueShopping": "Söwdany dowam et",
    "remove": "Sebetden aýyr",
    "stockLimitReached": "Ammardaky elýeterli iň ýokary mukdardan geçip bolmaýar ({count} sany)"
  },
  "checkout": {
    "title": "Sargydy tassyklamak",
    "deliveryDetails": "Eltip bermek we alyjynyň maglumatlary",
    "fullName": "Alyjynyň doly ady",
    "fullNamePlaceholder": "mysal üçin: Aman Myradow",
    "phone": "Telefon belgisi (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Şäher / Welaýat",
    "cities": {
      "ashgabat": "Aşgabat şäheri",
      "mary": "Mary welaýaty",
      "lebap": "Türkmenabat (Lebap welaýaty)",
      "dashoguz": "Daşoguz welaýaty",
      "balkan": "Balkanabat / Türkmenbaşy (Balkan welaýaty)",
      "ahal": "Ahal welaýaty (Arkadag / Änew)"
    },
    "address": "Köçe, jaý we öý belgisi / Bellik",
    "addressPlaceholder": "Magtymguly şaýoly, 42-nji jaý, 18-nji öý",
    "deliveryNotes": "Sargyt boýunça goşmaça bellikler (hökman däl)",
    "paymentMethod": "Töleg usulyny saýlaň",
    "payments": {
      "cod": "Gowşurylanda nagt töleg",
      "card": "Gowşurylanda bank kartasy bilen töleg (Altyn Asyr POS)"
    },
    "orderSummary": "Sargydyň gysgaça mazmuny",
    "placeOrder": "Sargydy tassyklaň",
    "orderPlacedSuccess": "Sag boluň! Siziň sargydyňyz üstünlikli kabul edildi.",
    "orderReference": "Siziň sargyt belgiňiz:",
    "keepReference": "Sargydyň ýagdaýyny yzarlamak üçin bu belgini belläp goýmagyňyzy haýyş edýäris."
  },
  "orders": {
    "myOrders": "Meniň sargytlarym",
    "orderId": "Sargyt #",
    "date": "Sargyt senesi",
    "status": "Sargydyň ýagdaýy",
    "totalAmount": "Jemi baha",
    "items": "Harytlar",
    "viewDetails": "Giňişleýin gör",
    "noOrders": "Siz entek hiç hili sargyt etmediňiz.",
    "statuses": {
      "PENDING": "Tassyklanmaga garaşylýar",
      "PROCESSING": "Taýýarlanylýar we jemlenilýär",
      "SHIPPED": "Ugradyldy / Ýolda",
      "DELIVERED": "Üstünlikli gowşuryldy",
      "CANCELLED": "Sargyt ýatyryldy"
    }
  },
  "admin": {
    "dashboard": "Dolandyryş paneli",
    "analytics": "Söwda we girdeji seljermesi",
    "totalRevenue": "Umumy girdeji (TMT)",
    "totalOrders": "Sargytlaryň umumy sany",
    "averageOrderValue": "Sargydyň ortaça bahasy (AOV)",
    "lowStockAlerts": "Az galan harytlar (<= 3 sany)",
    "topSelling": "Iň köp satylan sagatlar",
    "manageWatches": "Sagatlar goruny dolandyrmak",
    "addNewWatch": "Täze sagat goş",
    "editWatch": "Maglumatlary üýtget",
    "deleteWatch": "Sagady poz",
    "confirmDelete": "Siz hakykatdan hem bu sagady katalogdan hemişelik pozmak isleýärsiňizmi?",
    "manageOrders": "Sargytlary gözden geçirmek we dolandyrmak",
    "orderStatus": "Ýagdaýyny üýtget",
    "manageReviews": "Synlary moderasiýa etmek",
    "approveReview": "Tassykla",
    "deleteReview": "Syny aýyr",
    "filterOrders": "Sargytlary ýagdaýyna görä süzgüçle",
    "table": {
      "id": "ID",
      "image": "Surat",
      "model": "Marka we Model",
      "ref": "Salgylanma #",
      "category": "Kategoriýa",
      "movement": "Mehanizm",
      "price": "Baha (TMT)",
      "stock": "Gor mukdary",
      "actions": "Hereketler"
    }
  },
  "auth": {
    "signInTitle": "Sagat platformasyna hoş geldiňiz",
    "signUpTitle": "Täze agza hasabyny dörediň",
    "email": "E-poçta salgysy",
    "password": "Açar sözi",
    "confirmPassword": "Açar sözüni gaýtalaň",
    "name": "Doly adyňyz",
    "signInButton": "Ulgama gir",
    "signUpButton": "Hasap döret",
    "dontHaveAccount": "Hasabyňyz ýokmy?",
    "alreadyHaveAccount": "Öň agza bolduňyzmy?",
    "invalidCredentials": "E-poçta ýa-da açar sözi nädogry.",
    "emailInUse": "Bu e-poçta salgysy bilen hasap eýýäm bar.",
    "profile": "Müşderi profili"
  },
  "errors": {
    "required": "Bu meýdançany doldurmak hökmanydyr.",
    "invalidEmail": "Dogry e-poçta salgysyny giriziň.",
    "passwordMin": "Açar sözi azyndan 6 simwoldan ybarat bolmaly.",
    "passwordsMustMatch": "Açar sözleri biri-birine gabat gelmeýär.",
    "outOfStock": "Bu sagat häzirki wagtda ammarda ýok.",
    "generic": "Garaşylmadyk ýalňyşlyk ýüze çykdy. Täzeden synanyşyp görüň."
  }
}
```

---

#### Russian (`ru.json`)
```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Неподвластная времени элегантность и точность",
    "search": "Поиск часов по модели, бренду, артикулу...",
    "searchPlaceholder": "Поиск по бренду, модели, калибру...",
    "viewAll": "Смотреть все",
    "loading": "Загрузка...",
    "save": "Сохранить",
    "cancel": "Отмена",
    "delete": "Удалить",
    "edit": "Редактировать",
    "close": "Закрыть",
    "back": "Назад",
    "apply": "Применить",
    "reset": "Сбросить",
    "currency": "TMT",
    "all": "Все",
    "yes": "Да",
    "no": "Нет",
    "inStock": "В наличии",
    "outOfStock": "Нет в наличии",
    "lowStock": "Осталось всего {count} шт.!",
    "itemsCount": "Найдено {count} моделей часов",
    "page": "Страница {page} из {totalPages}"
  },
  "nav": {
    "home": "Главная",
    "catalog": "Каталог",
    "luxury": "Люкс",
    "sports": "Спортивные",
    "dress": "Классические",
    "daily": "Повседневные",
    "brands": "Бренды",
    "wishlist": "Избранное",
    "cart": "Корзина",
    "account": "Личный кабинет",
    "orders": "История заказов",
    "login": "Войти",
    "register": "Регистрация",
    "logout": "Выйти",
    "admin": "Панель администратора",
    "language": "Язык"
  },
  "catalog": {
    "title": "Коллекция наручных часов",
    "filterTitle": "Фильтр коллекции",
    "clearAll": "Сбросить все фильтры",
    "sortBy": "Сортировка",
    "sortNewest": "Новинки",
    "sortPriceAsc": "Цена: по возрастанию",
    "sortPriceDesc": "Цена: по убыванию",
    "sortRating": "По рейтингу покупателей",
    "filterMovement": "Тип механизма",
    "filterBrand": "Бренд",
    "filterCategory": "Категория",
    "filterStrap": "Материал ремешка / браслета",
    "filterCrystal": "Тип стекла",
    "filterDiameter": "Диаметр корпуса (мм)",
    "filterWaterResistance": "Водонепроницаемость",
    "filterPrice": "Ценовой диапазон (TMT)",
    "filterStockOnly": "Только в наличии",
    "minPrice": "Мин. TMT",
    "maxPrice": "Макс. TMT",
    "movements": {
      "AUTOMATIC": "Автоматический",
      "QUARTZ": "Кварцевый",
      "MECHANICAL": "Механический (ручной завод)",
      "SOLAR": "Солнечная батарея (Solar)"
    },
    "straps": {
      "STEEL": "Нержавеющая сталь",
      "LEATHER": "Натуральная кожа",
      "TITANIUM": "Титан",
      "SILICONE": "Силикон / Каучук",
      "FABRIC": "Ткань / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Сапфировое стекло",
      "MINERAL": "Минеральное стекло",
      "HARDLEX": "Hardlex",
      "ACRYLIC": "Акриловое стекло"
    },
    "categories": {
      "LUXURY": "Люкс",
      "SPORTS": "Спортивные и дайверские",
      "DRESS": "Классические и вечерние",
      "DAILY": "Повседневные"
    },
    "waterResistances": {
      "3": "3 ATM (30м) - Защита от брызг",
      "5": "5 ATM (50м) - Повседневное плавание",
      "10": "10 ATM (100м) - Водный спорт и сноркелинг",
      "20": "20 ATM (200м) - Профессиональный дайвинг",
      "30": "30 ATM (300м+) - Глубоководные погружения"
    },
    "noResults": "По выбранным критериям часы не найдены.",
    "resetSuggestion": "Попробуйте сбросить фильтры или изменить поисковый запрос."
  },
  "product": {
    "specifications": "Технические характеристики",
    "movement": "Механизм",
    "caliber": "Калибр",
    "powerReserve": "Запас хода",
    "caseMaterial": "Материал корпуса",
    "caseDiameter": "Диаметр корпуса",
    "caseThickness": "Толщина корпуса",
    "lugWidth": "Ширина ушек",
    "lugToLug": "Длина от ушка до ушка (Lug-to-Lug)",
    "waterResistance": "Водонепроницаемость",
    "dialColor": "Цвет циферблата",
    "crystal": "Тип стекла",
    "caseback": "Задняя крышка",
    "bezel": "Безель",
    "strap": "Ремешок / Браслет",
    "strapColor": "Цвет ремешка",
    "clasp": "Тип застежки",
    "functions": "Функции и усложнения",
    "warranty": "Гарантийный срок",
    "origin": "Страна производства",
    "reference": "Артикул / Референс",
    "addToCart": "Добавить в корзину",
    "addToWishlist": "В избранное",
    "removeFromWishlist": "Удалить из избранного",
    "addedToCartSuccess": "Часы успешно добавлены в корзину!",
    "relatedWatches": "Вам также могут понравиться",
    "reviewsTitle": "Отзывы покупателей и оценки",
    "noReviews": "Пока нет отзывов. Будьте первым, кто поделится впечатлением об этой модели!",
    "writeReview": "Написать отзыв",
    "yourRating": "Ваша оценка",
    "yourReview": "Ваш отзыв",
    "reviewAuthor": "Ваше имя и фамилия",
    "submitReview": "Отправить отзыв",
    "reviewSuccess": "Спасибо! Ваш отзыв успешно отправлен."
  },
  "cart": {
    "title": "Ваша корзина",
    "empty": "Ваша корзина пуста.",
    "emptySubtitle": "Ознакомьтесь с нашей коллекцией швейцарских и японских часов.",
    "startShopping": "Перейти в каталог",
    "item": "Часы",
    "price": "Цена",
    "quantity": "Количество",
    "total": "Сумма",
    "subtotal": "Промежуточный итог",
    "shipping": "Стоимость доставки",
    "freeShipping": "Бесплатная доставка",
    "freeShippingThreshold": "Бесплатная доставка по Туркменистану при заказе от 1 000 TMT",
    "grandTotal": "Итого к оплате",
    "proceedCheckout": "Оформить заказ",
    "continueShopping": "Продолжить покупки",
    "remove": "Удалить из корзины",
    "stockLimitReached": "Превышено максимальное доступное количество ({count} шт.)"
  },
  "checkout": {
    "title": "Оформление заказа",
    "deliveryDetails": "Данные получателя и доставка",
    "fullName": "ФИО получателя",
    "fullNamePlaceholder": "например: Аман Мырадов",
    "phone": "Номер телефона (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Город / Велаят",
    "cities": {
      "ashgabat": "г. Ашхабад",
      "mary": "Марыйский велаят",
      "lebap": "г. Туркменабат (Лебапский велаят)",
      "dashoguz": "Дашогузский велаят",
      "balkan": "г. Балканабат / Туркменбаши (Балканский велаят)",
      "ahal": "Ахалский велаят (г. Аркадаг / Аннау)"
    },
    "address": "Улица, дом, квартира / ориентир",
    "addressPlaceholder": "проспект Махтумкули, д. 42, кв. 18",
    "deliveryNotes": "Примечания к заказу (необязательно)",
    "paymentMethod": "Способ оплаты",
    "payments": {
      "cod": "Наличными при получении",
      "card": "Банковской картой при получении (POS-терминал Алтын Асыр)"
    },
    "orderSummary": "Содержимое заказа",
    "placeOrder": "Подтвердить заказ",
    "orderPlacedSuccess": "Спасибо! Ваш заказ успешно оформлен.",
    "orderReference": "Номер вашего заказа:",
    "keepReference": "Пожалуйста, сохраните номер заказа для отслеживания доставки."
  },
  "orders": {
    "myOrders": "История моих заказов",
    "orderId": "Заказ #",
    "date": "Дата оформления",
    "status": "Статус заказа",
    "totalAmount": "Общая сумма",
    "items": "Товары",
    "viewDetails": "Подробнее",
    "noOrders": "Вы пока не оформили ни одного заказа.",
    "statuses": {
      "PENDING": "Ожидает подтверждения",
      "PROCESSING": "Комплектуется и упаковывается",
      "SHIPPED": "Передан курьеру / В пути",
      "DELIVERED": "Успешно доставлен",
      "CANCELLED": "Заказ отменен"
    }
  },
  "admin": {
    "dashboard": "Панель управления",
    "analytics": "Аналитика продаж и выручки",
    "totalRevenue": "Общая выручка (TMT)",
    "totalOrders": "Всего заказов",
    "averageOrderValue": "Средний чек (AOV)",
    "lowStockAlerts": "Заканчивающиеся товары (<= 3 шт.)",
    "topSelling": "Лидеры продаж",
    "manageWatches": "Управление каталогом часов",
    "addNewWatch": "Добавить новые часы",
    "editWatch": "Редактировать параметры",
    "deleteWatch": "Удалить часы",
    "confirmDelete": "Вы уверены, что хотите удалить эти часы из каталога?",
    "manageOrders": "Управление заказами",
    "orderStatus": "Изменить статус",
    "manageReviews": "Модерация отзывов покупателей",
    "approveReview": "Одобрить",
    "deleteReview": "Удалить отзыв",
    "filterOrders": "Фильтр заказов по статусу",
    "table": {
      "id": "ID",
      "image": "Фото",
      "model": "Бренд и Модель",
      "ref": "Артикул #",
      "category": "Категория",
      "movement": "Механизм",
      "price": "Цена (TMT)",
      "stock": "Остаток",
      "actions": "Действия"
    }
  },
  "auth": {
    "signInTitle": "Вход в Sagat",
    "signUpTitle": "Регистрация нового покупателя",
    "email": "Электронная почта",
    "password": "Пароль",
    "confirmPassword": "Подтверждение пароля",
    "name": "Имя и фамилия",
    "signInButton": "Войти",
    "signUpButton": "Зарегистрироваться",
    "dontHaveAccount": "Еще нет аккаунта?",
    "alreadyHaveAccount": "Уже зарегистрированы?",
    "invalidCredentials": "Неверный адрес электронной почты или пароль.",
    "emailInUse": "Пользователь с такой электронной почтой уже существует.",
    "profile": "Профиль покупателя"
  },
  "errors": {
    "required": "Это поле обязательно для заполнения.",
    "invalidEmail": "Введите корректный адрес электронной почты.",
    "passwordMin": "Пароль должен содержать не менее 6 символов.",
    "passwordsMustMatch": "Пароли не совпадают.",
    "outOfStock": "Данная модель часов временно отсутствует на складе.",
    "generic": "Произошла непредвиденная ошибка. Пожалуйста, повторите попытку."
  }
}
```

---

## 7. Currency & Pricing Specification (Turkmenistani Manat - `TMT`)

### 7.1 Monetary Rules & Formatting Standard

1. **Denomination**:
   - Currency Name: Turkmenistani Manat
   - Currency Code: `TMT`
   - Currency Symbol: `TMT` (or `m.` in informal Turkmen, but strictly standard ISO abbreviation `TMT` across the platform).
2. **Display Format**:
   - Format: Thousands separated by commas `,`, decimals separated by dots `.`, suffixed with ` TMT`.
   - Examples:
     - `480.00 TMT` or `480 TMT`
     - `1,250.00 TMT`
     - `16,500.00 TMT`
     - `175,000.00 TMT`
     - `420,000.00 TMT`
3. **Helper Function Standard**:
```typescript
/**
 * Formats numeric monetary amounts to standardized Turkmenistani Manat (TMT).
 * @param amount - Numeric price in TMT
 * @param forceDecimals - Whether to always include two decimal places (.00)
 */
export function formatTMT(amount: number, forceDecimals: boolean = false): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return forceDecimals ? '0.00 TMT' : '0 TMT';
  }
  
  // Guard against float precision drift
  const cleanAmount = Math.round(amount * 100) / 100;
  
  return cleanAmount.toLocaleString('en-US', {
    minimumFractionDigits: forceDecimals ? 2 : (cleanAmount % 1 === 0 ? 0 : 2),
    maximumFractionDigits: 2,
  }) + ' TMT';
}
```

### 7.2 Financial Calculations

1. **Line Item Total**:
   $$\text{LineTotal} = \text{priceTMT} \times \text{quantity}$$

2. **Cart Subtotal**:
   $$\text{Subtotal} = \sum_{i=1}^{n} (\text{item}_i.\text{priceTMT} \times \text{item}_i.\text{quantity})$$

3. **Tiered Shipping Fee Structure**:
   - Free shipping threshold: `1,000.00 TMT`
   - If $\text{Subtotal} \ge 1000$: $\text{ShippingFee} = 0.00\text{ TMT}$
   - If $\text{Subtotal} < 1000$: $\text{ShippingFee} = 50.00\text{ TMT}$

4. **Grand Order Total**:
   $$\text{GrandTotal} = \text{Subtotal} + \text{ShippingFee}$$

5. **Admin Analytics Metrics**:
   - **Gross Revenue**:
     $$\text{TotalRevenue} = \sum_{\text{order} \in \text{Orders}, \text{status} \ne \text{'CANCELLED'}} \text{order.totalAmount}$$
   - **Total Orders**: Count of non-cancelled orders (or total orders placed with status breakdown).
   - **Average Order Value (AOV)**:
     $$\text{AOV} = \frac{\text{TotalRevenue}}{\text{Count}(\text{status} \ne \text{'CANCELLED'})}$$
     (If count is 0, $\text{AOV} = 0.00\text{ TMT}$).

---

## 8. Multi-Faceted Catalog Filtering & Sorting Engine

### 8.1 Query Parameter Contract

The REST API endpoint `GET /api/watches` accepts the following query parameters:

| Parameter | Type | Example | Description |
|-----------|------|---------|-------------|
| `category` | String or CSV / Array | `LUXURY,SPORTS` | Matches any of the given categories (OR logic within facet). |
| `movement` | String or CSV / Array | `AUTOMATIC,SOLAR` | Matches any of the given movements. |
| `strapMaterial` | String or CSV / Array | `STEEL,LEATHER` | Matches any of the given strap materials. |
| `crystalType` | String or CSV / Array | `SAPPHIRE` | Matches crystal type. |
| `brand` | String or CSV / Array | `Rolex,Omega,Seiko` | Case-insensitive match on brand names. |
| `caseDiameterMin`| Float | `38.0` | Lower bound on `caseDiameter` (inclusive). |
| `caseDiameterMax`| Float | `42.0` | Upper bound on `caseDiameter` (inclusive). |
| `waterResistanceMin` | Integer | `10` | Watches with `waterResistanceATM >= waterResistanceMin`. |
| `priceMin` | Float | `5000` | Lower bound on `priceTMT` (inclusive). |
| `priceMax` | Float | `50000` | Upper bound on `priceTMT` (inclusive). |
| `inStockOnly` | Boolean | `true` | When `true`, matches only watches with `stockCount > 0`. |
| `search` | String | `submariner` | Keyword search across `modelName`, `brand`, `referenceNumber`, `caliber`, `descriptionEn`. |
| `sortBy` | Enum | `price_asc` | Options: `newest`, `price_asc`, `price_desc`, `rating`. Default: `newest`. |
| `page` | Integer | `1` | Page number (default: 1). |
| `limit` | Integer | `12` | Items per page (default: 12, max: 100). |

### 8.2 Boolean Intersection Query Logic

All facet criteria are joined using logical `AND` (intersection), while multiple selections within a single facet are joined using logical `OR` (union):

$$\text{Query} = \left(\bigvee_{b \in \text{Brands}} \text{brand} = b\right) \land \left(\bigvee_{m \in \text{Movements}} \text{movement} = m\right) \land \left(\bigvee_{s \in \text{Straps}} \text{strap} = s\right) \land (\text{diam} \ge \text{min} \land \text{diam} \le \text{max}) \land (\text{ATM} \ge \text{minATM}) \land (\text{price} \ge \text{minP} \land \text{price} \le \text{maxP}) \land (\text{stock} > 0)$$

#### Prisma Query Construction Blueprint:

```typescript
export interface WatchFilterParams {
  category?: string | string[];
  movement?: string | string[];
  strapMaterial?: string | string[];
  crystalType?: string | string[];
  brand?: string | string[];
  caseDiameterMin?: number;
  caseDiameterMax?: number;
  waterResistanceMin?: number;
  priceMin?: number;
  priceMax?: number;
  inStockOnly?: boolean;
  search?: string;
  sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
  limit?: number;
}

export function buildWatchPrismaWhere(params: WatchFilterParams): any {
  const where: any = {};

  // Helper to parse arrays from comma-separated or array
  const toArray = (val: string | string[] | undefined) => {
    if (!val) return undefined;
    if (Array.isArray(val)) return val;
    return val.split(',').map(s => s.trim()).filter(Boolean);
  };

  const categories = toArray(params.category);
  if (categories && categories.length > 0) {
    where.category = { in: categories };
  }

  const movements = toArray(params.movement);
  if (movements && movements.length > 0) {
    where.movement = { in: movements };
  }

  const straps = toArray(params.strapMaterial);
  if (straps && straps.length > 0) {
    where.strapMaterial = { in: straps };
  }

  const crystals = toArray(params.crystalType);
  if (crystals && crystals.length > 0) {
    where.crystalType = { in: crystals };
  }

  const brands = toArray(params.brand);
  if (brands && brands.length > 0) {
    where.brand = { in: brands, mode: 'insensitive' };
  }

  // Range filters
  if (params.caseDiameterMin !== undefined || params.caseDiameterMax !== undefined) {
    where.caseDiameter = {};
    if (params.caseDiameterMin !== undefined) where.caseDiameter.gte = Number(params.caseDiameterMin);
    if (params.caseDiameterMax !== undefined) where.caseDiameter.lte = Number(params.caseDiameterMax);
  }

  if (params.waterResistanceMin !== undefined) {
    where.waterResistanceATM = { gte: Number(params.waterResistanceMin) };
  }

  if (params.priceMin !== undefined || params.priceMax !== undefined) {
    where.priceTMT = {};
    if (params.priceMin !== undefined) where.priceTMT.gte = Number(params.priceMin);
    if (params.priceMax !== undefined) where.priceTMT.lte = Number(params.priceMax);
  }

  if (params.inStockOnly === true || String(params.inStockOnly) === 'true') {
    where.stockCount = { gt: 0 };
  }

  // Full-text keyword search
  if (params.search && params.search.trim()) {
    const term = params.search.trim();
    where.OR = [
      { brand: { contains: term, mode: 'insensitive' } },
      { modelName: { contains: term, mode: 'insensitive' } },
      { referenceNumber: { contains: term, mode: 'insensitive' } },
      { caliber: { contains: term, mode: 'insensitive' } },
      { descriptionEn: { contains: term, mode: 'insensitive' } },
    ];
  }

  return where;
}

export function buildWatchPrismaOrderBy(sortBy?: string): any {
  switch (sortBy) {
    case 'price_asc':
      return { priceTMT: 'asc' };
    case 'price_desc':
      return { priceTMT: 'desc' };
    case 'rating':
      return [{ averageRating: 'desc' }, { reviewCount: 'desc' }];
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}
```

### 8.3 Facet Counts Computation

To deliver a rich faceted e-commerce sidebar, `GET /api/watches/facets` computes available counts for:
- Movements (`{ AUTOMATIC: 9, QUARTZ: 2, MECHANICAL: 1, SOLAR: 4 }`)
- Brands (`{ Rolex: 1, Omega: 1, Seiko: 2, Tissot: 2, Casio: 2, ... }`)
- Categories (`{ LUXURY: 4, SPORTS: 4, DRESS: 4, DAILY: 4 }`)
- Straps (`{ STEEL: 7, LEATHER: 5, TITANIUM: 1, SILICONE: 1 }`)
- Crystals (`{ SAPPHIRE: 12, MINERAL: 2, HARDLEX: 1, ACRYLIC: 1 }`)
- Price Bounds (`min: 480, max: 420000`)
- Case Diameter Bounds (`min: 33.7, max: 54.4`)

---

## 9. Verification & Acceptance Criteria Checklist

- [x] **Horological Data Model**: Fully specified with 25+ attributes covering movement, caliber, case dimensions, lug width/distance, water resistance, crystal, strap, dial, warranty, and multi-angle imagery.
- [x] **16+ Diverse Seed Watches**: Complete specifications for 16 realistic models across Luxury (Rolex, Omega, Patek Philippe, Audemars Piguet), Sports (Seiko, TAG Heuer, Casio Mudmaster, Breitling), Dress (Cartier, Longines, Tissot, Orient), and Daily (Tissot PRX, Seiko 5, Citizen Attesa, Casio Vintage).
- [x] **Trilingual Completeness**: 100% synchronized dictionaries in Turkmen (`tk`), Russian (`ru`), and English (`en`) covering Storefront, Catalog, PDP, Cart, Checkout, Orders, Admin, Auth, and Errors with zero untranslated strings.
- [x] **TMT Currency Rigor**: Strict formatting rules, float rounding precautions, cart and shipping calculation tiers, and admin gross revenue metrics in TMT.
- [x] **Multi-Faceted Filtering & Sorting**: Exact query contract, boolean intersection logic, range operators, and facet count aggregation logic specified.

---
*Report completed by `spec_miner_1`.*
