# Storefront UI Localization & Hardcoded English Strings Survey

**Project**: Sagat Horological E-Commerce Boutique  
**Investigator**: Explorer 2  
**Milestone**: Phase 1 Discovery — Requirement R3 Localization Survey  
**Date**: 2026-10-29  
**Target Dictionary Paths**:
- English: `src/shared/i18n/en.json`
- Turkmen: `src/shared/i18n/tk.json`
- Russian: `src/shared/i18n/ru.json`

---

## 1. Executive Summary

An exhaustive scan across all 10 customer-facing storefront pages and 11 storefront components was conducted to catalogue every hardcoded English string, evaluate compliance with active language switching (`tk`, `ru`, `en`), and map necessary translation keys.

### Key Survey Findings:
1. **Existing Baseline**:
   - The current translation dictionaries (`en.json`, `tk.json`, `ru.json`) contain exactly **247 keys** across 11 namespaces (`common`, `nav`, `home`, `catalog`, `product`, `cart`, `checkout`, `orders`, `reviews`, `admin`, `auth`, `profile`, `errors`), maintaining 100% key parity.
2. **Hardcoded English Strings**:
   - Over **65 hardcoded UI strings, fallbacks, alerts, and template strings** were discovered across storefront pages and components.
   - Crucial user-facing journeys (such as Checkout validation errors, Order Confirmation details, Order Cancellation modal, Wishlist empty state, PDP technical specs headings, and Footer value propositions) are currently rendering raw English text regardless of whether the user has selected Turkmen or Russian.
3. **Bypassed / Under-utilized Keys**:
   - Several existing translation keys already defined in `en.json`, `tk.json`, and `ru.json` (such as `catalog.filterStockOnly`, `cart.price`, `reviews.stars`, `orders.statuses.*`, `checkout.payments.*`) are bypassed in components with hardcoded English equivalents.
4. **Structural Parity Invariant**:
   - `tests/unit/i18n.test.ts` and `tests/unit/challenger-m3-verification.test.ts` strictly enforce 100% key parity across `en.json`, `tk.json`, and `ru.json` and verify that all keys resolve to non-empty strings. Any added keys must be added symmetrically to all 3 dictionaries with identical parameter interpolation signatures.

---

## 2. Exhaustive Storefront Inventory by Component & Page

---

### 2.1. HomePage (`src/client/pages/HomePage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 36 | `curatedBrands[0].origin` | Hardcoded | `'Geneva, Switzerland'` | `home.brands.origins.geneva` | **EN**: "Geneva, Switzerland"<br>**TK**: "Ženewa, Şweýsariýa"<br>**RU**: "Женева, Швейцария" |
| 36 | `curatedBrands[0].count` | Hardcoded | `'Exquisite Heritage'` | `home.brands.tags.heritage` | **EN**: "Exquisite Heritage"<br>**TK**: "Ýokary derejeli miras"<br>**RU**: "Изысканное наследие" |
| 37 | `curatedBrands[1].origin` | Hardcoded | `'Bienne, Switzerland'` | `home.brands.origins.bienne` | **EN**: "Bienne, Switzerland"<br>**TK**: "Binn, Şweýsariýa"<br>**RU**: "Бьен, Швейцария" |
| 37 | `curatedBrands[1].count` | Hardcoded | `'Space & Ocean Legend'` | `home.brands.tags.spaceOcean` | **EN**: "Space & Ocean Legend"<br>**TK**: "Älem we umman rowaýaty"<br>**RU**: "Легенда космоса и океана" |
| 38 | `curatedBrands[2].count` | Hardcoded | `'Geneva Seal Craft'` | `home.brands.tags.genevaSeal` | **EN**: "Geneva Seal Craft"<br>**TK**: "Ženewa möhürli ussatlyk"<br>**RU**: "Печать женевского клейма" |
| 39 | `curatedBrands[3].origin` | Hardcoded | `'Le Brassus, Switzerland'` | `home.brands.origins.leBrassus` | **EN**: "Le Brassus, Switzerland"<br>**TK**: "Le-Brassýus, Şweýsariýa"<br>**RU**: "Ле-Брассю, Швейцария" |
| 39 | `curatedBrands[3].count` | Hardcoded | `'Avant-Garde Icons'` | `home.brands.tags.avantGarde` | **EN**: "Avant-Garde Icons"<br>**TK**: "Awangard nusgalary"<br>**RU**: "Авангардные иконы" |
| 40 | `curatedBrands[4].origin` | Hardcoded | `'Paris, France'` | `home.brands.origins.paris` | **EN**: "Paris, France"<br>**TK**: "Pariž, Fransiýa"<br>**RU**: "Париж, Франция" |
| 40 | `curatedBrands[4].count` | Hardcoded | `'Timeless Geometry'` | `home.brands.tags.geometry` | **EN**: "Timeless Geometry"<br>**TK**: "Wagtdan üstün geometriýa"<br>**RU**: "Внеземная геометрия" |
| 41 | `curatedBrands[5].origin` | Hardcoded | `'Le Locle, Switzerland'` | `home.brands.origins.leLocle` | **EN**: "Le Locle, Switzerland"<br>**TK**: "Le-Lokl, Şweýsariýa"<br>**RU**: "Ле-Локль, Швейцария" |
| 41 | `curatedBrands[5].count` | Hardcoded | `'Innovators by Tradition'` | `home.brands.tags.innovators` | **EN**: "Innovators by Tradition"<br>**TK**: "Däp boýunça täzelikçiler"<br>**RU**: "Новаторы по традиции" |
| 42 | `curatedBrands[6].origin` | Hardcoded | `'Tokyo, Japan'` | `home.brands.origins.tokyo` | **EN**: "Tokyo, Japan"<br>**TK**: "Tokio, Ýaponiýa"<br>**RU**: "Токио, Япония" |
| 42 | `curatedBrands[6].count` | Hardcoded | `'Precision Innovation'` | `home.brands.tags.precision` | **EN**: "Precision Innovation"<br>**TK**: "Anyk täzeçillik"<br>**RU**: "Инновационная точность" |
| 43 | `curatedBrands[7].count` | Hardcoded | `'Tough Solar Engineering'` | `home.brands.tags.solar` | **EN**: "Tough Solar Engineering"<br>**TK**: "Berk Solar inženerligi"<br>**RU**: "Надежные солнечные технологии" |
| 50 | `categoryTiers[0].desc` | Hardcoded | `'Haute Horlogerie, precious metals, and intricate mechanical complications.'` | `home.categories.luxuryDesc` | **EN**: "Haute Horlogerie, precious metals, and intricate mechanical complications."<br>**TK**: "Ýokary sagat sungaty, gymmatbaha metallar we çylşyrymly mehanizmler."<br>**RU**: "Высокое часовое искусство, драгоценные металлы и сложные усложнения." |
| 57 | `categoryTiers[1].desc` | Hardcoded | `'300m water resistance, chronographs, tachymeter bezels, and rugged durability.'` | `home.categories.sportsDesc` | **EN**: "300m water resistance, chronographs, tachymeter bezels, and rugged durability."<br>**TK**: "300m suwa çydamlylyk, hronograflar, tahimetr bezelleri we berk durnuklylyk."<br>**RU**: "Водозащита 300м, хронографы, тахиметрические безели и прочность." |
| 64 | `categoryTiers[2].desc` | Hardcoded | `'Ultra-thin profiles, guilloché dials, alligator straps, and understated grace.'` | `home.categories.dressDesc` | **EN**: "Ultra-thin profiles, guilloché dials, alligator straps, and understated grace."<br>**TK**: "Ýuka korpuslar, giloşe siferblatlar, krokodil deri remenler we asyllylyk."<br>**RU**: "Ультратонкие корпуса, гильошированные циферблаты и сдержанная грация." |
| 71 | `categoryTiers[3].desc` | Hardcoded | `'Dependable quartz and automatic timepieces crafted for day-to-day precision.'` | `home.categories.dailyDesc` | **EN**: "Dependable quartz and automatic timepieces crafted for day-to-day precision."<br>**TK**: "Gündelik anyklyk üçin döredilen ygtybarly kwars we awtomatik sagatlar."<br>**RU**: "Надежные кварцевые и автоматические часы для ежедневной точности." |
| 89 | Top boutique badge | Hardcoded | `Turkmenistan's Premier Horological Boutique` | `home.boutiqueBadge` | **EN**: "Turkmenistan's Premier Horological Boutique"<br>**TK**: "Türkmenistanyň baş sagat butigi"<br>**RU**: "Главный часовой бутик Туркменистана" |
| 97 | Hero subtitle suffix | Hardcoded | `. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in Turkmenistani Manat (TMT).` | *Targeted for complete removal per R2* | *N/A (Removal)* |
| 112 | Secondary hero CTA button | Hardcoded | `Explore Haute Horlogerie` | *Targeted for complete removal per R2* | *N/A (Removal)* |
| 120 | Quick Metric 1 Subtitle | Hardcoded | `Authentic Swiss & JP` | `home.metrics.authentic` | **EN**: "Authentic Swiss & JP"<br>**TK**: "Hakyky Şweýsar we Ýapon"<br>**RU**: "Оригинал Швейцария и Япония" |
| 124 | Quick Metric 2 Subtitle | Hardcoded | `Direct Pricing` | `home.metrics.pricing` | **EN**: "Direct Pricing"<br>**TK**: "Göni bahalar"<br>**RU**: "Прямые цены" |
| 127 | Quick Metric 3 Title | Hardcoded | `5 Velayats` | `home.metrics.regions` | **EN**: "5 Velayats"<br>**TK**: "5 Welaýat"<br>**RU**: "5 Велаятов" |
| 128 | Quick Metric 3 Subtitle | Hardcoded | `Free Door Delivery` | `home.metrics.delivery` | **EN**: "Free Door Delivery"<br>**TK**: "Gapa mugt eltip bermek"<br>**RU**: "Бесплатная доставка до двери" |
| 139 | Featured section pill | Hardcoded | `Curated Selection` | `home.curatedSelection` | **EN**: "Curated Selection"<br>**TK**: "Saýlanan ýygyndy"<br>**RU**: "Избранная подборка" |
| 176 | Categories section pill | Hardcoded | `Horological Archetypes` | `home.archetypes` | **EN**: "Horological Archetypes"<br>**TK**: "Sagat arhetrepleri"<br>**RU**: "Часовые архетипы" |
| 179 | Categories section heading | Hardcoded | `Collections by Purpose` | `home.collectionsByPurpose` | **EN**: "Collections by Purpose"<br>**TK**: "Maksadyna görä ýygyndylar"<br>**RU**: "Коллекции по назначению" |
| 200 | Category card CTA | Hardcoded | `Explore` | `common.explore` | **EN**: "Explore"<br>**TK**: "Göz aýlaň"<br>**RU**: "Подробнее" |
| 213 | Brands section pill | Hardcoded | `Maisons of Distinction` | `home.maisonsOfDistinction` | **EN**: "Maisons of Distinction"<br>**TK**: "Meşhur sagat öýleri"<br>**RU**: "Именитые часовые дома" |
| 216 | Brands section heading | Hardcoded | `Curated Watchmakers` | `home.curatedWatchmakers` | **EN**: "Curated Watchmakers"<br>**TK**: "Saýlanan sagat ussalary"<br>**RU**: "Избранные мануфактуры" |

---

### 2.2. Catalog / Products Page (`src/client/pages/CatalogPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 154 | Breadcrumb active category | Bypasses locale | `{activeFilters.category.toLowerCase()}` | `catalog.categories.{CATEGORY}` | Uses existing `catalog.categories.*` mapping |
| 216 | Active filter summary prefix | Hardcoded | `Active filters:` | `catalog.activeFilters` | **EN**: "Active filters:"<br>**TK**: "Işjeň süzgüçler:"<br>**RU**: "Активные фильтры:" |
| 219 | Category chip prefix | Hardcoded | `Category:` | `catalog.filterCategory` | Uses existing `catalog.filterCategory` + value |
| 227 | Movement chip prefix | Hardcoded | `Movement:` | `catalog.filterMovement` | Uses existing `catalog.filterMovement` + value |
| 235 | Brand chip prefix | Hardcoded | `Brand:` | `catalog.filterBrand` | Uses existing `catalog.filterBrand` + value |
| 243 | Strap chip prefix | Hardcoded | `Strap:` | `catalog.filterStrap` | Uses existing `catalog.filterStrap` + value |
| 251 | In-stock filter chip | Hardcoded | `In Stock Only` | `catalog.filterStockOnly` | Uses existing `catalog.filterStockOnly` ("In Stock Only" / "Diňe ammarda barlar" / "Только в наличии") |
| 325 | Pagination Previous button | Hardcoded | `Previous` | `common.previous` | **EN**: "Previous"<br>**TK**: "Öňki"<br>**RU**: "Назад" |
| 337 | Pagination Next button | Hardcoded | `Next` | `common.next` | **EN**: "Next"<br>**TK**: "Indiki"<br>**RU**: "Вперед" |

---

### 2.3. Filter Sidebar (`src/client/components/FilterSidebar.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 204 | Min Price input label | Hardcoded | `Min TMT` | `catalog.minPrice` | Uses existing `catalog.minPrice` ("Min TMT" / "Iň pes TMT" / "Мин. TMT") |
| 218 | Max Price input label | Hardcoded | `Max TMT` | `catalog.maxPrice` | Uses existing `catalog.maxPrice` ("Max TMT" / "Iň ýokary TMT" / "Макс. TMT") |
| 241 | Min Diameter input label | Hardcoded | `Min (mm)` | `catalog.minDiameter` | **EN**: "Min (mm)"<br>**TK**: "Iň pes (mm)"<br>**RU**: "Мин (мм)" |
| 255 | Max Diameter input label | Hardcoded | `Max (mm)` | `catalog.maxDiameter` | **EN**: "Max (mm)"<br>**TK**: "Iň ýokary (mm)"<br>**RU**: "Макс (мм)" |
| 368 | Mobile filter drawer title | Hardcoded | `Filter Options` | `catalog.filterOptions` | **EN**: "Filter Options"<br>**TK**: "Süzgüç sazlamalary"<br>**RU**: "Параметры фильтрации" |

---

### 2.4. Product Card (`src/client/components/WatchCard.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 93 | Wishlist button aria-label | Hardcoded | `aria-label="Wishlist toggle"` | `product.wishlistToggleAria` | **EN**: "Wishlist toggle"<br>**TK**: "Halananlara goşmak/aýyrmak"<br>**RU**: "Переключить избранное" |
| 174 | Add to cart confirmed state | Hardcoded | `Added` | `product.added` | **EN**: "Added"<br>**TK**: "Goşuldy"<br>**RU**: "Добавлено" |

---

### 2.5. Product Detail Page (`src/client/pages/ProductDetailPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 101 | 404 Watch Not Found Title | Hardcoded | `Watch Not Found` | `product.notFoundTitle` | **EN**: "Watch Not Found"<br>**TK**: "Sagat tapylmady"<br>**RU**: "Часы не найдены" |
| 102-104 | 404 Description | Hardcoded | `The requested horological piece may have been moved or is no longer listed in our vault.` | `product.notFoundDescription` | **EN**: "The requested horological piece may have been moved or is no longer listed in our vault."<br>**TK**: "Gözlenýän sagat başga ýere geçirilen ýa-da ammarymyzda ýok bolmagy mümkin."<br>**RU**: "Запрошенные часы перемещены или отсутствуют в нашем каталоге." |
| 109 | Return to catalog CTA | Hardcoded | `Return to Catalog` | `product.returnToCatalog` | **EN**: "Return to Catalog"<br>**TK**: "Kataloga dolan"<br>**RU**: "Вернуться в каталог" |
| 194 | Category badge | Bypasses locale | `{watch.category}` | `catalog.categories.{CATEGORY}` | Should resolve through `t('catalog.categories.' + watch.category)` |
| 225 | Review count label | Hardcoded | `{watch.reviewCount \|\| 0} reviews` | `reviews.reviewsCount` | **EN**: "{count} reviews"<br>**TK**: "{count} syn"<br>**RU**: "{count} отзывов" |
| 241 | Discount badge | Hardcoded | `Save {discountPercent}%` | `product.saveDiscount` | **EN**: "Save {percent}%"<br>**TK**: "{percent}% tygşytlaň"<br>**RU**: "Скидка {percent}%" |
| 254 | Stock availability label | Hardcoded | `Availability:` | `product.availability` | **EN**: "Availability:"<br>**TK**: "Ammarda:"<br>**RU**: "Наличие:" |
| 263 | Vault pieces count | Hardcoded | `({watch.stockCount} timepieces in vault)` | `product.inVault` | **EN**: "({count} timepieces in vault)"<br>**TK**: "(ammarda {count} sagat bar)"<br>**RU**: "(в наличии: {count} шт.)" |
| 269 | High demand notice | Hardcoded | `High demand model. Vault allocation is strictly limited.` | `product.highDemandNotice` | **EN**: "High demand model. Vault allocation is strictly limited."<br>**TK**: "Ýokary islegli model. Ammar paýy çäklidir."<br>**RU**: "Популярная модель. Количество экземпляров строго ограничено." |
| 284 | Decrease quantity aria-label | Hardcoded | `aria-label="Decrease quantity"` | `cart.decreaseQuantity` | **EN**: "Decrease quantity"<br>**TK**: "Mukdary azalt"<br>**RU**: "Уменьшить количество" |
| 296 | Increase quantity aria-label | Hardcoded | `aria-label="Increase quantity"` | `cart.increaseQuantity` | **EN**: "Increase quantity"<br>**TK**: "Mukdary köpelt"<br>**RU**: "Увеличить количество" |
| 347 | Boutique assurance 1 | Hardcoded | `100% Authentic Certificate` | `product.assuranceAuthentic` | **EN**: "100% Authentic Certificate"<br>**TK**: "100% hakykylyk güwänamasy"<br>**RU**: "100% сертификат подлинности" |
| 350 | Boutique assurance 2 | Hardcoded | `Insured Courier Delivery` | `product.assuranceDelivery` | **EN**: "Insured Courier Delivery"<br>**TK**: "Ätiýaçlandyrylan kurýer eltip bermesi"<br>**RU**: "Застрахованная курьерская доставка" |
| 354 | Boutique assurance 3 | Hardcoded | `{watch.warrantyYears} Years Guarantee` | `product.assuranceWarranty` or `formatWarranty` | **EN**: "{years} Years Guarantee"<br>**TK**: "{years} ýyl kepillik"<br>**RU**: "{years} года гарантии" (or use `formatWarranty`) |
| 384 | More from brand link | Hardcoded | `More from {watch.brand} &rarr;` | `product.moreFromBrand` | **EN**: "More from {brand} →"<br>**TK**: "{brand} markasyndan has köp →"<br>**RU**: "Больше от {brand} →" |

---

### 2.6. Technical Specifications Table (`src/client/components/SpecsTable.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 14 | Specification Group 1 | Hardcoded | `Movement & Caliber` | `product.specsGroupMovement` | **EN**: "Movement & Caliber"<br>**TK**: "Mehanizm we kalibr"<br>**RU**: "Механизм и калибр" |
| 23 | Specification Group 2 | Hardcoded | `Case & Dimensions` | `product.specsGroupCase` | **EN**: "Case & Dimensions"<br>**TK**: "Korpus we ölçegler"<br>**RU**: "Корпус и размеры" |
| 25 | Case material fallback | Hardcoded | `'Stainless Steel'` | `product.stainlessSteel` | **EN**: "Stainless Steel"<br>**TK**: "Poslamaýan polat"<br>**RU**: "Нержавеющая сталь" |
| 35 | Specification Group 3 | Hardcoded | `Dial & Crystal` | `product.specsGroupDial` | **EN**: "Dial & Crystal"<br>**TK**: "Siferblat we aýna"<br>**RU**: "Циферблат и стекло" |
| 42 | Specification Group 4 | Hardcoded | `Strap & Clasp` | `product.specsGroupStrap` | **EN**: "Strap & Clasp"<br>**TK**: "Remen we bagjyk"<br>**RU**: "Ремешок и застежка" |
| 50 | Specification Group 5 | Hardcoded | `Performance & Functions` | `product.specsGroupPerformance` | **EN**: "Performance & Functions"<br>**TK**: "Aýratynlyklar we funksiýalar"<br>**RU**: "Характеристики и функции" |
| 58 | Watch functions fallback | Hardcoded | `'Timekeeping'` | `product.timekeeping` | **EN**: "Timekeeping"<br>**TK**: "Wagt ölçeýiş"<br>**RU**: "Базовая индикация времени" |
| 62 | Official warranty spec | Hardcoded | `${watch.warrantyYears} Years Official Guarantee` | `product.officialGuarantee` | **EN**: "{years} Years Official Guarantee"<br>**TK**: "{years} ýyl resmi kepillik"<br>**RU**: "{years} года официальной гарантии" |

---

### 2.7. Reviews Components (`ReviewList.tsx` & `ReviewForm.tsx`)

#### `ReviewList.tsx`:
| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 73 | Star breakdown label | Hardcoded | `{stars} stars` | `reviews.stars` | Uses existing `reviews.stars` (`"{count} Stars"` / `"{count} Ýyldyz"` / `"{count} Звезд"`) |
| 110 | Default reviewer name | Hardcoded | `'Verified Collector'` | `reviews.verifiedCollector` | **EN**: "Verified Collector"<br>**TK**: "Tassyklandyrylan kolleksioner"<br>**RU**: "Проверенный коллекционер" |

#### `ReviewForm.tsx`:
| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 34 | Guest prompt to sign in | Hardcoded | `Please sign in to share your impressions and verified ownership rating of this timepiece.` | `reviews.signInToReview` | **EN**: "Please sign in to share your impressions and verified ownership rating of this timepiece."<br>**TK**: "Sagat baradaky täsirleriňizi we bahalandyrmalaryňyzy paýlaşmak üçin ulgama giriň."<br>**RU**: "Пожалуйста, войдите в аккаунт, чтобы оставить отзыв и оценку владельца." |
| 67 | Fallback author name | Hardcoded | `'Customer'` | `common.customer` | **EN**: "Customer"<br>**TK**: "Müşderi"<br>**RU**: "Покупатель" |
| 78 | Duplicate review error | Hardcoded | `You have already submitted a review for this watch.` | `reviews.alreadySubmitted` | **EN**: "You have already submitted a review for this watch."<br>**TK**: "Siz bu sagada eýýäm syn galdyrypsyňyz."<br>**RU**: "Вы уже отправили отзыв на эту модель часов." |
| 131 | Star button aria-label | Hardcoded | `aria-label={\`Rate ${star} stars\`}` | `reviews.rateStarAria` | **EN**: "Rate {count} stars"<br>**TK**: "{count} ýyldyz goý"<br>**RU**: "Поставить оценку {count}" |

---

### 2.8. Cart Drawer (`src/client/components/CartDrawer.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 93 | Free shipping threshold notice | Hardcoded | `Add ... for free delivery` | `cart.addMoreForFreeShipping` | **EN**: "Add {amount} for free delivery"<br>**TK**: "Mugt eltip bermek üçin ýene {amount} goşuň"<br>**RU**: "Добавьте еще {amount} для бесплатной доставки" |
| 169 | Quantity decrement aria-label | Hardcoded | `aria-label="Decrease quantity"` | `cart.decreaseQuantity` | Uses `cart.decreaseQuantity` |
| 182 | Quantity increment title | Hardcoded | `'Increase quantity'` | `cart.increaseQuantity` | Uses `cart.increaseQuantity` |
| 184 | Quantity increment aria-label | Hardcoded | `aria-label="Increase quantity"` | `cart.increaseQuantity` | Uses `cart.increaseQuantity` |
| 247 | Secondary view cart button | Semantic mismatch | `{t('cart.title')}` | `cart.viewFullCart` | **EN**: "View Full Cart"<br>**TK**: "Sebedi doly görmek"<br>**RU**: "Перейти в корзину" |
| 253 | Drawer bottom assurance | Hardcoded | `100% Authentic Watches & Official Warranty` | `cart.drawerAssurance` | **EN**: "100% Authentic Watches & Official Warranty"<br>**TK**: "100% hakyky sagatlar we resmi kepillik"<br>**RU**: "100% подлинные часы и официальная гарантия" |

---

### 2.9. Cart Page (`src/client/pages/CartPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 79-80 | Free shipping unlocked banner | Hardcoded suffix | `{t('cart.freeShipping')} across Turkmenistan unlocked!` | `cart.freeShippingUnlocked` | **EN**: "Free Delivery across Turkmenistan unlocked!"<br>**TK**: "Türkmenistan boýunça mugt eltip bermek açyldy!"<br>**RU**: "Бесплатная доставка по всему Туркменистану разблокирована!" |
| 83 | Free shipping progress prompt | Hardcoded | `Add ... more to get free delivery` | `cart.addMoreForFreeShipping` | Matches key from CartDrawer with `{amount}` |
| 128 | Unit price item header | Hardcoded | `Unit Price:` | `cart.unitPrice` | **EN**: "Unit Price:"<br>**TK**: "Birlik bahasy:"<br>**RU**: "Цена за шт.:" |
| 142 | Quantity decrement aria-label | Hardcoded | `aria-label="Decrease quantity"` | `cart.decreaseQuantity` | Uses `cart.decreaseQuantity` |
| 155 | Quantity increment title fallback | Hardcoded | `'Increase quantity'` | `cart.increaseQuantity` | Uses `cart.increaseQuantity` |
| 157 | Quantity increment aria-label | Hardcoded | `aria-label="Increase quantity"` | `cart.increaseQuantity` | Uses `cart.increaseQuantity` |
| 231 | Cart assurance 1 | Hardcoded | `Original Swiss & Japanese Timepieces with Certificate` | `cart.assuranceCertificate` | **EN**: "Original Swiss & Japanese Timepieces with Certificate"<br>**TK**: "Güwänamaly original Şweýsar we Ýapon sagatlary"<br>**RU**: "Оригинальные швейцарские и японские часы с сертификатом" |
| 235 | Cart assurance 2 | Hardcoded | `Insured Door-to-Door Courier Delivery in Turkmenistan` | `cart.assuranceDoorDelivery` | **EN**: "Insured Door-to-Door Courier Delivery in Turkmenistan"<br>**TK**: "Türkmenistanda gapyňyza çenli ätiýaçlandyrylan kurýer eltip bermesi"<br>**RU**: "Застрахованная курьерская доставка до двери по Туркменистану" |

---

### 2.10. Checkout Page (`src/client/pages/CheckoutPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 63 | Validation error | Hardcoded | `'Full recipient name is required.'` | `checkout.errors.nameRequired` | **EN**: "Full recipient name is required."<br>**TK**: "Alyjynyň doly ady hökmanydyr."<br>**RU**: "Укажите полное имя получателя." |
| 67 | Validation error | Hardcoded | `'A valid Turkmenistan phone number is required (e.g. +993 65 123456).'` | `checkout.errors.phoneInvalid` | **EN**: "A valid Turkmenistan phone number is required (e.g. +993 65 123456)."<br>**TK**: "Dogry Türkmenistan telefon belgisi hökmanydyr (mysal üçin: +993 65 123456)."<br>**RU**: "Требуется корректный номер телефона Туркменистана (напр. +993 65 123456)." |
| 71 | Validation error | Hardcoded | `'Delivery address line is required.'` | `checkout.errors.addressRequired` | **EN**: "Delivery address line is required."<br>**TK**: "Eltip bermeli salgy hökmanydyr."<br>**RU**: "Укажите точный адрес доставки." |
| 107-108 | Stock conflict recovery message | Hardcoded | `'One or more watches in your cart became unavailable during checkout. Please review inventory.'` | `checkout.errors.stockConflict` | **EN**: "One or more watches in your cart became unavailable during checkout. Please review inventory."<br>**TK**: "Sebediňizdäki käbir sagatlar sargyt wagtynda gutardy. Sebedi täzeläň."<br>**RU**: "Одни или несколько часов в вашей корзине закончились на складе. Пожалуйста, обновите заказ." |
| 110 | Order placement error | Hardcoded | `'Failed to place order. Please review your details and try again.'` | `checkout.errors.placeOrderFailed` | **EN**: "Failed to place order. Please review your details and try again."<br>**TK**: "Sargyt döredilmedi. Maglumatlary barlap, gaýtadan synanyşyň."<br>**RU**: "Не удалось оформить заказ. Проверьте введенные данные и повторите попытку." |
| 129 | Inventory conflict banner header | Hardcoded | `Inventory Conflict (409)` | `checkout.stockConflictTitle` | **EN**: "Inventory Conflict"<br>**TK**: "Ammar bökdençligi"<br>**RU**: "Конфликт наличия на складе" |
| 139 | Update cart button | Hardcoded | `Update Cart` | `checkout.updateCart` | **EN**: "Update Cart"<br>**TK**: "Sebedi täzele"<br>**RU**: "Обновить корзину" |
| 252 | Delivery notes placeholder | Hardcoded | `Gate code, convenient delivery hour, landmark...` | `checkout.deliveryNotesPlaceholder` | **EN**: "Gate code, convenient delivery hour, landmark..."<br>**TK**: "Derweze kody, amatly eltip beriş wagty, ugur belligi..."<br>**RU**: "Код домофона, удобное время доставки, ориентир..." |
| 288-289 | Cash on Delivery description | Hardcoded | `Pay in Turkmenistani Manat cash upon parcel arrival and inspection.` | `checkout.payments.codDesc` | **EN**: "Pay in Turkmenistani Manat cash upon parcel arrival and inspection."<br>**TK**: "Sargydyňyzy alyp barlanyňyzdan soň Türkmen manadynda nagt töleň."<br>**RU**: "Оплата наличными в туркменских манатах при получении и осмотре посылки." |
| 313-314 | Bank card POS description | Hardcoded | `Our courier will bring an Altyn Asyr bank card wireless POS terminal.` | `checkout.payments.cardDesc` | **EN**: "Our courier will bring an Altyn Asyr bank card wireless POS terminal."<br>**TK**: "Kurýerimiz ýany bilen Altyn Asyr bank kartlary üçin POS terminalyny getirer."<br>**RU**: "Курьер прибудет с беспроводным POS-терминалом для карт Altyn Asyr." |
| 344 | Quantity indicator | Hardcoded | `Qty: {item.quantity}` | `common.qty` | **EN**: "Qty: {count}"<br>**TK**: "Sany: {count}"<br>**RU**: "Кол-во: {count}" |
| 394 | Checkout security badge | Hardcoded | `Safe & Guaranteed Authentic Timepieces` | `checkout.assuranceSafe` | **EN**: "Safe & Guaranteed Authentic Timepieces"<br>**TK**: "Ygtybarly we kepillendirilen original sagatlar"<br>**RU**: "Безопасная покупка и гарантия подлинности" |

---

### 2.11. Order Confirmation Page (`src/client/pages/OrderConfirmationPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 56 | Step 1 Label | Hardcoded | `Order Confirmed` | `orders.tracker.confirmed` | **EN**: "Order Confirmed"<br>**TK**: "Sargyt tassyklandy"<br>**RU**: "Заказ подтвержден" |
| 57 | Step 2 Label | Hardcoded | `Processing & Assembly` | `orders.statuses.PROCESSING` | Uses existing `orders.statuses.PROCESSING` |
| 58 | Step 3 Label | Hardcoded | `Dispatched for Delivery` | `orders.statuses.SHIPPED` | Uses existing `orders.statuses.SHIPPED` |
| 59 | Step 4 Label | Hardcoded | `Successfully Delivered` | `orders.statuses.DELIVERED` | Uses existing `orders.statuses.DELIVERED` |
| 88 | Reference code label | Hardcoded | `Reference:` | `checkout.referenceLabel` | **EN**: "Reference:"<br>**TK**: "Salgylanma:"<br>**RU**: "Номер заказа:" |
| 95 | Copy reference button title | Hardcoded | `title="Copy order reference"` | `checkout.copyReference` | **EN**: "Copy order reference"<br>**TK**: "Sargyt belgisini göçürip al"<br>**RU**: "Скопировать номер заказа" |
| 106 | Section heading | Hardcoded | `Order Status Tracker` | `orders.statusTracker` | **EN**: "Order Status Tracker"<br>**TK**: "Sargyt ýagdaýyny yzarlamak"<br>**RU**: "Отслеживание статуса заказа" |
| 111 | Cancelled notice | Hardcoded | `This order has been cancelled. Reserved watch stock was returned to inventory.` | `orders.cancelledNotice` | **EN**: "This order has been cancelled. Reserved watch stock was returned to inventory."<br>**TK**: "Bu sargyt ýatyryldy. Ätiýaçlandyrylan sagatlar ammara gaýtaryldy."<br>**RU**: "Этот заказ был отменен. Зарезервированный товар возвращен на склад." |
| 148 | Section heading | Hardcoded | `Delivery & Recipient` | `checkout.deliveryDetails` | Uses existing `checkout.deliveryDetails` |
| 152 | Recipient name label | Hardcoded | `Name:` | `auth.name` | Uses existing `auth.name` |
| 156 | Recipient phone label | Hardcoded | `Phone:` | `checkout.phone` | Uses existing `checkout.phone` |
| 160 | Recipient city label | Hardcoded | `City / Velayat:` | `checkout.city` | Uses existing `checkout.city` |
| 164 | Recipient address label | Hardcoded | `Address:` | `checkout.address` | Uses existing `checkout.address` |
| 168 | Payment method label | Hardcoded | `Payment:` | `checkout.paymentMethod` | Uses existing `checkout.paymentMethod` |
| 169 | Payment method values | Hardcoded | `'Bank Card upon Delivery (Altyn Asyr POS)' : 'Cash on Delivery'` | `checkout.payments.card` / `checkout.payments.cod` | Uses existing `checkout.payments.card` & `checkout.payments.cod` |
| 177 | Section heading | Hardcoded | `Financial Summary` | `checkout.orderSummary` | Uses existing `checkout.orderSummary` |
| 181 | Subtotal label | Hardcoded | `Subtotal:` | `cart.subtotal` | Uses existing `cart.subtotal` |
| 187 | Delivery fee label | Hardcoded | `Delivery Fee:` | `cart.shipping` | Uses existing `cart.shipping` |
| 190 | Free delivery pill | Hardcoded | `FREE` | `cart.free` | **EN**: "FREE"<br>**TK**: "MUGT"<br>**RU**: "БЕСПЛАТНО" |
| 197 | Grand total label | Hardcoded | `Grand Total:` | `cart.grandTotal` | Uses existing `cart.grandTotal` |
| 210 | Section heading | Hardcoded | `Items in this Order ({order.items.length})` | `orders.itemsInOrder` | **EN**: "Items in this Order ({count})"<br>**TK**: "Sargyt edilen sagatlar ({count})"<br>**RU**: "Товары в этом заказе ({count})" |
| 232 | Item quantity label | Hardcoded | `Qty: {item.quantity}` | `common.qty` | Uses proposed `common.qty` |
| 251 | Continue shopping CTA | Hardcoded | `Continue Shopping` | `cart.continueShopping` | Uses existing `cart.continueShopping` |
| 259 | Print receipt CTA | Hardcoded | `Print Receipt` | `orders.printReceipt` | **EN**: "Print Receipt"<br>**TK**: "Çegi çap et"<br>**RU**: "Печать квитанции" |

---

### 2.12. Wishlist Page (`src/client/pages/WishlistPage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 25 | Empty state title | Hardcoded | `Your Saved Wishlist` | `wishlist.emptyTitle` | **EN**: "Your Saved Wishlist"<br>**TK**: "Halanan sagatlaryňyz"<br>**RU**: "Список избранного" |
| 26-28 | Empty state subtitle | Hardcoded | `You haven't added any timepieces to your favorites list yet. Discover our master horology collection.` | `wishlist.emptySubtitle` | **EN**: "You haven't added any timepieces to your favorites list yet. Discover our master horology collection."<br>**TK**: "Siz entek hiç bir sagady halananlara goşmadyňyz. Sagatlar ýygyndymyza göz aýlaň."<br>**RU**: "Вы еще не добавили ни одной модели в избранное. Ознакомьтесь с нашей коллекцией." |
| 48-49 | Collection count subtitle | Hardcoded | `{wishlistCount} saved timepiece{wishlistCount > 1 ? 's' : ''} in your collection` | `wishlist.savedCount` | **EN**: "{count} saved timepiece(s) in your collection"<br>**TK**: "Kolleksiýaňyzda {count} sany halanan sagat bar"<br>**RU**: "Сохранено моделей в коллекции: {count}" |
| 55 | Continue browsing link | Hardcoded | `Continue Browsing &rarr;` | `wishlist.continueBrowsing` | **EN**: "Continue Browsing →"<br>**TK**: "Gözlegi dowam et →"<br>**RU**: "Продолжить просмотр →" |
| 112 | Move to Cart button | Hardcoded | `Move to Cart` | `wishlist.moveToCart` | **EN**: "Move to Cart"<br>**TK**: "Sebede geçir"<br>**RU**: "В корзину" |
| 117 | Remove button title | Hardcoded | `title="Remove from favorites"` | `wishlist.removeFromFavorites` | **EN**: "Remove from favorites"<br>**TK**: "Halananlardan aýyr"<br>**RU**: "Удалить из избранного" |

---

### 2.13. Customer Profile & Account Page (`src/client/pages/ProfilePage.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 55 | Order cancellation error alert | Hardcoded | `alert(err.message \|\| 'Failed to cancel order.');` | `orders.cancelFailed` | **EN**: "Failed to cancel order."<br>**TK**: "Sargydy ýatyrmak başartmady."<br>**RU**: "Не удалось отменить заказ." |
| 68 | Profile update error alert | Hardcoded | `alert(err.message \|\| 'Failed to update profile.');` | `profile.updateFailed` | **EN**: "Failed to update profile."<br>**TK**: "Profili täzelemek başartmady."<br>**RU**: "Не удалось обновить профиль." |
| 78 | Status pill: PENDING | Hardcoded | `Pending` | `orders.statuses.PENDING` | Uses existing `orders.statuses.PENDING` |
| 84 | Status pill: PROCESSING | Hardcoded | `Processing` | `orders.statuses.PROCESSING` | Uses existing `orders.statuses.PROCESSING` |
| 90 | Status pill: SHIPPED | Hardcoded | `Dispatched` | `orders.statuses.SHIPPED` | Uses existing `orders.statuses.SHIPPED` |
| 96 | Status pill: DELIVERED | Hardcoded | `Delivered` | `orders.statuses.DELIVERED` | Uses existing `orders.statuses.DELIVERED` |
| 102 | Status pill: CANCELLED | Hardcoded | `Cancelled` | `orders.statuses.CANCELLED` | Uses existing `orders.statuses.CANCELLED` |
| 125 | User greeting fallback | Hardcoded | `'Customer'` | `common.customer` | Uses proposed `common.customer` |
| 188 | Empty orders CTA | Hardcoded | `Explore Collection` | `cart.startShopping` | Uses existing `cart.startShopping` |
| 228 | Total amount label | Hardcoded | `Total Amount:` | `orders.totalAmount` | Uses existing `orders.totalAmount` |
| 240 | Cancel Order button | Hardcoded | `Cancel Order` | `orders.cancelOrder` | **EN**: "Cancel Order"<br>**TK**: "Sargydy ýatyr"<br>**RU**: "Отменить заказ" |
| 247 | Track Details button | Hardcoded | `Track Details` | `orders.trackDetails` | **EN**: "Track Details"<br>**TK**: "Ýagdaýyny yzarla"<br>**RU**: "Детали заказа" |
| 331 | Modal title | Hardcoded | `Confirm Order Cancellation` | `orders.confirmCancelTitle` | **EN**: "Confirm Order Cancellation"<br>**TK**: "Sargydy ýatyrmagy tassyklaň"<br>**RU**: "Подтверждение отмены заказа" |
| 333-339 | Modal message | Hardcoded | `Are you sure you want to cancel order ...? Reserved watch inventory will be returned to store stock immediately.` | `orders.confirmCancelMessage` | **EN**: "Are you sure you want to cancel order {ref}? Reserved watch inventory will be returned to store stock immediately."<br>**TK**: "{ref} belgili sargydy ýatyrmak isleýändigiňize ynanýarsyňyzmy? Ammardaky sagatlar yzyna gaýtarylar."<br>**RU**: "Вы уверены, что хотите отменить заказ {ref}? Зарезервированный товар сразу вернется на склад." |
| 352 | Modal confirm button | Hardcoded | `Yes, Cancel Order` | `orders.confirmCancelButton` | **EN**: "Yes, Cancel Order"<br>**TK**: "Hawa, sargydy ýatyr"<br>**RU**: "Да, отменить заказ" |

---

### 2.14. Authentication Pages (`LoginPage.tsx` & `RegisterPage.tsx`)

#### `LoginPage.tsx`:
| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 46 | Subtitle | Hardcoded | `Timeless Elegance & Precision Timepieces in Turkmenistan` | `auth.loginSubtitle` | **EN**: "Timeless Elegance & Precision Timepieces in Turkmenistan"<br>**TK**: "Türkmenistanda wagtyň dowamynda öçmejek gözellik we anyklyk"<br>**RU**: "Неподвластная времени элегантность и точность в Туркменистане" |
| 106 | Demo credentials header | Hardcoded | `Demo Test Credentials` | `auth.demoCredentials` | **EN**: "Demo Test Credentials"<br>**TK**: "Barlag ulanyjy maglumatlary"<br>**RU**: "Тестовые учетные данные" |
| 114 | Fill customer button | Hardcoded | `Fill Customer` | `auth.fillCustomer` | **EN**: "Fill Customer"<br>**TK**: "Müşderi hökmünde doldur"<br>**RU**: "Заполнить Покупатель" |
| 121 | Fill admin button | Hardcoded | `Fill Admin` | `auth.fillAdmin` | **EN**: "Fill Admin"<br>**TK**: "Admin hökmünde doldur"<br>**RU**: "Заполнить Администратор" |

#### `RegisterPage.tsx`:
| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 47 | Client password validation | Hardcoded | `'Password must contain uppercase, lowercase, and numeric characters.'` | `errors.passwordComplexity` | **EN**: "Password must contain uppercase, lowercase, and numeric characters."<br>**TK**: "Açarsözde baş harp, setir harp we san bolmalydyr."<br>**RU**: "Пароль должен содержать заглавные, строчные буквы и цифры." |
| 79 | Subtitle | Hardcoded | `Join Sagat for Exclusive Horological Access in Turkmenistan` | `auth.registerSubtitle` | **EN**: "Join Sagat for Exclusive Horological Access in Turkmenistan"<br>**TK**: "Türkmenistanda aýratyn sagat mümkinçilikleri üçin Sagat-a goşulyň"<br>**RU**: "Присоединяйтесь к Sagat для эксклюзивного доступа к миру часов" |
| 98 | Full name input placeholder | Hardcoded | `placeholder="Aman Myradow"` | `checkout.fullNamePlaceholder` | Uses existing `checkout.fullNamePlaceholder` |
| 157 | Password requirement placeholder | Hardcoded | `placeholder="Min 8 chars, 1 uppercase, 1 number"` | `auth.passwordRequirementsPlaceholder` | **EN**: "Min 8 chars, 1 uppercase, 1 number"<br>**TK**: "Iň az 8 belgi, 1 baş harp, 1 san"<br>**RU**: "Мин. 8 символов, 1 заглавная, 1 цифра" |

---

### 2.15. Header Component (`src/client/components/Header.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Action / Key |
|---|---|---|---|---|
| 52-54 | Announcement Banner Bar | Hardcoded | `Ashgabat, Turkmenistan` | **R1 Required Action**: Completely remove the top banner bar container and text. |
| 60-71 | Logo icon container & Subtitle | Hardcoded | Clock icon `<Clock .../>` & `Turkmenistan` | **R1 Required Action**: Update brand logo to render solely the plain text wordmark `"SAGAT"`, eliminating the clock icon container and `"TURKMENISTAN"` subtitle. |
| 126 | Cart button aria-label | Hardcoded | `aria-label="Open Cart"` | Use `aria-label={t('nav.cart')}` |
| 147 | User name fallback | Hardcoded | `'Customer'` | Use `t('common.customer')` |
| 214 | Mobile hamburger aria-label | Hardcoded | `aria-label="Toggle Navigation Menu"` | Use `aria-label={t('nav.menu') || 'Menu'}` |

---

### 2.16. Footer Component (`src/client/components/Footer.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key / Action | Proposed Translations (EN / TK / RU) |
|---|---|---|---|---|---|
| 20 | Pillar 1 Heading | Hardcoded | `100% Certified Authentic` | `footer.pillarAuthenticTitle` | **EN**: "100% Certified Authentic"<br>**TK**: "100% kepillendirilen hakykylyk"<br>**RU**: "100% подлинность с гарантией" |
| 21 | Pillar 1 Description | Hardcoded | `Original Swiss & Japanese timepieces with factory certificates` | `footer.pillarAuthenticDesc` | **EN**: "Original Swiss & Japanese timepieces with factory certificates"<br>**TK**: "Zawod güwänamalary bolan original Şweýsar we Ýapon sagatlary"<br>**RU**: "Оригинальные швейцарские и японские часы с заводскими сертификатами" |
| 30 | Pillar 2 Heading | Hardcoded | `Nationwide Delivery` | `footer.pillarDeliveryTitle` | **EN**: "Nationwide Delivery"<br>**TK**: "Ýurt boýunça eltip bermek"<br>**RU**: "Доставка по всей стране" |
| 31 | Pillar 2 Description | Hardcoded | `Insured door-to-door courier service across all Turkmenistan velayats` | `footer.pillarDeliveryDesc` | **EN**: "Insured door-to-door courier service across all Turkmenistan velayats"<br>**TK**: "Türkmenistanyň ähli welaýatlaryna gapyňyza çenli ätiýaçlandyrylan kurýer hyzmaty"<br>**RU**: "Застрахованная курьерская доставка до двери во все велаяты Туркменистана" |
| 40 | Pillar 3 Heading | Hardcoded | `Official Warranty` | `footer.pillarWarrantyTitle` | **EN**: "Official Warranty"<br>**TK**: "Resmi kepillik"<br>**RU**: "Официальная гарантия" |
| 41 | Pillar 3 Description | Hardcoded | `Up to 5 years comprehensive manufacturer warranty coverage` | `footer.pillarWarrantyDesc` | **EN**: "Up to 5 years comprehensive manufacturer warranty coverage"<br>**TK**: "Öndürijiden 5 ýyla çenli doly kepillik kepillendirmesi"<br>**RU**: "Комплексная гарантия от производителя сроком до 5 лет" |
| 55-60 | Logo clock container | Hardcoded | `<Clock .../>` icon container | **R1 Required Action**: Render solely plain text `"SAGAT"`. | *N/A (Visual cleanup)* |
| 62-64 | Boutique description | Hardcoded | `Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors.` | `footer.boutiqueDescription` | **EN**: "Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors."<br>**TK**: "Türkmenistanyň lýuks, sport we klassik sagatlar boýunça baş mekany. Talap ediji kolleksionerler üçin abraýly sagatlar."<br>**RU**: "Главный бутик роскошных, спортивных и классических часов в Туркменистане для ценителей точного времени." |
| 66 | Brand slogan | Fixed Turkmen | `Wagtyň dowamynda öçmejek gözellik` | `common.tagline` | Should link to `t('common.tagline')` so it dynamically reflects active locale |
| 107 | Column 3 Title | Hardcoded | `Customer Care` | `footer.customerCare` | **EN**: "Customer Care"<br>**TK**: "Müşderi hyzmaty"<br>**RU**: "Клиентский сервис" |
| 127 | Track Order link | Hardcoded | `Track Order` | `footer.trackOrder` | **EN**: "Track Order"<br>**TK**: "Sargydy yzarla"<br>**RU**: "Отследить заказ" |
| 136 | Column 4 Title | Hardcoded | `Boutique Location` | `footer.boutiqueLocation` | **EN**: "Boutique Location"<br>**TK**: "Butigiň ýerleşýän ýeri"<br>**RU**: "Наш бутик" |
| 141 | Address | Fixed Turkmen | `10 ýyl Abadançylyk şaýoly, Aşgabat, Türkmenistan` | `footer.address` | **EN**: "10 ýyl Abadançylyk Avenue, Ashgabat, Turkmenistan"<br>**TK**: "10 ýyl Abadançylyk şaýoly, Aşgabat, Türkmenistan"<br>**RU**: "Проспект 10 йыл Абаданчылык, Ашхабад, Туркменистан" |
| 154-156 | Currency Notice Box | Hardcoded | `Currency Notice: All prices and transactions on Sagat are denominated strictly in Turkmenistani Manat (TMT).` | **R4 Required Action**: Completely remove bordered currency notice box. | *N/A (Removal)* |
| 162 | Copyright text | Hardcoded | `© ... Sagat Watch Boutique. All rights reserved.` | `footer.copyright` | **EN**: "© {year} Sagat Watch Boutique. All rights reserved."<br>**TK**: "© {year} Sagat Watch Boutique. Ähli hukuklar goralan."<br>**RU**: "© {year} Sagat Watch Boutique. Все права защищены." |
| 164-167 | Bottom-right platform note | Hardcoded | `TMT Currency Denominated • Trilingual Platform (TK / RU / EN)` | **R4 Required Action**: Completely remove bottom-right currency / platform line. | *N/A (Removal)* |

---

### 2.17. Language Switcher (`src/client/components/LanguageSwitcher.tsx`)

| Line | UI Element / Code Snippet | Current Status | Hardcoded English String | Proposed Key / Fix |
|---|---|---|---|---|
| 56 | Dropdown button aria-label | Hardcoded | `aria-label="Select Language"` | Use `aria-label={t('nav.language')}` |

---

## 3. Analysis of Components Bypassing Active Language Context

During our audit, several components were found to bypass the active language context or fail to trigger dynamic updates:

1. **Watch Categories on Cards & PDP**:
   - In `ProductDetailPage.tsx:194`, `{watch.category}` is rendered as raw uppercase English strings (e.g. `LUXURY`, `SPORTS`, `DRESS`, `DAILY`). The dictionary already contains localized terms in `catalog.categories.*`. It should be rendered as `t(`catalog.categories.${watch.category}`)`.
   - In `CatalogPage.tsx:154`, the breadcrumb renders raw `activeFilters.category.toLowerCase()`.
2. **Review Rating Breakdown**:
   - In `ReviewList.tsx:73`, `{stars} stars` is hardcoded in English instead of using `t('reviews.stars', { count: stars })`.
3. **Specs Table Defaults & Labels**:
   - In `SpecsTable.tsx:25`, if `caseMaterial` is missing it defaults to `'Stainless Steel'`.
   - In `SpecsTable.tsx:58`, default function is `'Timekeeping'`.
   - In `SpecsTable.tsx:62`, warranty text is template-interpolated with `'Years Official Guarantee'` in English instead of using `formatWarranty()` or `t('product.officialGuarantee')`.
4. **Order Confirmation & Profile Status Pills**:
   - In `OrderConfirmationPage.tsx:56-59` and `ProfilePage.tsx:78-102`, status labels ('Pending', 'Processing', 'Dispatched', 'Delivered', 'Cancelled') are hardcoded strings inside switch statements or step arrays instead of referencing `orders.statuses.*`.
5. **Footer Motto**:
   - In `Footer.tsx:66`, the motto `"Wagtyň dowamynda öçmejek gözellik"` is hardcoded in Turkmen only and does not change when the user switches to Russian or English. It should use `t('common.tagline')`.
6. **Date and Currency Localizations**:
   - `formatDate` and `formatDateTime` in `src/client/utils/formatters.ts` properly accept `locale` and use `Intl.DateTimeFormat` with `'tk-TM'`, `'ru-RU'`, and `'en-US'`. All call sites (`ProfilePage.tsx:210`, `ReviewList.tsx:118`) already pass `locale` from `useI18n()`.
   - `formatTMT` correctly formats Turkmenistani Manat with currency symbol `TMT`.

---

## 4. Translation Key Architecture & Parity Requirements

To fulfill Requirement R3 and maintain 100% dictionary key parity across `en.json`, `tk.json`, and `ru.json`, the following keys and namespaces are proposed.

### 4.1. Proposed Additions Summary by Namespace

| Namespace | New Keys Count | Description |
|---|---|---|
| `common` | 6 | `previous`, `next`, `explore`, `added`, `customer`, `qty` |
| `home` | 24 | Brand origins/tags, category descriptions, metrics (R2), curated section titles |
| `catalog` | 4 | `activeFilters`, `minDiameter`, `maxDiameter`, `filterOptions` |
| `product` | 17 | Not found dialog, specs group headers, assurance items, discount pill, vault allocation, more from brand |
| `cart` | 7 | Free shipping progress/unlocked, unit price, full cart button, cart assurance items |
| `checkout` | 9 | Validation messages, stock conflict titles, delivery notes placeholder, payment descriptions, security assurance |
| `orders` | 10 | Status tracker labels, cancellation alert/modal texts, print receipt, items count |
| `reviews` | 4 | Verified collector, sign-in prompt, duplicate review message, review count template |
| `wishlist` | 6 | Empty state texts, saved count, continue browsing, move to cart |
| `auth` | 4 | Login/register subtitles, demo credentials labels, password complexity error |
| `footer` | 9 | Pillars titles and descriptions, boutique info, customer care, track order, copyright |

Total new translation keys required across all dictionaries: **~100 keys**.

---

### 4.2. Concrete Dictionary Additions (JSON Specifications)

Below are the exact JSON structures to merge into `en.json`, `tk.json`, and `ru.json`:

#### `common` namespace additions:
```json
// en.json
"common": {
  "previous": "Previous",
  "next": "Next",
  "explore": "Explore",
  "added": "Added",
  "customer": "Customer",
  "qty": "Qty: {count}"
}

// tk.json
"common": {
  "previous": "Öňki",
  "next": "Indiki",
  "explore": "Göz aýlaň",
  "added": "Goşuldy",
  "customer": "Müşderi",
  "qty": "Sany: {count}"
}

// ru.json
"common": {
  "previous": "Назад",
  "next": "Вперед",
  "explore": "Подробнее",
  "added": "Добавлено",
  "customer": "Покупатель",
  "qty": "Кол-во: {count}"
}
```

#### `home` namespace additions (supporting R2 & R3):
```json
// en.json
"home": {
  "boutiqueBadge": "Turkmenistan's Premier Horological Boutique",
  "curatedSelection": "Curated Selection",
  "archetypes": "Horological Archetypes",
  "collectionsByPurpose": "Collections by Purpose",
  "maisonsOfDistinction": "Maisons of Distinction",
  "curatedWatchmakers": "Curated Watchmakers",
  "metrics": {
    "authentic": "Authentic Swiss & JP",
    "pricing": "Direct Pricing",
    "regions": "5 Velayats",
    "delivery": "Free Door Delivery"
  },
  "categories": {
    "luxuryDesc": "Haute Horlogerie, precious metals, and intricate mechanical complications.",
    "sportsDesc": "300m water resistance, chronographs, tachymeter bezels, and rugged durability.",
    "dressDesc": "Ultra-thin profiles, guilloché dials, alligator straps, and understated grace.",
    "dailyDesc": "Dependable quartz and automatic timepieces crafted for day-to-day precision."
  },
  "brands": {
    "origins": {
      "geneva": "Geneva, Switzerland",
      "bienne": "Bienne, Switzerland",
      "leBrassus": "Le Brassus, Switzerland",
      "paris": "Paris, France",
      "leLocle": "Le Locle, Switzerland",
      "tokyo": "Tokyo, Japan"
    },
    "tags": {
      "heritage": "Exquisite Heritage",
      "spaceOcean": "Space & Ocean Legend",
      "genevaSeal": "Geneva Seal Craft",
      "avantGarde": "Avant-Garde Icons",
      "geometry": "Timeless Geometry",
      "innovators": "Innovators by Tradition",
      "precision": "Precision Innovation",
      "solar": "Tough Solar Engineering"
    }
  }
}

// tk.json
"home": {
  "boutiqueBadge": "Türkmenistanyň baş sagat butigi",
  "curatedSelection": "Saýlanan ýygyndy",
  "archetypes": "Sagat arhetipleri",
  "collectionsByPurpose": "Maksadyna görä ýygyndylar",
  "maisonsOfDistinction": "Meşhur sagat öýleri",
  "curatedWatchmakers": "Saýlanan sagat ussalary",
  "metrics": {
    "authentic": "Hakyky Şweýsar we Ýapon",
    "pricing": "Göni bahalar",
    "regions": "5 Welaýat",
    "delivery": "Gapa mugt eltip bermek"
  },
  "categories": {
    "luxuryDesc": "Ýokary sagat sungaty, gymmatbaha metallar we çylşyrymly mehanizmler.",
    "sportsDesc": "300m suwa çydamlylyk, hronograflar, tahimetr bezelleri we berk durnuklylyk.",
    "dressDesc": "Ýuka korpuslar, giloşe siferblatlar, krokodil deri remenler we asyllylyk.",
    "dailyDesc": "Gündelik anyklyk üçin döredilen ygtybarly kwars we awtomatik sagatlar."
  },
  "brands": {
    "origins": {
      "geneva": "Ženewa, Şweýsariýa",
      "bienne": "Binn, Şweýsariýa",
      "leBrassus": "Le-Brassýus, Şweýsariýa",
      "paris": "Pariž, Fransiýa",
      "leLocle": "Le-Lokl, Şweýsariýa",
      "tokyo": "Tokio, Ýaponiýa"
    },
    "tags": {
      "heritage": "Ýokary derejeli miras",
      "spaceOcean": "Älem we umman rowaýaty",
      "genevaSeal": "Ženewa möhürli ussatlyk",
      "avantGarde": "Awangard nusgalary",
      "geometry": "Wagtdan üstün geometriýa",
      "innovators": "Däp boýunça täzelikçiler",
      "precision": "Anyk täzeçillik",
      "solar": "Berk Solar inženerligi"
    }
  }
}

// ru.json
"home": {
  "boutiqueBadge": "Главный часовой бутик Туркменистана",
  "curatedSelection": "Избранная подборка",
  "archetypes": "Часовые архетипы",
  "collectionsByPurpose": "Коллекции по назначению",
  "maisonsOfDistinction": "Именитые часовые дома",
  "curatedWatchmakers": "Избранные мануфактуры",
  "metrics": {
    "authentic": "Оригинал Швейцария и Япония",
    "pricing": "Прямые цены",
    "regions": "5 Велаятов",
    "delivery": "Бесплатная доставка до двери"
  },
  "categories": {
    "luxuryDesc": "Высокое часовое искусство, драгоценные металлы и сложные усложнения.",
    "sportsDesc": "Водозащита 300м, хронографы, тахиметрические безели и прочность.",
    "dressDesc": "Ультратонкие корпуса, гильошированные циферблаты и сдержанная грация.",
    "dailyDesc": "Надежные кварцевые и автоматические часы для ежедневной точности."
  },
  "brands": {
    "origins": {
      "geneva": "Женева, Швейцария",
      "bienne": "Бьен, Швейцария",
      "leBrassus": "Ле-Брассю, Швейцария",
      "paris": "Париж, Франция",
      "leLocle": "Ле-Локль, Швейцария",
      "tokyo": "Токио, Япония"
    },
    "tags": {
      "heritage": "Изысканное наследие",
      "spaceOcean": "Легенда космоса и океана",
      "genevaSeal": "Печать женевского клейма",
      "avantGarde": "Авангардные иконы",
      "geometry": "Внеземная геометрия",
      "innovators": "Новаторы по традиции",
      "precision": "Инновационная точность",
      "solar": "Надежные солнечные технологии"
    }
  }
}
```

#### `product` & `specs` additions:
```json
// en.json
"product": {
  "notFoundTitle": "Watch Not Found",
  "notFoundDescription": "The requested horological piece may have been moved or is no longer listed in our vault.",
  "returnToCatalog": "Return to Catalog",
  "saveDiscount": "Save {percent}%",
  "availability": "Availability:",
  "inVault": "({count} timepieces in vault)",
  "highDemandNotice": "High demand model. Vault allocation is strictly limited.",
  "assuranceAuthentic": "100% Authentic Certificate",
  "assuranceDelivery": "Insured Courier Delivery",
  "assuranceWarranty": "{years} Years Guarantee",
  "moreFromBrand": "More from {brand} →",
  "specsGroupMovement": "Movement & Caliber",
  "specsGroupCase": "Case & Dimensions",
  "specsGroupDial": "Dial & Crystal",
  "specsGroupStrap": "Strap & Clasp",
  "specsGroupPerformance": "Performance & Functions",
  "stainlessSteel": "Stainless Steel",
  "timekeeping": "Timekeeping",
  "officialGuarantee": "{years} Years Official Guarantee",
  "wishlistToggleAria": "Wishlist toggle"
}

// tk.json
"product": {
  "notFoundTitle": "Sagat tapylmady",
  "notFoundDescription": "Gözlenýän sagat başga ýere geçirilen ýa-da ammarymyzda ýok bolmagy mümkin.",
  "returnToCatalog": "Kataloga dolan",
  "saveDiscount": "{percent}% tygşytlaň",
  "availability": "Ammarda:",
  "inVault": "(ammarda {count} sagat bar)",
  "highDemandNotice": "Ýokary islegli model. Ammar paýy çäklidir.",
  "assuranceAuthentic": "100% hakykylyk güwänamasy",
  "assuranceDelivery": "Ätiýaçlandyrylan kurýer eltip bermesi",
  "assuranceWarranty": "{years} ýyl kepillik",
  "moreFromBrand": "{brand} markasyndan has köp →",
  "specsGroupMovement": "Mehanizm we kalibr",
  "specsGroupCase": "Korpus we ölçegler",
  "specsGroupDial": "Siferblat we aýna",
  "specsGroupStrap": "Remen we bagjyk",
  "specsGroupPerformance": "Aýratynlyklar we funksiýalar",
  "stainlessSteel": "Poslamaýan polat",
  "timekeeping": "Wagt ölçeýiş",
  "officialGuarantee": "{years} ýyl resmi kepillik",
  "wishlistToggleAria": "Halananlara goşmak/aýyrmak"
}

// ru.json
"product": {
  "notFoundTitle": "Часы не найдены",
  "notFoundDescription": "Запрошенные часы перемещены или отсутствуют в нашем каталоге.",
  "returnToCatalog": "Вернуться в каталог",
  "saveDiscount": "Скидка {percent}%",
  "availability": "Наличие:",
  "inVault": "(в наличии: {count} шт.)",
  "highDemandNotice": "Популярная модель. Количество экземпляров строго ограничено.",
  "assuranceAuthentic": "100% сертификат подлинности",
  "assuranceDelivery": "Застрахованная курьерская доставка",
  "assuranceWarranty": "{years} года гарантии",
  "moreFromBrand": "Больше от {brand} →",
  "specsGroupMovement": "Механизм и калибр",
  "specsGroupCase": "Корпус и размеры",
  "specsGroupDial": "Циферблат и стекло",
  "specsGroupStrap": "Ремешок и застежка",
  "specsGroupPerformance": "Характеристики и функции",
  "stainlessSteel": "Нержавеющая сталь",
  "timekeeping": "Базовая индикация времени",
  "officialGuarantee": "{years} года официальной гарантии",
  "wishlistToggleAria": "Переключить избранное"
}
```

#### `wishlist` namespace (new namespace or extended):
```json
// en.json
"wishlist": {
  "emptyTitle": "Your Saved Wishlist",
  "emptySubtitle": "You haven't added any timepieces to your favorites list yet. Discover our master horology collection.",
  "savedCount": "{count} saved timepiece(s) in your collection",
  "continueBrowsing": "Continue Browsing →",
  "moveToCart": "Move to Cart",
  "removeFromFavorites": "Remove from favorites"
}

// tk.json
"wishlist": {
  "emptyTitle": "Halanan sagatlaryňyz",
  "emptySubtitle": "Siz entek hiç bir sagady halananlara goşmadyňyz. Sagatlar ýygyndymyza göz aýlaň.",
  "savedCount": "Kolleksiýaňyzda {count} sany halanan sagat bar",
  "continueBrowsing": "Gözlegi dowam et →",
  "moveToCart": "Sebede geçir",
  "removeFromFavorites": "Halananlardan aýyr"
}

// ru.json
"wishlist": {
  "emptyTitle": "Список избранного",
  "emptySubtitle": "Вы еще не добавили ни одной модели в избранное. Ознакомьтесь с нашей коллекцией.",
  "savedCount": "Сохранено моделей в коллекции: {count}",
  "continueBrowsing": "Продолжить просмотр →",
  "moveToCart": "В корзину",
  "removeFromFavorites": "Удалить из избранного"
}
```

#### `footer` namespace (new namespace for R4):
```json
// en.json
"footer": {
  "pillarAuthenticTitle": "100% Certified Authentic",
  "pillarAuthenticDesc": "Original Swiss & Japanese timepieces with factory certificates",
  "pillarDeliveryTitle": "Nationwide Delivery",
  "pillarDeliveryDesc": "Insured door-to-door courier service across all Turkmenistan velayats",
  "pillarWarrantyTitle": "Official Warranty",
  "pillarWarrantyDesc": "Up to 5 years comprehensive manufacturer warranty coverage",
  "boutiqueDescription": "Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors.",
  "customerCare": "Customer Care",
  "trackOrder": "Track Order",
  "boutiqueLocation": "Boutique Location",
  "address": "10 ýyl Abadançylyk Avenue, Ashgabat, Turkmenistan",
  "copyright": "© {year} Sagat Watch Boutique. All rights reserved."
}

// tk.json
"footer": {
  "pillarAuthenticTitle": "100% kepillendirilen hakykylyk",
  "pillarAuthenticDesc": "Zawod güwänamalary bolan original Şweýsar we Ýapon sagatlary",
  "pillarDeliveryTitle": "Ýurt boýunça eltip bermek",
  "pillarDeliveryDesc": "Türkmenistanyň ähli welaýatlaryna gapyňyza çenli ätiýaçlandyrylan kurýer hyzmaty",
  "pillarWarrantyTitle": "Resmi kepillik",
  "pillarWarrantyDesc": "Öndürijiden 5 ýyla çenli doly kepillik kepillendirmesi",
  "boutiqueDescription": "Türkmenistanyň lýuks, sport we klassik sagatlar boýunça baş mekany. Talap ediji kolleksionerler üçin abraýly sagatlar.",
  "customerCare": "Müşderi hyzmaty",
  "trackOrder": "Sargydy yzarla",
  "boutiqueLocation": "Butigiň ýerleşýän ýeri",
  "address": "10 ýyl Abadançylyk şaýoly, Aşgabat, Türkmenistan",
  "copyright": "© {year} Sagat Watch Boutique. Ähli hukuklar goralan."
}

// ru.json
"footer": {
  "pillarAuthenticTitle": "100% подлинность с гарантией",
  "pillarAuthenticDesc": "Оригинальные швейцарские и японские часы с заводскими сертификатами",
  "pillarDeliveryTitle": "Доставка по всей стране",
  "pillarDeliveryDesc": "Застрахованная курьерская доставка до двери во все велаяты Туркменистана",
  "pillarWarrantyTitle": "Официальная гарантия",
  "pillarWarrantyDesc": "Комплексная гарантия от производителя сроком до 5 лет",
  "boutiqueDescription": "Главный бутик роскошных, спортивных и классических часов в Туркменистане для ценителей точного времени.",
  "customerCare": "Клиентский сервис",
  "trackOrder": "Отследить заказ",
  "boutiqueLocation": "Наш бутик",
  "address": "Проспект 10 йыл Абаданчылык, Ашхабад, Туркменистан",
  "copyright": "© {year} Sagat Watch Boutique. Все права защищены."
}
```

---

## 5. Architectural Quality Checklist for the Implementer

1. **Exact Parity Validation**:
   - Run `npx vitest run tests/unit/i18n.test.ts` and `tests/unit/challenger-m3-verification.test.ts` immediately after dictionary modifications. Key count must match 100% across all 3 files.
2. **Template Variables Interpolation**:
   - Ensure variable names (e.g. `{count}`, `{percent}`, `{year}`, `{brand}`, `{ref}`, `{amount}`) are identical in all 3 language templates. The test suite contains regex matching that fails if variable names differ between translations.
3. **No Direct String Concatenation**:
   - Avoid code like `{t('cart.freeShipping')} across Turkmenistan unlocked!`. Instead, use a single translated key with interpolation: `{t('cart.freeShippingUnlocked')}`.
4. **Header and Footer Cleanup Alignment**:
   - Ensure Header announcement bar is removed, Header/Footer logos become clean plain-text "SAGAT", Currency Notice box is eliminated, and bottom-right platform string is removed concurrently with the translation updates.
