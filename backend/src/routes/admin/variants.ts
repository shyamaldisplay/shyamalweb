import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const updateVariantSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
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
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const bulkPriceSchema = z.array(
  z.object({
    id: z.string().min(1),
    price: z.number().int().min(0, 'Price must be non-negative integer paise').nullable(),
  })
);

router.patch('/bulk-price', validate({ body: bulkPriceSchema }), async (req, res, next) => {
  try {
    const updates = req.body as z.infer<typeof bulkPriceSchema>;
    await prisma.$transaction(
      updates.map((u) =>
        prisma.productVariant.update({
          where: { id: u.id },
          data: { price: u.price },
        })
      )
    );
    res.json({ data: { updated: updates.length } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:variantId', validate({ body: updateVariantSchema }), async (req, res, next) => {
  try {
    const variantId = req.params.variantId as string;
    const existing = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!existing) {
      throw new AppError(404, 'Variant not found');
    }

    const body = req.body as z.infer<typeof updateVariantSchema>;
    const updated = await prisma.productVariant.update({
      where: { id: existing.id },
      data: body,
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:variantId', async (req, res, next) => {
  try {
    const variantId = req.params.variantId as string;
    const existing = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!existing) {
      throw new AppError(404, 'Variant not found');
    }

    await prisma.productVariant.delete({ where: { id: existing.id } });
    res.json({ data: { deleted: true, id: existing.id } });
  } catch (err) {
    next(err);
  }
});

export default router;
