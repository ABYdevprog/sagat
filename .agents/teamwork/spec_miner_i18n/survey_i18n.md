# Sagat Watch Boutique — In-Depth i18n Architecture & Test Verification Survey

**Author**: Spec Miner (Explorer 3)  
**Date**: 2026-10-29  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_i18n\`  
**Project Root**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat`  

---

## 1. Executive Summary & Authoritative Specification Sources

This technical survey reports on the trilingual localization architecture, translation dictionary parity, core i18n mechanisms, and test/verification tooling of the **Sagat** luxury horology platform.

The authoritative requirements stem from:
1. **`ORIGINAL_REQUEST.md`**: Clean removal of header announcement banner and footer currency box/tags; brand wordmark "SAGAT" without clock icon; hero metrics localization and secondary CTA removal; complete trilingual localization across all storefront pages without hardcoded English fallbacks; 100% translation key parity across Turkmen (`tk.json`), Russian (`ru.json`), and English (`en.json`).
2. **`PROJECT.md` & `TEST_INFRA.md`**: Specification contracts for Feature 3 (Trilingual Localization Dictionaries), Feature 24 (Storefront Layout & Header), and Tier 1–4 test suite boundaries.
3. **Existing Source Implementation & Test Harness**: `src/shared/i18n/`, `src/client/context/I18nContext.tsx`, `src/client/components/LanguageSwitcher.tsx`, `tests/unit/i18n.test.ts`, `tests/unit/catalog-diversity-i18n-challenge.test.ts`, `tests/unit/challenger-m3-verification.test.ts`, and `tests/e2e/tier1-catalog-localization.test.ts`.

---

## 2. Translation Dictionaries Analysis (`src/shared/i18n/`)

### 2.1 File Location, Encoding, and File Sizes
The translation dictionaries reside in `src/shared/i18n/`:
- `en.json`: 10,658 bytes (UTF-8)
- `tk.json`: 11,312 bytes (UTF-8)
- `ru.json`: 15,062 bytes (UTF-8)

*Size Rationale*: Russian Cyrillic characters require 2 bytes per code point in UTF-8 and Russian horological phrasing is typically longer. Turkmen includes extended Latin characters (`ä`, `ň`, `ö`, `ş`, `ü`, `ý`, `ž`), while English uses single-byte ASCII.

### 2.2 Key Structure & Naming Conventions
- **Nesting Depth**: 
  - Level 2 keys (203 leaf keys): `namespace.keyName` (e.g. `common.appName`, `home.heroTitle`, `auth.signInTitle`).
  - Level 3 keys (44 leaf keys): `namespace.subGroup.keyName` (e.g. `catalog.movements.AUTOMATIC`, `catalog.straps.STEEL`, `catalog.crystals.SAPPHIRE`, `checkout.payments.cod`).
- **Total Leaf Keys**: Exactly **247** leaf keys in each dictionary.
- **Top-Level Namespaces (13 total)**:
  1. `common` (23 keys): App name, search, buttons, statuses, currency, pagination.
  2. `nav` (16 keys): Navigation categories, links, login/logout.
  3. `home` (4 keys): Hero title, subtitle, shopNow, featuredCollection.
  4. `catalog` (26 keys): Filter titles, sorting labels, nested movements/straps/crystals.
  5. `product` (34 keys): PDP specifications, caliber, case, dial, warranty, cart buttons.
  6. `cart` (17 keys): Cart title, empty state, shipping progress, totals, checkout CTA.
  7. `checkout` (18 keys): Delivery details, form fields, payments, order summary.
  8. `orders` (9 keys): Order reference, date, total, status, empty order message.
  9. `reviews` (18 keys): Review list, matrix, star counts, review form fields.
  10. `admin` (19 keys): Admin dashboard, analytics, metrics, inventory actions.
  11. `auth` (13 keys): Sign in/up titles, fields, login validation strings.
  12. `profile` (5 keys): Title, personal info, order history, addresses, update success.
  13. `errors` (10 keys): Form validation errors, 401, 403, 404, generic error messages.

### 2.3 Exact Key Parity Comparison
Empirical automated key comparison across `en.json`, `tk.json`, and `ru.json`:
- Keys in EN but missing in TK: **0**
- Keys in TK but missing in EN: **0**
- Keys in EN but missing in RU: **0**
- Keys in RU but missing in EN: **0**
- **Parity Status**: Current base dictionaries maintain **100% key parity** across all 247 keys.

### 2.4 Variable Interpolation Mechanics
Interpolation uses single-brace `{variable}` syntax parsed by `interpolate()` in `I18nContext.tsx`:
- `common.lowStock`: `Only {count} left!` / `Diňe {count} sany galdy!` / `Осталось всего {count} шт.!`
- `common.itemsCount`: `{count} watches found` / `{count} sagat tapyldy` / `Найдено {count} моделей часов`
- `common.page`: `Page {page} of {totalPages}` / `Sahypa {page} / {totalPages}` / `Страница {page} из {totalPages}`
- `cart.stockLimitReached`: `Maximum available inventory reached ({count} items)` / `Ammardaky elýeterli iň ýokary mukdardan geçip bolmaýar ({count} sany)` / `Превышено максимальное доступное количество ({count} шт.)`
- `reviews.basedOnReviews`: `Based on {count} reviews` / `{count} syn esasynda` / `На основе {count} отзывов`
- `reviews.stars`: `{count} Stars` / `{count} Ýyldyz` / `{count} Звезд`

---

## 3. Discrepancy & Missing Key Analysis for Storefront Requirements

While the base 247 keys match across languages, **many UI components currently render hardcoded English strings** that violate requirements R1–R4. The dictionaries lack corresponding keys for these UI elements.

To achieve 100% trilingual localization without English fallbacks, the following dictionary extensions must be implemented symmetrically across `tk.json`, `ru.json`, and `en.json`:

### 3.1 Required Additions by Component & Namespace

| Target Component | Required Key Path | English (`en.json`) | Turkmen (`tk.json`) | Russian (`ru.json`) | Context / Requirement |
|---|---|---|---|---|---|
| `HomePage.tsx` | `home.boutiqueBadge` | "Turkmenistan's Premier Horological Boutique" | "Türkmenistanyň esasy sagat butigi" | "Главный часовой бутик Туркменистана" | Hero top badge |
| `HomePage.tsx` | `home.metrics.authenticTitle` | "100%" | "100%" | "100%" | Hero quick metric 1 title (R2) |
| `HomePage.tsx` | `home.metrics.authenticSub` | "Authentic Swiss & JP" | "Hakyky Şweýsar we Ýapon" | "Подлинные Швейцария и Япония" | Hero quick metric 1 sub (R2) |
| `HomePage.tsx` | `home.metrics.pricingTitle` | "TMT" | "TMT" | "TMT" | Hero quick metric 2 title (R2) |
| `HomePage.tsx` | `home.metrics.pricingSub` | "Direct Pricing" | "Göni bahalar" | "Прямые цены" | Hero quick metric 2 sub (R2) |
| `HomePage.tsx` | `home.metrics.deliveryTitle` | "5 Velayats" | "5 welaýat" | "5 велаятов" | Hero quick metric 3 title (R2) |
| `HomePage.tsx` | `home.metrics.deliverySub` | "Free Door Delivery" | "Gapa mugt gowşurmak" | "Бесплатная доставка до двери" | Hero quick metric 3 sub (R2) |
| `HomePage.tsx` | `home.curatedSelection` | "Curated Selection" | "Saýlanan kolleksiýa" | "Избранная коллекция" | Featured section badge |
| `HomePage.tsx` | `home.categoryArchetypes` | "Horological Archetypes" | "Sagatçylyk kysymlary" | "Часовые архетипы" | Category section subtitle |
| `HomePage.tsx` | `home.categoryTitle` | "Collections by Purpose" | "Maksady boýunça kolleksiýalar" | "Коллекции по назначению" | Category section title |
| `HomePage.tsx` | `home.categoryLuxuryDesc` | "Haute Horlogerie, precious metals, and intricate mechanical complications." | "Ýokary sagatçylyk sungaty, gymmatbaha metallar we çylşyrymly mehanizmler." | "Высокое часовое искусство, драгоценные металлы и сложные механизмы." | Category LUXURY card |
| `HomePage.tsx` | `home.categorySportsDesc` | "300m water resistance, chronographs, tachymeter bezels, and rugged durability." | "300m suw geçirmeýänlik, hronograflar, tahimetr bezelleri we berk çydamlylyk." | "Водонепроницаемость 300м, хронографы, тахиметрические безели и прочность." | Category SPORTS card |
| `HomePage.tsx` | `home.categoryDressDesc` | "Ultra-thin profiles, guilloché dials, alligator straps, and understated grace." | "Ýuka korpuslar, gioşe siferblatlary, krokodil gaýyşlary we nepislik." | "Ультратонкие корпуса, гильошированные циферблаты и сдержанное изящество." | Category DRESS card |
| `HomePage.tsx` | `home.categoryDailyDesc` | "Dependable quartz and automatic timepieces crafted for day-to-day precision." | "Gündelik takyklyk üçin niýetlenen ygtybarly kwars we mehaniki sagatlar." | "Надежные кварцевые и автоматические часы для ежедневной точности." | Category DAILY card |
| `HomePage.tsx` | `home.explore` | "Explore" | "Göz aýlaň" | "Смотреть" | Category card button |
| `HomePage.tsx` | `home.brandsSubtitle` | "Maisons of Distinction" | "Meşhur sagat öýleri" | "Выдающиеся мануфактуры" | Brands section badge |
| `HomePage.tsx` | `home.brandsTitle` | "Curated Watchmakers" | "Saýlanan sagat ussalary" | "Избранные бренды" | Brands section title |
| `Footer.tsx` | `footer.authenticTitle` | "100% Certified Authentic" | "100% kepillendirilen hakykylyk" | "100% подлинность" | Footer Pillar 1 (R4) |
| `Footer.tsx` | `footer.authenticDesc` | "Original Swiss & Japanese timepieces with factory certificates" | "Zawod şahadatnamaly original Şweýsar we Ýapon sagatlary" | "Оригинальные швейцарские и японские часы с сертификатами" | Footer Pillar 1 (R4) |
| `Footer.tsx` | `footer.deliveryTitle` | "Nationwide Delivery" | "Ýurt boýunça eltip bermek" | "Доставка по всей стране" | Footer Pillar 2 (R4) |
| `Footer.tsx` | `footer.deliveryDesc` | "Insured door-to-door courier service across all Turkmenistan velayats" | "Türkmenistanyň ähli welaýatlaryna ätiýaçlandyrylan kurýer hyzmaty" | "Застрахованная курьерская доставка во все велаяты Туркменистана" | Footer Pillar 2 (R4) |
| `Footer.tsx` | `footer.warrantyTitle` | "Official Warranty" | "Resmi kepillik" | "Официальная гарантия" | Footer Pillar 3 (R4) |
| `Footer.tsx` | `footer.warrantyDesc` | "Up to 5 years comprehensive manufacturer warranty coverage" | "5 ýyla çenli öndürijiniň doly kepilligi" | "До 5 лет полной заводской гарантии от производителя" | Footer Pillar 3 (R4) |
| `Footer.tsx` | `footer.brandDesc` | "Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors." | "Türkmenistanda lýuks, sport we nusgawy sagatlaryň esasy mekany. Kolleksionerler üçin abraýly sagatlar." | "Главный бутик Туркменистана для ценителей люксовых, спортивных и классических часов." | Footer Brand column (R4) |
| `Footer.tsx` | `footer.motto` | "Timeless beauty through the passage of time" | "Wagtyň dowamynda öçmejek gözellik" | "Вечная красота сквозь время" | Footer Motto (R4) |
| `Footer.tsx` | `footer.customerCare` | "Customer Care" | "Müşderi hyzmaty" | "Поддержка клиентов" | Footer Column 3 (R4) |
| `Footer.tsx` | `footer.trackOrder` | "Track Order" | "Sargydy yzarlamak" | "Отследить заказ" | Footer Column 3 link |
| `Footer.tsx` | `footer.boutiqueLocation` | "Boutique Location" | "Butigiň salgysy" | "Адрес бутика" | Footer Column 4 (R4) |
| `Footer.tsx` | `footer.copyright` | "© {year} Sagat Watch Boutique. All rights reserved." | "© {year} Sagat Watch Boutique. Ähli hukuklar goralan." | "© {year} Часовой бутик Sagat. Все права защищены." | Footer copyright bar (R4) |
| `CatalogPage.tsx` | `catalog.activeFilters` | "Active filters:" | "Işjeň süzgüçler:" | "Активные фильтры:" | Filter chips prefix |
| `CatalogPage.tsx` | `catalog.inStockOnly` | "In Stock Only" | "Diňe ammardakylar" | "Только в наличии" | Filter chip |
| `CatalogPage.tsx` | `common.previous` | "Previous" | "Öňki" | "Назад" | Pagination button |
| `CatalogPage.tsx` | `common.next` | "Next" | "Indiki" | "Вперед" | Pagination button |
| `ProductDetailPage.tsx` | `product.notFound` | "Watch Not Found" | "Sagat tapylmady" | "Часы не найдены" | PDP 404 header |
| `ProductDetailPage.tsx` | `product.notFoundDesc` | "The requested horological piece may have been moved or is no longer listed in our vault." | "Gözlenýän sagat başga ýere geçirilen bolmagy ýa-da ammarymyzda gutaran bolmagy mümkin." | "Запрошенная модель перемещена или отсутствует в хранилище." | PDP 404 message |
| `ProductDetailPage.tsx` | `product.returnToCatalog` | "Return to Catalog" | "Kataloga dolanmak" | "Вернуться в каталог" | PDP 404 button |
| `ProductDetailPage.tsx` | `product.availability` | "Availability:" | "Elýeterlilik:" | "Наличие:" | PDP stock block |
| `ProductDetailPage.tsx` | `product.timepiecesInVault` | "{count} timepieces in vault" | "Ammarda {count} sagat bar" | "{count} шт. в хранилище" | PDP in-stock detail |
| `ProductDetailPage.tsx` | `product.highDemand` | "High demand model. Vault allocation is strictly limited." | "Ýokary islegli model. Ammardaky mukdary çäkli." | "Модель повышенного спроса. Количество строго ограничено." | PDP low-stock note |
| `ProductDetailPage.tsx` | `product.savePercent` | "Save {percent}%" | "{percent}% tygşytlaň" | "Скидка {percent}%" | PDP discount badge |
| `ProductDetailPage.tsx` | `product.authenticCertificate` | "100% Authentic Certificate" | "100% hakykylyk şahadatnamasy" | "100% сертификат подлинности" | PDP assurance 1 |
| `ProductDetailPage.tsx` | `product.courierDelivery` | "Insured Courier Delivery" | "Ätiýaçlandyrylan kurýer eltip bermesi" | "Застрахованная курьерская доставка" | PDP assurance 2 |
| `ProductDetailPage.tsx` | `product.warrantyGuarantee` | "{years} Years Guarantee" | "{years} ýyl kepillik" | "Гарантия {years} года" | PDP assurance 3 |
| `ProductDetailPage.tsx` | `product.moreFromBrand` | "More from {brand}" | "{brand} beýleki modelleri" | "Другие модели {brand}" | PDP brand link |
| `SpecsTable.tsx` | `product.specGroups.movement` | "Movement & Caliber" | "Mehanizm we kalibr" | "Механизм и калибр" | Specs group 1 |
| `SpecsTable.tsx` | `product.specGroups.case` | "Case & Dimensions" | "Korpus we ölçegler" | "Корпус и размеры" | Specs group 2 |
| `SpecsTable.tsx` | `product.specGroups.dial` | "Dial & Crystal" | "Siferblat we aýna" | "Циферблат и стекло" | Specs group 3 |
| `SpecsTable.tsx` | `product.specGroups.strap` | "Strap & Clasp" | "Gaýyş we gulplama" | "Ремешок и застежка" | Specs group 4 |
| `SpecsTable.tsx` | `product.specGroups.functions` | "Performance & Functions" | "Aýratynlyklar we funksiýalar" | "Функции и характеристики" | Specs group 5 |
| `SpecsTable.tsx` | `product.officialGuarantee` | "{years} Years Official Guarantee" | "{years} ýyl resmi kepillik" | "{years} лет официальной гарантии" | Specs warranty format |
| `ReviewList.tsx` | `reviews.starsCount` | "{stars} stars" | "{stars} ýyldyz" | "{stars} звезд" | Star distribution row |
| `ReviewList.tsx` | `reviews.verifiedCollector` | "Verified Collector" | "Barlanylan kolleksioner" | "Проверенный покупатель" | Fallback reviewer name |
| `ReviewForm.tsx` | `reviews.signInPrompt` | "Please sign in to share your impressions and verified ownership rating of this timepiece." | "Bu sagat barada öz täsirleriňizi we synyňyzy paýlaşmak üçin ulgama giriň." | "Пожалуйста, войдите в систему, чтобы оставить отзыв об этой модели." | Guest review prompt |
| `ReviewForm.tsx` | `reviews.alreadySubmitted` | "You have already submitted a review for this watch." | "Siz bu sagat üçin eýýäm syn ýazdyňyz." | "Вы уже оставили отзыв на эту модель часов." | Duplicate review 409 |
| `CartPage.tsx` | `cart.freeShippingUnlocked` | "Free shipping across Turkmenistan unlocked!" | "Türkmenistan boýunça mugt eltip bermek açyldy!" | "Бесплатная доставка по Туркменистану активирована!" | Cart banner success |
| `CartPage.tsx` | `cart.addMoreForFreeDelivery` | "Add {amount} more to get free delivery" | "Mugt eltip bermek üçin ýene-de {amount} goşuň" | "Добавьте еще {amount} для бесплатной доставки" | Cart banner progress |
| `CartPage.tsx` | `cart.unitPrice` | "Unit Price:" | "Birlik bahasy:" | "Цена за шт.:" | Cart item unit price |
| `CartPage.tsx` | `cart.timepiecesAssurance` | "Original Swiss & Japanese Timepieces with Certificate" | "Şahadatnamaly original Şweýsar we Ýapon sagatlary" | "Оригинальные швейцарские и японские часы с сертификатом" | Cart sidebar assurance 1 |
| `CartPage.tsx` | `cart.doorDeliveryAssurance` | "Insured Door-to-Door Courier Delivery in Turkmenistan" | "Türkmenistanda gapa çenli ätiýaçlandyrylan kurýer eltip bermesi" | "Застрахованная доставка до двери по Туркменистану" | Cart sidebar assurance 2 |
| `CheckoutPage.tsx` | `checkout.inventoryConflict` | "Inventory Conflict (409)" | "Ammar gapma-garşylygy (409)" | "Конфликт складских запасов (409)" | Checkout 409 banner |
| `CheckoutPage.tsx` | `checkout.updateCart` | "Update Cart" | "Sebedi täzeläň" | "Обновить корзину" | Checkout 409 action |
| `CheckoutPage.tsx` | `checkout.deliveryNotesPlaceholder` | "Gate code, convenient delivery hour, landmark..." | "Derweze kody, amatly wagt, golaýdaky bellenilýän ýer..." | "Код домофона, удобное время, ориентир..." | Checkout notes input |
| `CheckoutPage.tsx` | `checkout.codHelp` | "Pay in Turkmenistani Manat cash upon parcel arrival and inspection." | "Sowgat gowşurylanda barlap, nagt Türkmen manadynda töläň." | "Оплата наличными в туркменских манатах при получении и осмотре." | Checkout COD description |
| `CheckoutPage.tsx` | `checkout.cardHelp` | "Our courier will bring an Altyn Asyr bank card wireless POS terminal." | "Kurýerimiz Altyn Asyr bank kartlary üçin simsiz POS terminaly getirer." | "Курьер доставит беспроводной терминал для оплаты картой Алтын Асыр." | Checkout Card description |
| `CheckoutPage.tsx` | `checkout.safeGuaranteed` | "Safe & Guaranteed Authentic Timepieces" | "Ygtybarly we kepillendirilen hakyky sagatlar" | "Безопасная покупка и гарантия подлинности" | Checkout badge |
| `OrderConfirmationPage.tsx` | `orders.confirmed` | "Order Confirmed" | "Sargyt tassyklandy" | "Заказ подтвержден" | Tracker step 1 |
| `OrderConfirmationPage.tsx` | `orders.processing` | "Processing & Assembly" | "Işlenýär we taýýarlanylýar" | "Обработка и комплектация" | Tracker step 2 |
| `OrderConfirmationPage.tsx` | `orders.dispatched` | "Dispatched for Delivery" | "Eltip bermäge ugradyldy" | "Передано в доставку" | Tracker step 3 |
| `OrderConfirmationPage.tsx` | `orders.delivered` | "Successfully Delivered" | "Üstünlikli gowşuryldy" | "Успешно доставлено" | Tracker step 4 |
| `OrderConfirmationPage.tsx` | `orders.cancelledNotice` | "This order has been cancelled. Reserved watch stock was returned to inventory." | "Bu sargyt ýatyryldy. Ätiýaçlandyrylan sagatlar ammara gaýtaryldy." | "Этот заказ отменен. Зарезервированный товар возвращен на склад." | Cancelled order alert |
| `OrderConfirmationPage.tsx` | `orders.deliveryAndRecipient` | "Delivery & Recipient" | "Eltip bermek we alyjy" | "Доставка и получатель" | Confirmation section 1 |
| `OrderConfirmationPage.tsx` | `orders.financialSummary` | "Financial Summary" | "Maliýe jemlemesi" | "Финансовый итог" | Confirmation section 2 |
| `OrderConfirmationPage.tsx` | `orders.itemsInOrder` | "Items in this Order ({count})" | "Bu sargytda jemi ({count}) sagat" | "Товары в этом заказе ({count})" | Ordered items header |
| `OrderConfirmationPage.tsx` | `orders.continueShopping` | "Continue Shopping" | "Söwdany dowam etdirmek" | "Продолжить покупки" | Button CTA |
| `OrderConfirmationPage.tsx` | `orders.printReceipt` | "Print Receipt" | "Kwitansiýany çap etmek" | "Печать квитанции" | Button CTA |
| `WishlistPage.tsx` | `wishlist.title` | "Your Saved Wishlist" | "Halanlarym sanawy" | "Список избранного" | Wishlist header |
| `WishlistPage.tsx` | `wishlist.emptySubtitle` | "You haven't added any timepieces to your favorites list yet. Discover our master horology collection." | "Häzirlikçe halan sagatlaryňyzy goşmadyňyz. Biziň sagat kolleksiýamyz bilen tanyşyň." | "Вы еще не добавили ни одной модели в избранное. Откройте для себя нашу коллекцию." | Wishlist empty state |
| `WishlistPage.tsx` | `wishlist.timepiecesCount` | "{count} saved timepieces in your collection" | "Kolleksiýaňyzda {count} sany halanan sagat" | "В вашей коллекции сохранено моделей: {count}" | Wishlist count badge |
| `WishlistPage.tsx` | `wishlist.moveToCart` | "Move to Cart" | "Sebede geçirmek" | "В корзину" | Wishlist button |
| `ProfilePage.tsx` | `profile.exploreCollection` | "Explore Collection" | "Kolleksiýa bilen tanyşyň" | "Перейти в каталог" | Profile empty orders button |
| `ProfilePage.tsx` | `profile.cancelOrder` | "Cancel Order" | "Sargydy ýatyr" | "Отменить заказ" | Order card action |
| `ProfilePage.tsx` | `profile.trackDetails` | "Track Details" | "Jikme-jik yzarla" | "Подробнее о заказе" | Order card action |
| `ProfilePage.tsx` | `profile.cancelModalTitle` | "Confirm Order Cancellation" | "Sargydy ýatyrmagy tassyklaň" | "Подтверждение отмены заказа" | Modal title |
| `ProfilePage.tsx` | `profile.cancelModalPrompt` | "Are you sure you want to cancel order {orderRef}? Reserved watch inventory will be returned to store stock immediately." | "{orderRef} belgili sargydy hakykatdan-da ýatyrmak isleýärsiňizmi? Ammar mukdary derrew dikeldiler." | "Вы уверены, что хотите отменить заказ {orderRef}? Зарезервированные часы немедленно вернутся на склад." | Modal prompt |
| `ProfilePage.tsx` | `profile.yesCancelOrder` | "Yes, Cancel Order" | "Hawa, sargydy ýatyr" | "Да, отменить заказ" | Modal confirm button |
| `LoginPage.tsx` | `auth.loginSubtitle` | "Timeless Elegance & Precision Timepieces in Turkmenistan" | "Türkmenistanda ebedi gözellik we takyk sagatlar" | "Неподвластная времени элегантность и точность в Туркменистане" | Login subtitle |
| `LoginPage.tsx` | `auth.demoCredentials` | "Demo Test Credentials" | "Synag üçin demo maglumatlar" | "Тестовые демо-аккаунты" | Demo buttons heading |
| `LoginPage.tsx` | `auth.fillCustomer` | "Fill Customer" | "Müşderi maglumatlary" | "Заполнить Покупатель" | Demo button |
| `LoginPage.tsx` | `auth.fillAdmin` | "Fill Admin" | "Admin maglumatlary" | "Заполнить Администратор" | Demo button |
| `RegisterPage.tsx` | `auth.registerSubtitle` | "Join Sagat for Exclusive Horological Access in Turkmenistan" | "Türkmenistanda aýratyn sagatçylyk dünýäsine Sagat bilen goşulyň" | "Присоединяйтесь к Sagat для эксклюзивного доступа к миру часов" | Register subtitle |
| `RegisterPage.tsx` | `auth.passwordRequirements` | "Min 8 chars, 1 uppercase, 1 number" | "Iň az 8 simwol, 1 baş harp, 1 san" | "Мин. 8 символов, 1 заглавная, 1 цифра" | Password placeholder |
| `WatchCard.tsx` | `product.added` | "Added" | "Goşuldy" | "Добавлено" | Quick cart feedback |

---

## 4. i18n Core Mechanism Probing (`src/client/context/I18nContext.tsx`)

### 4.1 Interface Contract
```typescript
export type TranslationVariables = Record<string, string | number>;

export interface I18nContextType {
  locale: SupportedLocale;
  setLocale: (newLocale: SupportedLocale) => void;
  t: (keyPath: string, variables?: TranslationVariables) => string;
  locales: typeof LOCALE_METADATA;
  currentLocaleMeta: (typeof LOCALE_METADATA)[SupportedLocale];
}
```

### 4.2 Supported Locales, Defaults, and Metadata
- Defined in `src/shared/constants.ts`:
  - `SUPPORTED_LOCALES: readonly SupportedLocale[] = ['tk', 'ru', 'en'] as const;`
  - `DEFAULT_LOCALE: SupportedLocale = 'tk';` (Turkmen is authoritative default)
  - `FALLBACK_LOCALE: SupportedLocale = 'en';` (English is authoritative fallback)
- Metadata:
  - `tk`: `{ nativeName: 'Türkmençe', englishName: 'Turkmen', flag: '🇹🇲' }`
  - `ru`: `{ nativeName: 'Русский', englishName: 'Russian', flag: '🇷🇺' }`
  - `en`: `{ nativeName: 'English', englishName: 'English', flag: '🇬🇧' }`

### 4.3 Key Resolution & Fallback Behavior
The resolution follows a strict 3-tier fallback ladder in `resolveKey` / `t`:
1. **Tier 1 (Active Locale)**: Attempts to look up the key inside `DICTIONARIES[locale]`. Key paths with dots are traversed object-by-object.
2. **Tier 2 (Fallback Locale)**: If resolved value is strictly `null` and active locale is not `en`, attempts lookup in `DICTIONARIES['en']`.
3. **Tier 3 (KeyPath Literal)**: If still `null`, falls back to the literal string `keyPath` itself (e.g. `'footer.copyright'`).
4. **Interpolation**: Variables `{var}` in the resolved template string are replaced with matching string/number values from `variables`.

### 4.4 Locale Persistence & Synchronization
- **Initialization**:
  1. Checks `initialLocale` prop (if passed to `I18nProvider`).
  2. If browser environment (`typeof window !== 'undefined'`), checks `localStorage.getItem('sagat_locale')`.
  3. If stored locale is invalid or missing, defaults to `'tk'`.
- **Side Effects**:
  - Whenever `locale` changes, `useEffect` executes:
    `localStorage.setItem('sagat_locale', locale);`
    `document.documentElement.lang = locale;`
  - This guarantees accessibility and browser language tags reflect current choice dynamically.

### 4.5 Language Switcher Component (`src/client/components/LanguageSwitcher.tsx`)
- Supports two visual variants:
  1. `variant="dropdown"` (Default): Used in `Header.tsx`. Displays current language flag and code with a chevron, opens a floating dropdown menu showing native names (`Türkmençe`, `Русский`, `English`), active selection checkmark, and closes on outside click via document mousedown listener.
  2. `variant="pills"`: Displays inline pill buttons for `'tk'`, `'ru'`, `'en'` with active gold highlight.
- Re-exported via `src/client/components/layout/LanguageSwitcher.tsx`.

---

## 5. Verification & Test Infrastructure Probe

### 5.1 `package.json` Scripts
| Script | Command | Purpose | Observed Run Result |
|---|---|---|---|
| `lint` | `tsc --noEmit` | TypeScript compiler check without emitting output files | **PASSED (0 errors)** |
| `build` | `tsc -p tsconfig.server.json && vite build` | Type-checks server, compiles Vite client bundle into `dist/client/` | **PASSED (built in 11.77s)** |
| `build:server` | `tsc -p tsconfig.server.json` | Type-checks and builds Express backend | Available |
| `build:client` | `vite build` | Builds Vite frontend | Available |
| `test` | `vitest run tests/unit` | Runs unit test suite | **PASSED (75/75 tests)** |
| `test:unit` | `vitest run tests/unit` | Explicit unit test runner | **PASSED (75/75 tests)** |
| `test:e2e` | `vitest run tests/e2e` | Runs E2E integration tests (Tiers 1-4) | Available |
| `test:all` | `vitest run` | Runs complete test suite across all directories | **PASSED (315/315 tests across 18 files)** |
| `test:coverage` | `vitest run tests/unit tests/integration --coverage` | Calculates V8 coverage | Threshold >= 70% |

### 5.2 Test Runner Configuration (`vitest.config.ts`)
- **Global Setup**: `tests/e2e/global-setup.ts` boots the SQLite database schema and seed data, and spins up an ephemeral HTTP server on port 5000 if not already listening.
- **Sequential Execution**: `fileParallelism: false` ensures zero port or database file lock collisions across test suites.
- **Coverage Provider**: `@vitest/coverage-v8` with strict thresholds:
  - `lines: 70`, `functions: 70`, `branches: 70`, `statements: 70`.

### 5.3 Automated Translation Parity Test Inventory
The project already features 4 distinct automated parity test layers:

1. **`tests/unit/i18n.test.ts`**:
   - Asserts `expect(tkKeys).toEqual(enKeys)` and `expect(ruKeys).toEqual(enKeys)`.
   - Asserts all 11 required namespaces are present.
   - Asserts non-empty strings for all leaf keys.

2. **`tests/unit/catalog-diversity-i18n-challenge.test.ts`**:
   - Asserts zero duplicate keys in raw JSON files.
   - Asserts 100% key parity between English, Turkmen, and Russian.
   - Asserts zero empty or whitespace strings.
   - Asserts exact variable interpolation parity across all languages (`extractVars` regex).

3. **`tests/unit/challenger-m3-verification.test.ts`**:
   - Asserts `I18nContext` resolves all leaf keys for `tk`, `ru`, and `en` without returning the raw keyPath fallback.
   - Asserts dictionary contains >= 238 keys.
   - Verifies variable interpolation and fallback ladder.

4. **`tests/e2e/tier1-catalog-localization.test.ts`**:
   - Asserts all 11 namespaces exist.
   - Asserts 100% key parity between English, Turkmen, and Russian.
   - Asserts zero raw placeholder keys (`{{key}}`, `MISSING_KEY`, etc.).

---

## 6. Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | i18n Dictionaries | Trilingual Localization Dictionaries | Synchronized JSON translation stores in `src/shared/i18n/{tk,ru,en}.json` | Language code (`tk`, `ru`, `en`) | JSON object tree with 13 namespaces & 247 keys | Test fails if key sets diverge | `src/shared/i18n/`, `tests/unit/i18n.test.ts` |
| 2 | i18n Core | Dot-notation Key Resolution (`resolveKey`) | Hierarchical property lookup supporting arbitrary object depth | Nested path string (e.g. `'catalog.movements.AUTOMATIC'`) | Leaf string or `null` | Returns `null` if any key in path is absent | `src/client/context/I18nContext.tsx` |
| 3 | i18n Core | Variable Interpolation (`interpolate`) | Replaces `{varName}` template tokens with variable map values | Template string and key-value record | Interpolated string | Retains `{varName}` if key is missing in variables | `src/client/context/I18nContext.tsx` |
| 4 | i18n Core | Locale State & Persistence | Initializes locale from localStorage or default, syncs to `document.documentElement.lang` | Initial locale or localStorage `'sagat_locale'` | Reactive locale state and updated HTML attribute | Defaults to `'tk'` if uninitialized | `src/client/context/I18nContext.tsx` |
| 5 | i18n Core | 3-Tier Fallback Ladder | Tiered fallback: Active locale -> Fallback locale (`en`) -> Raw key path | Key path string and active locale | Translated string or key path | Returns key path if translation missing in both active and fallback | `src/client/context/I18nContext.tsx` |
| 6 | i18n UI | Dropdown Language Switcher | Interactive language menu in header with native names, flags, and click-outside dismissal | User click on language item | Calls `setLocale(loc)`, closes dropdown | Ignores invalid locales | `src/client/components/LanguageSwitcher.tsx` |
| 7 | i18n UI | Inline Pills Language Switcher | Segmented pill button switcher variant for compact layouts | User click on pill | Calls `setLocale(loc)` | None | `src/client/components/LanguageSwitcher.tsx` |
| 8 | Currency | TMT Currency Formatter | Standards-compliant monetary formatting with comma separators and ` TMT` suffix | Number, null, undefined, optional forceDecimals flag | Formatted string (e.g. `"175,000 TMT"`, `"480.50 TMT"`) | Returns `"0 TMT"` or `"0.00 TMT"` on null/NaN | `src/shared/constants.ts`, `src/client/utils/formatters.ts` |
| 9 | Verification | Static Type-check Script (`npm run lint`) | Verifies TypeScript type correctness across all client and server code | Project source files | Exit code 0 on success | Exit code 1 with TS diagnostics | `package.json` |
| 10 | Verification | Full Build Script (`npm run build`) | Executes `tsc -p tsconfig.server.json && vite build` | Server and client source code | `dist/` bundle artifacts | Exit code 1 on compilation or bundle failure | `package.json` |
| 11 | Verification | All Test Runner (`npm run test:all`) | Executes complete Vitest suite across unit, integration, and e2e tests | Test files matching `tests/**/*.{test,spec}.ts` | Test results report (315 tests) | Non-zero exit code if any test fails | `package.json`, `vitest.config.ts` |
| 12 | Verification | Automated Parity Test Suites | 4 automated test suites validating dictionary key parity and zero placeholder leakage | `src/shared/i18n/*.json` | Assertion status | Test assertion fails if keys differ between any two languages | `tests/unit/i18n.test.ts`, `catalog-diversity-i18n-challenge.test.ts` |

---

## 7. Edge Cases

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | Key Resolution | Non-existent key `'completely.unknown.key.path'` | Returns literal string `'completely.unknown.key.path'` without throwing error |
| 2 | Variable Interpolation | Missing variable in call: `t('common.page', { page: 1 })` | Resolves string with unparsed token: `"Page 1 of {totalPages}"` |
| 3 | Variable Interpolation | Special characters / numbers in vars: `{ count: 0 }` | Correctly renders `"0"` instead of falsy empty string |
| 4 | Fallback Resolution | Key present in `en.json` but missing in `tk.json` (simulated) | Falls back cleanly to English string when locale is `'tk'` |
| 5 | Language Switcher | Mouse click outside open dropdown menu | Closes dropdown menu via global `mousedown` event listener |
| 6 | Locale Persistence | Stored locale in localStorage contains invalid value `'fr'` | Reverts to `DEFAULT_LOCALE` (`'tk'`) safely |
| 7 | Monetary Formatting | Floating-point noise: `formatTMT(0.1 + 0.2)` | Formats cleanly as `"0.30 TMT"` via `Math.round(val * 100) / 100` |
| 8 | Monetary Formatting | `formatTMT(null)` or `formatTMT(undefined)` | Returns `"0 TMT"` safely without throwing |
| 9 | Parity Verification | One key added to `en.json` without updating `tk.json` or `ru.json` | `tests/unit/i18n.test.ts`, `catalog-diversity-i18n-challenge.test.ts`, and `tier1-catalog-localization.test.ts` fail immediately |
| 10 | Concurrent Vitest Execution | Multiple tests accessing SQLite database or server port | Mitigated by `fileParallelism: false` in `vitest.config.ts` |

---

## 8. Implementation Recommendations for Refactoring Agents

When the implementation agents begin modifying the codebase according to `ORIGINAL_REQUEST.md`:
1. **Never edit `en.json` in isolation**: Every new translation key added to `en.json` must be simultaneously added to `tk.json` and `ru.json` with identical naming, nesting, and variable tokens.
2. **Never change dictionary structure without updating tests**: Keep required namespaces intact (`common`, `nav`, `home`, `catalog`, `product`, `cart`, `checkout`, `orders`, `reviews`, `admin`, `auth`, `errors`, `profile`).
3. **Run `npm run test:unit` after dictionary updates**: The unit tests verify dictionary key equality in milliseconds (<100ms) without needing to run the full 35-second E2E suite.
4. **Clean up layout components safely**:
   - In `Header.tsx`: Remove announcement banner `div` on lines 52-54. Remove clock container and "TURKMENISTAN" subtitle from brand logo on lines 61-71, leaving plain wordmark `<span className="font-serif text-2xl font-black tracking-widest text-white ...">SAGAT</span>`.
   - In `Footer.tsx`: Remove currency notice `div` on lines 154-156. Remove bottom-right text line on lines 163-167. Remove clock container from brand logo on lines 55-57, leaving plain wordmark "SAGAT". Localize pillars and columns using new dictionary keys.
   - In `HomePage.tsx`: Remove secondary button on lines 110-114. Remove hardcoded English sentence on line 97. Localize metrics on lines 117-130.
