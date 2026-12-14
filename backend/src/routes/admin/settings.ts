import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { deleteImage } from '../../lib/cloudinary';
import { validate } from '../../middleware/validate';

const router = Router();

const pincodeRegex = /^\d{6}$/;

function nullableString(schema: z.ZodString) {
  return schema.or(z.literal('').transform(() => null)).nullable().optional();
}

const updateSettingsSchema = z.object({
  businessName: z.string().trim().min(1).max(200).optional(),
  tagline: nullableString(z.string().trim().max(300)),
  aboutText: nullableString(z.string().trim().max(5000)),
  phone: nullableString(z.string().trim().max(30)),
  whatsapp: nullableString(z.string().trim().max(30)),
  email: nullableString(z.string().trim().email('Invalid email')),
  addressLine1: nullableString(z.string().trim().max(300)),
  addressLine2: nullableString(z.string().trim().max(300)),
  city: nullableString(z.string().trim().max(100)),
  state: z.string().trim().min(1).max(100).optional(),
  pincode: nullableString(z.string().trim().regex(pincodeRegex, 'Pincode must be 6 digits')),
  workingHours: nullableString(z.string().trim().max(200)),
  mapUrl: nullableString(z.string().trim().url('Invalid map URL')),
  instagram: nullableString(z.string().trim().max(300)),
  facebook: nullableString(z.string().trim().max(300)),
  youtube: nullableString(z.string().trim().max(300)),
  logoUrl: nullableString(z.string().trim().url('Invalid logo URL')),
  logoPublicId: nullableString(z.string().trim().max(300)),
  gstRate: z
    .number()
    .int('GST rate must be an integer')
    .min(0, 'GST rate must be between 0 and 28')
    .max(28, 'GST rate must be between 0 and 28')
    .optional(),
});

router.get('/', async (_req, res, next) => {
  try {
    const settings = await prisma.businessSettings.findUnique({
      where: { id: 1 },
    });
    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
});

router.put('/', validate({ body: updateSettingsSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof updateSettingsSchema>;
    const existing = await prisma.businessSettings.findUnique({ where: { id: 1 } });

    const updated = await prisma.businessSettings.upsert({
      where: { id: 1 },
      update: body,
      create: {
        id: 1,
        businessName: body.businessName ?? 'Shyamal Enterprise',
        state: body.state ?? 'Gujarat',
        gstRate: body.gstRate ?? 18,
        ...body,
      },
    });

    if (
      existing?.logoPublicId &&
      body.logoPublicId !== undefined &&
      body.logoPublicId !== existing.logoPublicId
    ) {
      deleteImage(existing.logoPublicId).catch((err) => {
        console.warn('Failed to delete old website logo from Cloudinary:', err);
      });
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
