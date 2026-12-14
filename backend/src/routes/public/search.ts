import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { publicCache, sendCachedJson } from '../../lib/cache';
import { validate } from '../../middleware/validate';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
});

router.get('/', validate({ query: searchQuerySchema }), async (req, res, next) => {
  const t0 = performance.now();
  try {
    const { q } = req.query as unknown as z.infer<typeof searchQuerySchema>;

    if (!q) {
      res.setHeader('Cache-Control', 'no-cache');
      res.json({
        data: {
          products: [],
          categories: [],
        },
      });
      return;
    }

    const result = await publicCache.getOrFetch(`search:${q.toLowerCase()}`, async () => {
      const [productsRaw, categories] = await Promise.all([
        prisma.product.findMany({
          where: {
            isActive: true,
            category: { isActive: true },
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          },
          orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
          take: 8,
          select: {
            id: true,
            name: true,
            slug: true,
            images: true,
            category: {
              select: { id: true, name: true, slug: true },
            },
            variants: {
              where: { isActive: true },
              orderBy: [{ sortOrder: 'asc' }],
              select: { price: true },
            },
          },
        }),
        prisma.category.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          },
          orderBy: [{ sortOrder: 'asc' }],
          take: 8,
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
          },
        }),
      ]);

      const products = productsRaw.map((p) => {
        const prices = p.variants
          .map((v) => v.price)
          .filter((price): price is number => typeof price === 'number');
        const priceFrom = prices.length > 0 ? Math.min(...prices) : null;
        const firstImg = Array.isArray(p.images) && p.images.length > 0 ? [p.images[0]] : [];
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          images: firstImg,
          category: p.category,
          priceFrom,
          hasPrice: priceFrom !== null,
        };
      });

      return {
        data: {
          products,
          categories,
        },
      };
    });

    sendCachedJson(req, res, result, t0);
  } catch (err) {
    next(err);
  }
});

export default router;
