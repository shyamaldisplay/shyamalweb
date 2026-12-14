import { Router } from 'express';
import prisma from '../../lib/prisma';
import { publicCache, sendCachedJson } from '../../lib/cache';
import { AppError } from '../../middleware/error';

const router = Router();

export async function getPublicCategoriesPayload() {
  return publicCache.getOrFetch('categories:list', async () => {
    const [categories, groupedCounts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          image: true,
          isActive: true,
          sortOrder: true,
        },
      }),
      prisma.product.groupBy({
        by: ['categoryId'],
        where: { isActive: true },
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map(groupedCounts.map((g) => [g.categoryId, g._count._all]));
    const data = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(cat.id) ?? 0,
    }));

    return { data };
  });
}

router.get('/', async (req, res, next) => {
  const t0 = performance.now();
  try {
    const result = await getPublicCategoriesPayload();
    sendCachedJson(req, res, result, t0);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  const t0 = performance.now();
  try {
    const slug = String(req.params.slug);
    const result = await publicCache.getOrFetch(
      `categories:detail:${slug}`,
      async () => {
        const category = await prisma.category.findFirst({
          where: {
            slug,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            image: true,
            isActive: true,
            sortOrder: true,
          },
        });

        if (!category) return null;

        const productCount = await prisma.product.count({
          where: { categoryId: category.id, isActive: true },
        });

        return {
          data: {
            ...category,
            productCount,
          },
        };
      },
      undefined,
      (val) => val !== null
    );

    if (!result.value) {
      throw new AppError(404, 'Category not found');
    }

    sendCachedJson(req, res, result as typeof result & { value: NonNullable<typeof result.value> }, t0);
  } catch (err) {
    next(err);
  }
});

export default router;
