import { Router } from 'express';
import prisma from '../../lib/prisma';
import { publicCache, sendCachedJson } from '../../lib/cache';

const router = Router();

export async function getPublicBannersPayload() {
  return publicCache.getOrFetch('banners:list', async () => {
    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        title: true,
        subtitle: true,
        imageUrl: true,
        linkUrl: true,
        isActive: true,
        sortOrder: true,
      },
    });
    return { data: banners };
  });
}

router.get('/', async (req, res, next) => {
  const t0 = performance.now();
  try {
    const result = await getPublicBannersPayload();
    sendCachedJson(req, res, result, t0);
  } catch (err) {
    next(err);
  }
});

export default router;
