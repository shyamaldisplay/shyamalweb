import { Router } from 'express';
import prisma from '../../lib/prisma';
import { publicCache, sendCachedJson } from '../../lib/cache';

const router = Router();

export async function getPublicSettingsPayload() {
  const result = await publicCache.getOrFetch('settings:public', async () => {
    const [settings, activeProfiles] = await Promise.all([
      prisma.businessSettings.findUnique({
        where: { id: 1 },
        select: {
          businessName: true,
          tagline: true,
          aboutText: true,
          phone: true,
          whatsapp: true,
          email: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          pincode: true,
          workingHours: true,
          mapUrl: true,
          instagram: true,
          facebook: true,
          youtube: true,
          logoUrl: true,
        },
      }),
      prisma.businessProfile.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          label: true,
          gstin: true,
        },
      }),
    ]);

    return {
      data: settings
        ? {
            ...settings,
            gstins: activeProfiles,
          }
        : null,
    };
  });
  return result;
}

router.get('/', async (req, res, next) => {
  const t0 = performance.now();
  try {
    const result = await getPublicSettingsPayload();
    sendCachedJson(req, res, result, t0);
  } catch (err) {
    next(err);
  }
});

export default router;
