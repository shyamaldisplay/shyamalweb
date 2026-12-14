import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { generateUniqueSlug } from '../../lib/slug';
import { deleteImage } from '../../lib/cloudinary';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const imageSchema = z.object({
  url: z.string().trim().url('Invalid image URL'),
  publicId: z.string().trim().min(1, 'publicId is required'),
});

const variantInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  label: z.string().trim().min(1, 'Variant label is required').max(120),
  size: z.string().trim().max(80).nullable().optional(),
  colour: z.string().trim().max(80).nullable().optional(),
  sku: z
    .string()
    .trim()
    .max(80)
    .or(z.literal('').transform(() => null))
    .nullable()
    .optional(),
  price: z.number().int().min(0, 'Price must be non-negative integer paise').nullable().optional(),
  priceNote: z.string().trim().max(200).nullable().optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  categoryId: z.string().trim().min(1, 'categoryId is required'),
  images: z.array(imageSchema).optional().default([]),
  specs: z.record(z.string(), z.unknown()).nullable().optional(),
  hsnCode: z.string().trim().max(20).nullable().optional(),
  unit: z.string().trim().min(1).max(30).optional().default('pcs'),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
  variants: z.array(variantInputSchema).optional().default([]),
});

const updateProductSchema = createProductSchema.partial().extend({
  regenerateSlug: z.boolean().optional().default(false),
});

const listQuerySchema = z.object({
  category: z.string().trim().optional(),
  q: z.string().trim().optional(),
  isActive: z.enum(['true', 'false']).optional(),
  isFeatured: z.enum(['true', 'false']).optional(),
  hasPrice: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const reorderSchema = z.array(
  z.object({
    id: z.string().min(1),
    sortOrder: z.number().int(),
  })
);

function parseImagesJson(val: Prisma.JsonValue): Array<{ url: string; publicId: string }> {
  if (!Array.isArray(val)) return [];
  return val.filter(
    (item): item is { url: string; publicId: string } =>
      typeof item === 'object' &&
      item !== null &&
      'url' in item &&
      'publicId' in item &&
      typeof item.url === 'string' &&
      typeof item.publicId === 'string'
  );
}

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const { page, limit, skip } = parsePagination(query);

    const where: Prisma.ProductWhereInput = {};
    if (query.category) {
      where.OR = [
        { categoryId: query.category },
        { category: { slug: query.category } },
      ];
    }
    if (query.q) {
      where.AND = [
        {
          OR: [
            { name: { contains: query.q, mode: 'insensitive' } },
            { description: { contains: query.q, mode: 'insensitive' } },
          ],
        },
      ];
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }
    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured === 'true';
    }
    if (query.hasPrice === 'true') {
      where.variants = { some: { price: { not: null } } };
    } else if (query.hasPrice === 'false') {
      where.variants = { none: { price: { not: null } } };
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true, isActive: true } },
          variants: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        },
      }),
    ]);

    res.json({
      data: products,
      meta: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createProductSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createProductSchema>;

    const category = await prisma.category.findUnique({ where: { id: body.categoryId } });
    if (!category) {
      throw new AppError(404, 'Category not found');
    }

    const slug = await generateUniqueSlug(body.name, async (candidate) => {
      const existing = await prisma.product.findUnique({ where: { slug: candidate } });
      return Boolean(existing);
    });

    const created = await prisma.$transaction(async (tx) => {
      const settings = await tx.businessSettings.findUnique({
        where: { id: 1 },
        select: { gstRate: true },
      });
      const globalGstRate = settings?.gstRate ?? 18;

      return tx.product.create({
        data: {
          name: body.name,
          slug,
          description: body.description ?? null,
          categoryId: body.categoryId,
          images: body.images as Prisma.InputJsonValue,
          specs: body.specs === undefined ? Prisma.JsonNull : (body.specs as Prisma.InputJsonValue),
          hsnCode: body.hsnCode ?? null,
          gstRate: globalGstRate,
          unit: body.unit,
          isFeatured: body.isFeatured,
          isActive: body.isActive,
          sortOrder: body.sortOrder,
          variants: {
            create: body.variants.map((v, idx) => ({
              label: v.label,
              size: v.size ?? null,
              colour: v.colour ?? null,
              sku: v.sku ?? null,
              price: v.price ?? null,
              priceNote: v.priceNote ?? null,
              isActive: v.isActive ?? true,
              sortOrder: v.sortOrder ?? idx,
            })),
          },
        },
        include: {
          category: true,
          variants: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        },
      });
    });

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/reorder', validate({ body: reorderSchema }), async (req, res, next) => {
  try {
    const items = req.body as z.infer<typeof reorderSchema>;
    await prisma.$transaction(
      items.map((item) =>
        prisma.product.update({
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
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        variants: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!product) {
      throw new AppError(404, 'Product not found');
    }
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateProductSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof updateProductSchema>;
    const id = req.params.id as string;

    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: true },
    });
    if (!existing) {
      throw new AppError(404, 'Product not found');
    }

    if (body.categoryId) {
      const cat = await prisma.category.findUnique({ where: { id: body.categoryId } });
      if (!cat) {
        throw new AppError(404, 'Category not found');
      }
    }

    let slug = existing.slug;
    if (body.name && body.name !== existing.name && body.regenerateSlug) {
      slug = await generateUniqueSlug(body.name, async (candidate) => {
        const other = await prisma.product.findFirst({
          where: { slug: candidate, id: { not: existing.id } },
        });
        return Boolean(other);
      });
    }

    const oldImages = parseImagesJson(existing.images);
    const removedPublicIds: string[] = [];
    if (body.images !== undefined) {
      const nextPublicIds = new Set(body.images.map((img) => img.publicId));
      for (const oldImg of oldImages) {
        if (oldImg.publicId && !nextPublicIds.has(oldImg.publicId)) {
          removedPublicIds.push(oldImg.publicId);
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.variants !== undefined) {
        const existingVariantIds = new Set(existing.variants.map((v) => v.id));
        const incomingWithId = body.variants.filter((v) => v.id && existingVariantIds.has(v.id));
        const incomingIds = new Set(incomingWithId.map((v) => v.id!));
        const toDeleteIds = existing.variants
          .filter((v) => !incomingIds.has(v.id))
          .map((v) => v.id);

        if (toDeleteIds.length > 0) {
          await tx.productVariant.deleteMany({
            where: {
              id: { in: toDeleteIds },
              productId: existing.id,
            },
          });
        }

        for (let i = 0; i < body.variants.length; i += 1) {
          const v = body.variants[i];
          if (v.id && existingVariantIds.has(v.id)) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                label: v.label,
                size: v.size ?? null,
                colour: v.colour ?? null,
                sku: v.sku ?? null,
                price: v.price ?? null,
                priceNote: v.priceNote ?? null,
                isActive: v.isActive ?? true,
                sortOrder: v.sortOrder ?? i,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: existing.id,
                label: v.label,
                size: v.size ?? null,
                colour: v.colour ?? null,
                sku: v.sku ?? null,
                price: v.price ?? null,
                priceNote: v.priceNote ?? null,
                isActive: v.isActive ?? true,
                sortOrder: v.sortOrder ?? i,
              },
            });
          }
        }
      }

      const { variants: _v, regenerateSlug: _r, specs, images, ...productFields } = body;
      const settings = await tx.businessSettings.findUnique({
        where: { id: 1 },
        select: { gstRate: true },
      });
      const globalGstRate = settings?.gstRate ?? 18;

      return tx.product.update({
        where: { id: existing.id },
        data: {
          ...productFields,
          gstRate: globalGstRate,
          slug,
          ...(images !== undefined ? { images: images as Prisma.InputJsonValue } : {}),
          ...(specs !== undefined
            ? { specs: specs === null ? Prisma.JsonNull : (specs as Prisma.InputJsonValue) }
            : {}),
        },
        include: {
          category: true,
          variants: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        },
      });
    });

    for (const publicId of removedPublicIds) {
      deleteImage(publicId).catch((err) => {
        console.warn(`Failed to delete removed product image ${publicId}:`, err);
      });
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Product not found');
    }

    const oldImages = parseImagesJson(existing.images);
    await prisma.product.delete({ where: { id: existing.id } });

    for (const img of oldImages) {
      deleteImage(img.publicId).catch((err) => {
        console.warn(`Failed to delete product image ${img.publicId}:`, err);
      });
    }

    res.json({ data: { deleted: true, id: existing.id } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle-active', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Product not found');
    }
    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle-featured', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Product not found');
    }
    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: { isFeatured: !existing.isFeatured },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: { orderBy: [{ sortOrder: 'asc' }] } },
    });
    if (!existing) {
      throw new AppError(404, 'Product not found');
    }

    const copyName = `${existing.name} (Copy)`;
    const slug = await generateUniqueSlug(copyName, async (candidate) => {
      const found = await prisma.product.findUnique({ where: { slug: candidate } });
      return Boolean(found);
    });

    const settings = await prisma.businessSettings.findUnique({
      where: { id: 1 },
      select: { gstRate: true },
    });
    const globalGstRate = settings?.gstRate ?? 18;

    const duplicated = await prisma.product.create({
      data: {
        name: copyName,
        slug,
        description: existing.description,
        categoryId: existing.categoryId,
        images: [],
        specs: existing.specs === null ? Prisma.JsonNull : (existing.specs as Prisma.InputJsonValue),
        hsnCode: existing.hsnCode,
        gstRate: globalGstRate,
        unit: existing.unit,
        isFeatured: false,
        isActive: false,
        sortOrder: existing.sortOrder,
        variants: {
          create: existing.variants.map((v) => ({
            label: v.label,
            size: v.size,
            colour: v.colour,
            sku: null,
            price: v.price,
            priceNote: v.priceNote,
            isActive: v.isActive,
            sortOrder: v.sortOrder,
          })),
        },
      },
      include: {
        category: true,
        variants: { orderBy: [{ sortOrder: 'asc' }] },
      },
    });

    res.status(201).json({ data: duplicated });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/variants',
  validate({ body: variantInputSchema.omit({ id: true }) }),
  async (req, res, next) => {
    try {
      const productId = req.params.id as string;
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new AppError(404, 'Product not found');
      }

      const body = req.body as Omit<z.infer<typeof variantInputSchema>, 'id'>;
      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          label: body.label,
          size: body.size ?? null,
          colour: body.colour ?? null,
          sku: body.sku ?? null,
          price: body.price ?? null,
          priceNote: body.priceNote ?? null,
          isActive: body.isActive ?? true,
          sortOrder: body.sortOrder ?? 0,
        },
      });

      res.status(201).json({ data: variant });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
