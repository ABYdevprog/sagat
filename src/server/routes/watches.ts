// src/server/routes/watches.ts
import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection';

export const watchesRouter = Router();

/**
 * Normalizes a raw database row into a structured Watch DTO.
 */
export function formatWatchRow(row: any): any {
  if (!row) return null;

  let functions: string[] = [];
  try {
    functions = typeof row.functions === 'string' ? JSON.parse(row.functions) : Array.isArray(row.functions) ? row.functions : [];
  } catch {
    functions = [];
  }

  let imageUrls: string[] = [];
  try {
    imageUrls = typeof row.imageUrls === 'string' ? JSON.parse(row.imageUrls) : Array.isArray(row.imageUrls) ? row.imageUrls : [];
  } catch {
    imageUrls = [];
  }

  const priceTMT = Number(row.priceTMT) || 0;
  const originalPriceTMT = row.originalPriceTMT !== null && row.originalPriceTMT !== undefined ? Number(row.originalPriceTMT) : undefined;
  const stockCount = Number(row.stockCount ?? row.stock ?? 0);
  const averageRating = Number(row.averageRating) || 0;
  const reviewCount = Number(row.reviewCount) || 0;
  const caseDiameter = Number(row.caseDiameter) || 0;
  const caseThickness = Number(row.caseThickness) || 0;
  const lugWidth = Number(row.lugWidth) || 0;
  const waterResistanceATM = Number(row.waterResistanceATM) || 0;
  const waterResistanceMeters = Number(row.waterResistanceMeters) || 0;
  const warrantyYears = Number(row.warrantyYears) || 2;

  return {
    id: row.id,
    brand: row.brand,
    modelName: row.modelName,
    referenceNumber: row.referenceNumber,
    category: row.category,
    gender: row.gender || 'UNISEX',
    movement: row.movement,
    caliber: row.caliber,
    powerReserve: row.powerReserve,
    caseMaterial: row.caseMaterial,
    caseDiameter,
    caseThickness,
    lugWidth,
    lugToLug: row.lugToLug ? Number(row.lugToLug) : undefined,
    waterResistanceATM,
    waterResistanceMeters,
    dialColor: row.dialColor,
    crystalType: row.crystalType,
    caseback: row.caseback,
    bezelType: row.bezelType,
    strapMaterial: row.strapMaterial,
    strapColor: row.strapColor,
    claspType: row.claspType,
    functions,
    warrantyYears,
    countryOfOrigin: row.countryOfOrigin,
    priceTMT,
    originalPriceTMT,
    stockCount,
    isFeatured: Boolean(row.isFeatured),
    descriptionEn: row.descriptionEn || '',
    descriptionTk: row.descriptionTk || '',
    descriptionRu: row.descriptionRu || '',
    thumbnailUrl: row.thumbnailUrl || (imageUrls[0] || ''),
    imageUrls: imageUrls.length > 0 ? imageUrls : row.thumbnailUrl ? [row.thumbnailUrl] : [],
    averageRating,
    reviewCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    // Cross-compatibility aliases
    sku: row.referenceNumber,
    model: row.modelName,
    stock: stockCount,
    caseDiameterMm: caseDiameter,
    mainImage: row.thumbnailUrl || (imageUrls[0] || ''),
    images: imageUrls,
    isAvailable: stockCount > 0,
  };
}

/**
 * Computes dynamic facets matching the given filter query.
 */
function computeFacets(whereClause: string, params: any[], db: any) {
  const facetSql = `
    SELECT
      movement,
      brand,
      category,
      strapMaterial,
      priceTMT,
      caseDiameter
    FROM watches
    ${whereClause}
  `;

  const rows: any[] = db.prepare(facetSql).all(...params);

  const movements: Record<string, number> = {};
  const brands: Record<string, number> = {};
  const categories: Record<string, number> = {};
  const strapMaterials: Record<string, number> = {};

  let minPrice = Infinity;
  let maxPrice = 0;
  let minDiameter = Infinity;
  let maxDiameter = 0;

  for (const r of rows) {
    if (r.movement) movements[r.movement] = (movements[r.movement] || 0) + 1;
    if (r.brand) brands[r.brand] = (brands[r.brand] || 0) + 1;
    if (r.category) categories[r.category] = (categories[r.category] || 0) + 1;
    if (r.strapMaterial) strapMaterials[r.strapMaterial] = (strapMaterials[r.strapMaterial] || 0) + 1;

    const p = Number(r.priceTMT) || 0;
    if (p < minPrice) minPrice = p;
    if (p > maxPrice) maxPrice = p;

    const d = Number(r.caseDiameter) || 0;
    if (d < minDiameter) minDiameter = d;
    if (d > maxDiameter) maxDiameter = d;
  }

  const finalMinPrice = minPrice === Infinity ? 0 : minPrice;
  const finalMaxPrice = maxPrice;
  const finalMinDia = minDiameter === Infinity ? 0 : minDiameter;
  const finalMaxDia = maxDiameter;

  return {
    movements,
    brands,
    categories,
    strapMaterials,
    straps: strapMaterials,
    priceRange: {
      minPriceTMT: finalMinPrice,
      maxPriceTMT: finalMaxPrice,
      min: finalMinPrice,
      max: finalMaxPrice,
    },
    caseDiameterRange: {
      min: finalMinDia,
      max: finalMaxDia,
    },
  };
}

// -----------------------------------------------------------------------------
// GET /api/watches/facets
// -----------------------------------------------------------------------------
watchesRouter.get('/facets', (req: Request, res: Response): void => {
  const db = getDb();
  const { category, movement, brand, strapMaterial } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  if (category && typeof category === 'string') {
    conditions.push('UPPER(category) = UPPER(?)');
    params.push(category);
  }
  if (movement && typeof movement === 'string') {
    conditions.push('UPPER(movement) = UPPER(?)');
    params.push(movement);
  }
  if (brand && typeof brand === 'string') {
    conditions.push('LOWER(brand) = LOWER(?)');
    params.push(brand);
  }
  if (strapMaterial && typeof strapMaterial === 'string') {
    conditions.push('UPPER(strapMaterial) = UPPER(?)');
    params.push(strapMaterial);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const facets = computeFacets(whereClause, params, db);

  res.status(200).json(facets);
});

// -----------------------------------------------------------------------------
// GET /api/watches
// -----------------------------------------------------------------------------
watchesRouter.get('/', (req: Request, res: Response): void => {
  const db = getDb();

  const {
    movement,
    movementType,
    minDiameter,
    caseDiameterMin,
    maxDiameter,
    caseDiameterMax,
    minWaterResistanceATM,
    waterResistanceMin,
    strapMaterial,
    brand,
    category,
    minPrice,
    priceMin,
    maxPrice,
    priceMax,
    inStock,
    inStockOnly,
    search,
    sort,
    sortBy,
    page: qPage,
    limit: qLimit,
  } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  // Movement filter
  const resolvedMovement = movement || movementType;
  if (resolvedMovement && typeof resolvedMovement === 'string') {
    conditions.push('UPPER(movement) = UPPER(?)');
    params.push(resolvedMovement);
  }

  // Case diameter min/max
  const resolvedMinDia = minDiameter ?? caseDiameterMin;
  if (resolvedMinDia !== undefined && resolvedMinDia !== '') {
    conditions.push('caseDiameter >= ?');
    params.push(Number(resolvedMinDia));
  }

  const resolvedMaxDia = maxDiameter ?? caseDiameterMax;
  if (resolvedMaxDia !== undefined && resolvedMaxDia !== '') {
    conditions.push('caseDiameter <= ?');
    params.push(Number(resolvedMaxDia));
  }

  // Water resistance min ATM
  const resolvedMinWR = minWaterResistanceATM ?? waterResistanceMin;
  if (resolvedMinWR !== undefined && resolvedMinWR !== '') {
    conditions.push('waterResistanceATM >= ?');
    params.push(Number(resolvedMinWR));
  }

  // Strap material
  if (strapMaterial && typeof strapMaterial === 'string') {
    conditions.push('UPPER(strapMaterial) = UPPER(?)');
    params.push(strapMaterial);
  }

  // Brand
  if (brand && typeof brand === 'string') {
    conditions.push('LOWER(brand) = LOWER(?)');
    params.push(brand);
  }

  // Category
  if (category && typeof category === 'string') {
    conditions.push('UPPER(category) = UPPER(?)');
    params.push(category);
  }

  // Price range
  const resolvedMinPrice = minPrice ?? priceMin;
  if (resolvedMinPrice !== undefined && resolvedMinPrice !== '') {
    conditions.push('priceTMT >= ?');
    params.push(Number(resolvedMinPrice));
  }

  const resolvedMaxPrice = maxPrice ?? priceMax;
  if (resolvedMaxPrice !== undefined && resolvedMaxPrice !== '') {
    conditions.push('priceTMT <= ?');
    params.push(Number(resolvedMaxPrice));
  }

  // In-stock availability
  const resolvedInStock = String(inStock ?? inStockOnly ?? '');
  if (resolvedInStock === 'true' || resolvedInStock === '1') {
    conditions.push('stockCount > 0');
  }

  // Keyword Search
  if (search && typeof search === 'string' && search.trim().length > 0) {
    const s = `%${search.trim().toLowerCase()}%`;
    conditions.push(`(
      LOWER(brand) LIKE ? OR
      LOWER(modelName) LIKE ? OR
      LOWER(referenceNumber) LIKE ? OR
      LOWER(descriptionEn) LIKE ? OR
      LOWER(descriptionTk) LIKE ? OR
      LOWER(descriptionRu) LIKE ?
    )`);
    params.push(s, s, s, s, s, s);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  // Sorting
  const sortParam = (sortBy || sort) as string;
  let orderSql = 'ORDER BY rowid ASC';
  if (sortParam === 'price_asc') {
    orderSql = 'ORDER BY priceTMT ASC, rowid ASC';
  } else if (sortParam === 'price_desc') {
    orderSql = 'ORDER BY priceTMT DESC, rowid ASC';
  } else if (sortParam === 'rating') {
    orderSql = 'ORDER BY averageRating DESC, reviewCount DESC, rowid ASC';
  } else if (sortParam === 'newest') {
    orderSql = 'ORDER BY createdAt DESC, rowid DESC';
  }

  // Pagination
  const page = Math.max(1, parseInt(String(qPage || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(String(qLimit || '20'), 10) || 20));
  const offset = (page - 1) * limit;

  // Total count
  const countRow: any = db.prepare(`SELECT COUNT(*) as cnt FROM watches ${whereClause}`).get(...params);
  const total = countRow ? Number(countRow.cnt) : 0;

  // Retrieve watches
  const selectSql = `
    SELECT * FROM watches
    ${whereClause}
    ${orderSql}
    LIMIT ? OFFSET ?
  `;
  const rows: any[] = db.prepare(selectSql).all(...params, limit, offset);
  const watches = rows.map(formatWatchRow);

  // Dynamic facets calculation for current scope
  const facets = computeFacets(whereClause, params, db);

  res.status(200).json({
    items: watches,
    watches,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
    facets,
  });
});

// -----------------------------------------------------------------------------
// GET /api/watches/:id/related
// -----------------------------------------------------------------------------
watchesRouter.get('/:id/related', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const current: any = db
    .prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?')
    .get(id, id);

  if (!current) {
    res.status(404).json({ error: 'NotFound', message: 'Watch not found' });
    return;
  }

  const relatedRows: any[] = db
    .prepare(`
      SELECT * FROM watches
      WHERE id != ? AND (brand = ? OR category = ?)
      ORDER BY averageRating DESC
      LIMIT 4
    `)
    .all(current.id, current.brand, current.category);

  const related = relatedRows.map(formatWatchRow);
  res.status(200).json({ items: related, watches: related });
});

// -----------------------------------------------------------------------------
// GET /api/watches/:id
// -----------------------------------------------------------------------------
watchesRouter.get('/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const row: any = db
    .prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?')
    .get(id, id);

  if (!row) {
    res.status(404).json({
      error: 'NotFound',
      message: `Watch with identifier '${id}' not found`,
    });
    return;
  }

  const watch = formatWatchRow(row);

  // Fetch related watches
  const relatedRows: any[] = db
    .prepare(`
      SELECT * FROM watches
      WHERE id != ? AND (brand = ? OR category = ?)
      ORDER BY averageRating DESC
      LIMIT 4
    `)
    .all(watch.id, watch.brand, watch.category);

  watch.relatedWatches = relatedRows.map(formatWatchRow);

  res.status(200).json(watch);
});
