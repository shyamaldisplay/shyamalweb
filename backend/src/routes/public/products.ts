import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { publicCache, sendCachedJson } from '../../lib/cache';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination';

const router = Router();

const listQuerySchema = z.object({
  category: z.string().trim().optional(),
  q: z.string().trim().optional(),
  featured: z.enum(['true', 'false']).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['newest', 'name', 'price_asc', 'price_desc', 'manual']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

interface RawProductListRow {
  id: string;
  name: string;
  slug: string;
  firstImage: unknown;
  isFeatured: boolean;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  priceFrom: number | null;
  priceTo: number | null;
  hasUnpriced: boolean | null;
  sizes: string[] | null;
  colours: string[] | null;
  totalCount: number;
}

function dedupePreserveOrder(values: string[] | null | undefined): string[] {
  if (!values || values.length === 0) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const val of values) {
    const trimmed = val.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function normalizeFirstImage(raw: unknown): Array<{ url: string; publicId: string }> {
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'url' in raw &&
    typeof (raw as { url: unknown }).url === 'string'
  ) {
    const img = raw as { url: string; publicId?: unknown };
    return [
      {
        url: img.url,
        publicId: typeof img.publicId === 'string' ? img.publicId : '',
      },
    ];
  }
  return [];
}

function mapLeanRow(row: RawProductListRow) {
  const priceFrom = row.priceFrom ?? null;
  const priceTo = row.priceTo ?? null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: {
      id: row.categoryId,
      name: row.categoryName,
      slug: row.categorySlug,
    },
    images: normalizeFirstImage(row.firstImage),
    isFeatured: row.isFeatured,
    priceFrom,
    hasPrice: priceFrom !== null,
    priceAllSame: priceFrom !== null && priceFrom === priceTo,
    hasUnpriced: Boolean(row.hasUnpriced),
    sizes: dedupePreserveOrder(row.sizes),
    colours: dedupePreserveOrder(row.colours),
  };
}

export interface PublicProductListParams {
  category?: string;
  categoryId?: string;
  excludeProductId?: string;
  q?: string;
  featured?: 'true' | 'false';
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'name' | 'price_asc' | 'price_desc' | 'manual';
  page?: number;
  limit?: number;
}

export async function fetchLeanProductsList(query: PublicProductListParams) {
  const { page, limit, skip } = parsePagination(query);

  const conditions: Prisma.Sql[] = [
    Prisma.sql`p."isActive" = true`,
    Prisma.sql`c."isActive" = true`,
  ];

  if (query.category) {
    conditions.push(Prisma.sql`c.slug = ${query.category}`);
  }
  if (query.categoryId) {
    conditions.push(Prisma.sql`p."categoryId" = ${query.categoryId}`);
  }
  if (query.excludeProductId) {
    conditions.push(Prisma.sql`p.id <> ${query.excludeProductId}`);
  }
  if (query.featured === 'true') {
    conditions.push(Prisma.sql`p."isFeatured" = true`);
  } else if (query.featured === 'false') {
    conditions.push(Prisma.sql`p."isFeatured" = false`);
  }
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(
      Prisma.sql`(p.name ILIKE ${pattern} OR COALESCE(p.description, '') ILIKE ${pattern})`
    );
  }
  if (query.minPrice !== undefined) {
    conditions.push(
      Prisma.sql`vs."priceFrom" IS NOT NULL AND vs."priceFrom" >= ${query.minPrice}`
    );
  }
  if (query.maxPrice !== undefined) {
    conditions.push(
      Prisma.sql`vs."priceFrom" IS NOT NULL AND vs."priceFrom" <= ${query.maxPrice}`
    );
  }

  let orderBySql: Prisma.Sql;
  switch (query.sort) {
    case 'newest':
      orderBySql = Prisma.sql`p."createdAt" DESC`;
      break;
    case 'name':
      orderBySql = Prisma.sql`p.name ASC`;
      break;
    case 'price_asc':
      orderBySql = Prisma.sql`vs."priceFrom" ASC NULLS LAST, p."sortOrder" ASC`;
      break;
    case 'price_desc':
      orderBySql = Prisma.sql`vs."priceFrom" DESC NULLS LAST, p."sortOrder" ASC`;
      break;
    default:
      orderBySql = Prisma.sql`p."sortOrder" ASC, p."createdAt" DESC`;
      break;
  }

  const whereSql = Prisma.join(conditions, ' AND ');

  const rows = await prisma.$queryRaw<RawProductListRow[]>(Prisma.sql`
    SELECT
      p.id,
      p.name,
      p.slug,
      p.images->0 AS "firstImage",
      p."isFeatured",
      c.id AS "categoryId",
      c.name AS "categoryName",
      c.slug AS "categorySlug",
      vs."priceFrom",
      vs."priceTo",
      vs."hasUnpriced",
      vs."sizes",
      vs."colours",
      COUNT(*) OVER()::int AS "totalCount"
    FROM "Product" p
    INNER JOIN "Category" c ON c.id = p."categoryId"
    LEFT JOIN LATERAL (
      SELECT
        MIN(v.price)::int AS "priceFrom",
        MAX(v.price)::int AS "priceTo",
        BOOL_OR(v.price IS NULL) AS "hasUnpriced",
        COALESCE(
          ARRAY_AGG(v.size ORDER BY v."sortOrder" ASC, v."createdAt" ASC)
            FILTER (WHERE v.size IS NOT NULL AND BTRIM(v.size) <> ''),
          ARRAY[]::text[]
        ) AS "sizes",
        COALESCE(
          ARRAY_AGG(v.colour ORDER BY v."sortOrder" ASC, v."createdAt" ASC)
            FILTER (WHERE v.colour IS NOT NULL AND BTRIM(v.colour) <> ''),
          ARRAY[]::text[]
        ) AS "colours"
      FROM "ProductVariant" v
      WHERE v."productId" = p.id AND v."isActive" = true
    ) vs ON true
    WHERE ${whereSql}
    ORDER BY ${orderBySql}
    LIMIT ${limit} OFFSET ${skip}
  `);

  const total = rows.length > 0 ? Number(rows[0].totalCount) : 0;
  return {
    data: rows.map(mapLeanRow),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export function buildProductsListCacheKey(query: z.infer<typeof listQuerySchema>): string {
  const { page, limit } = parsePagination(query);
  return `products:list:${JSON.stringify({
    c: query.category || '',
    q: (query.q || '').toLowerCase(),
    f: query.featured || '',
    min: query.minPrice ?? null,
    max: query.maxPrice ?? null,
    s: query.sort || 'manual',
    p: page,
    l: limit,
  })}`;
}

export async function getPublicProductsListPayload(query: z.infer<typeof listQuerySchema>) {
  const key = buildProductsListCacheKey(query);
  return publicCache.getOrFetch(key, () => fetchLeanProductsList(query));
}

function computeDetailSummary<
  T extends { variants: Array<{ price: number | null; size?: string | null; colour?: string | null }> },
>(product: T) {
  const prices = product.variants
    .map((v) => v.price)
    .filter((p): p is number => typeof p === 'number');
  const priceFrom = prices.length > 0 ? Math.min(...prices) : null;
  const priceTo = prices.length > 0 ? Math.max(...prices) : null;
  return {
    ...product,
    priceFrom,
    hasPrice: priceFrom !== null,
    priceAllSame: priceFrom !== null && priceFrom === priceTo,
    hasUnpriced: prices.length < product.variants.length,
    sizes: dedupePreserveOrder(product.variants.map((v) => v.size ?? '')),
    colours: dedupePreserveOrder(product.variants.map((v) => v.colour ?? '')),
  };
}

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  const t0 = performance.now();
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const result = await getPublicProductsListPayload(query);
    sendCachedJson(req, res, result, t0);
  } catch (err) {
    next(err);
  }
});

interface RawProductDetailRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryId: string;
  images: unknown;
  specs: unknown;
  hsnCode: string | null;
  unit: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  categoryName: string;
  categorySlug: string;
  variants: Array<{
    id: string;
    productId: string;
    label: string;
    size: string | null;
    colour: string | null;
    sku: string | null;
    price: number | null;
    priceNote: string | null;
    isActive: boolean;
    sortOrder: number;
  }>;
}

router.get('/:slug', async (req, res, next) => {
  const t0 = performance.now();
  try {
    const slug = String(req.params.slug);
    const result = await publicCache.getOrFetch(
      `products:detail:${slug}`,
      async () => {
        const rows = await prisma.$queryRaw<RawProductDetailRow[]>(Prisma.sql`
          SELECT
            p.id,
            p.name,
            p.slug,
            p.description,
            p."categoryId",
            p.images,
            p.specs,
            p."hsnCode",
            p.unit,
            p."isFeatured",
            p."isActive",
            p."sortOrder",
            p."createdAt",
            p."updatedAt",
            c.name AS "categoryName",
            c.slug AS "categorySlug",
            COALESCE(
              (
                SELECT json_agg(
                  json_build_object(
                    'id', v.id,
                    'productId', v."productId",
                    'label', v.label,
                    'size', v.size,
                    'colour', v.colour,
                    'sku', v.sku,
                    'price', v.price,
                    'priceNote', v."priceNote",
                    'isActive', v."isActive",
                    'sortOrder', v."sortOrder"
                  )
                  ORDER BY v."sortOrder" ASC, v."createdAt" ASC
                )
                FROM "ProductVariant" v
                WHERE v."productId" = p.id AND v."isActive" = true
              ),
              '[]'::json
            ) AS variants
          FROM "Product" p
          INNER JOIN "Category" c ON c.id = p."categoryId"
          WHERE p.slug = ${slug}
            AND p."isActive" = true
            AND c."isActive" = true
          LIMIT 1
        `);

        const row = rows[0];
        if (!row) {
          return null;
        }

        const product = {
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          categoryId: row.categoryId,
          images: Array.isArray(row.images) ? row.images : [],
          specs: row.specs ?? null,
          hsnCode: row.hsnCode,
          unit: row.unit,
          isFeatured: row.isFeatured,
          isActive: row.isActive,
          sortOrder: row.sortOrder,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          category: {
            id: row.categoryId,
            name: row.categoryName,
            slug: row.categorySlug,
          },
          variants: Array.isArray(row.variants) ? row.variants : [],
        };

        const related = await fetchLeanProductsList({
          categoryId: product.categoryId,
          excludeProductId: product.id,
          sort: 'manual',
          page: 1,
          limit: 4,
        });

        return {
          data: {
            ...computeDetailSummary(product),
            relatedProducts: related.data,
          },
        };
      },
      undefined,
      (val) => val !== null
    );

    if (!result.value) {
      throw new AppError(404, 'Product not found');
    }

    sendCachedJson(req, res, result as typeof result & { value: NonNullable<typeof result.value> }, t0);
  } catch (err) {
    next(err);
  }
});

export default router;
