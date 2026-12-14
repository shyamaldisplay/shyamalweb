import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { deleteImage } from '../../lib/cloudinary';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const createBannerSchema = z.object({
  title: z.string().trim().max(200).nullable().optional(),
  subtitle: z.string().trim().max(300).nullable().optional(),
  imageUrl: z.string().trim().url('Valid imageUrl is required'),
  publicId: z.string().trim().max(300).nullable().optional(),
  linkUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const updateBannerSchema = createBannerSchema.partial();

const reorderSchema = z.array(
  z.object({
    id: z.string().min(1),
    sortOrder: z.number().int(),
  })
);

router.get('/', async (_req, res, next) => {
  try {
    const banners = await prisma.banner.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ data: banners });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createBannerSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createBannerSchema>;
    const banner = await prisma.banner.create({
      data: {
        title: body.title ?? null,
        subtitle: body.subtitle ?? null,
        imageUrl: body.imageUrl,
        publicId: body.publicId ?? null,
        linkUrl: body.linkUrl ?? null,
        isActive: body.isActive,
        sortOrder: body.sortOrder,
      },
    });
    res.status(201).json({ data: banner });
  } catch (err) {
    next(err);
  }
});

router.patch('/reorder', validate({ body: reorderSchema }), async (req, res, next) => {
  try {
    const items = req.body as z.infer<typeof reorderSchema>;
    await prisma.$transaction(
      items.map((item) =>
        prisma.banner.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );
    res.json({ data: { updated: items.length } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const banner = await prisma.banner.findUnique({ where: { id: req.params.id } });
    if (!banner) {
      throw new AppError(404, 'Banner not found');
    }
    res.json({ data: banner });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateBannerSchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.banner.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Banner not found');
    }
    const body = req.body as z.infer<typeof updateBannerSchema>;
    const updated = await prisma.banner.update({
      where: { id: existing.id },
      data: body,
    });

    if (existing.publicId && body.publicId !== undefined && body.publicId !== existing.publicId) {
      deleteImage(existing.publicId).catch((err) => {
        console.warn('Failed to delete old banner image:', err);
      });
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const existing = await prisma.banner.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Banner not found');
    }
    const updated = await prisma.banner.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.banner.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Banner not found');
    }

    await prisma.banner.delete({ where: { id: existing.id } });

    if (existing.publicId) {
      deleteImage(existing.publicId).catch((err) => {
        console.warn('Failed to delete banner image from Cloudinary:', err);
      });
    }

    res.json({ data: { deleted: true, id: existing.id } });
  } catch (err) {
    next(err);
  }
});

export default router;
