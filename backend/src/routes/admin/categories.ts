import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { generateUniqueSlug } from '../../lib/slug';
import { deleteImage } from '../../lib/cloudinary';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  image: z.string().trim().url('Invalid image URL').nullable().optional(),
  imagePublicId: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const updateCategorySchema = createCategorySchema.partial().extend({
  regenerateSlug: z.boolean().optional().default(false),
});

const reorderSchema = z.array(
  z.object({
    id: z.string().min(1),
    sortOrder: z.number().int(),
  })
);

router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    res.json({
      data: categories.map(({ _count, ...cat }) => ({
        ...cat,
        productCount: _count.products,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createCategorySchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createCategorySchema>;
    const slug = await generateUniqueSlug(body.name, async (candidate) => {
      const existing = await prisma.category.findUnique({ where: { slug: candidate } });
      return Boolean(existing);
    });

    const category = await prisma.category.create({
      data: {
        name: body.name,
        slug,
        description: body.description ?? null,
        image: body.image ?? null,
        imagePublicId: body.imagePublicId ?? null,
        isActive: body.isActive,
        sortOrder: body.sortOrder,
      },
    });

    res.status(201).json({ data: category });
  } catch (err) {
    next(err);
  }
});

router.patch('/reorder', validate({ body: reorderSchema }), async (req, res, next) => {
  try {
    const items = req.body as z.infer<typeof reorderSchema>;
    await prisma.$transaction(
      items.map((item) =>
        prisma.category.update({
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
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { products: true } },
      },
    });
    if (!category) {
      throw new AppError(404, 'Category not found');
    }
    const { _count, ...rest } = category;
    res.json({ data: { ...rest, productCount: _count.products } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateCategorySchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof updateCategorySchema>;
    const id = req.params.id as string;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Category not found');
    }

    let slug = existing.slug;
    if (body.name && body.name !== existing.name && body.regenerateSlug) {
      slug = await generateUniqueSlug(body.name, async (candidate) => {
        const other = await prisma.category.findFirst({
          where: { slug: candidate, id: { not: existing.id } },
        });
        return Boolean(other);
      });
    }

    const { regenerateSlug: _r, ...rest } = body;
    const updated = await prisma.category.update({
      where: { id: existing.id },
      data: {
        ...rest,
        slug,
      },
    });

    if (
      existing.imagePublicId &&
      body.imagePublicId !== undefined &&
      body.imagePublicId !== existing.imagePublicId
    ) {
      deleteImage(existing.imagePublicId).catch((err) => {
        console.warn('Failed to delete old category image:', err);
      });
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) {
      throw new AppError(404, 'Category not found');
    }

    if (category._count.products > 0) {
      throw new AppError(
        409,
        `Cannot delete category "${category.name}" because it still has ${category._count.products} product(s). Move or delete those products first.`
      );
    }

    await prisma.category.delete({ where: { id: category.id } });

    if (category.imagePublicId) {
      deleteImage(category.imagePublicId).catch((err) => {
        console.warn('Failed to delete category image from Cloudinary:', err);
      });
    }

    res.json({ data: { deleted: true, id: category.id } });
  } catch (err) {
    next(err);
  }
});

export default router;
