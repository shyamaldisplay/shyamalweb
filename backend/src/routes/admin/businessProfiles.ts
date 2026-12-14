import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { deleteImage } from '../../lib/cloudinary';
import { findStateByCode } from '../../lib/states';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const pincodeRegex = /^\d{6}$/;
const prefixRegex = /^[A-Z0-9]{2,6}$/;

function nullableString(schema: z.ZodString) {
  return schema.or(z.literal('').transform(() => null)).nullable().optional();
}

const listQuerySchema = z.object({
  active: z.enum(['true', 'false']).optional(),
});

const baseProfileFields = {
  label: z.string().trim().min(1, 'Profile label is required').max(100),
  legalName: z.string().trim().min(1, 'Legal name is required').max(200),
  tradeName: nullableString(z.string().trim().max(200)),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, 'Invalid 15-character GSTIN format'),
  pan: nullableString(z.string().trim().toUpperCase().regex(panRegex, 'Invalid PAN format')),
  addressLine1: z.string().trim().min(1, 'Address line 1 is required').max(300),
  addressLine2: nullableString(z.string().trim().max(300)),
  city: z.string().trim().min(1, 'City is required').max(100),
  state: z.string().trim().min(1).max(100).optional(),
  stateCode: z
    .string()
    .trim()
    .refine((code) => Boolean(findStateByCode(code)), {
      message: 'Invalid Indian GST stateCode',
    }),
  pincode: z.string().trim().regex(pincodeRegex, 'Pincode must be 6 digits'),
  phone: nullableString(z.string().trim().max(30)),
  email: nullableString(z.string().trim().email('Invalid email address')),
  bankName: nullableString(z.string().trim().max(150)),
  bankAccountNo: nullableString(z.string().trim().max(50)),
  bankIfsc: nullableString(z.string().trim().toUpperCase().regex(ifscRegex, 'Invalid IFSC format')),
  bankBranch: nullableString(z.string().trim().max(150)),
  upiId: nullableString(z.string().trim().max(100)),
  logoUrl: nullableString(z.string().trim().url('Invalid logo URL')),
  logoPublicId: nullableString(z.string().trim().max(300)),
  invoicePrefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(prefixRegex, 'Invoice prefix must be 2 to 6 uppercase letters or digits (A-Z, 0-9)'),
  invoiceTerms: nullableString(z.string().trim().max(3000)),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
};

const createProfileSchema = z
  .object(baseProfileFields)
  .superRefine((data, ctx) => {
    if (data.gstin.slice(0, 2) !== data.stateCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stateCode'],
        message: 'First 2 digits of GSTIN must match stateCode',
      });
    }
    if (data.pan && data.pan !== data.gstin.slice(2, 12)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pan'],
        message: 'PAN must match characters 3 to 12 of GSTIN',
      });
    }
  });

const updateProfileSchema = z.object({
  label: baseProfileFields.label.optional(),
  legalName: baseProfileFields.legalName.optional(),
  tradeName: baseProfileFields.tradeName,
  gstin: baseProfileFields.gstin.optional(),
  pan: baseProfileFields.pan,
  addressLine1: baseProfileFields.addressLine1.optional(),
  addressLine2: baseProfileFields.addressLine2,
  city: baseProfileFields.city.optional(),
  state: baseProfileFields.state,
  stateCode: baseProfileFields.stateCode.optional(),
  pincode: baseProfileFields.pincode.optional(),
  phone: baseProfileFields.phone,
  email: baseProfileFields.email,
  bankName: baseProfileFields.bankName,
  bankAccountNo: baseProfileFields.bankAccountNo,
  bankIfsc: baseProfileFields.bankIfsc,
  bankBranch: baseProfileFields.bankBranch,
  upiId: baseProfileFields.upiId,
  logoUrl: baseProfileFields.logoUrl,
  logoPublicId: baseProfileFields.logoPublicId,
  invoicePrefix: baseProfileFields.invoicePrefix.optional(),
  invoiceTerms: baseProfileFields.invoiceTerms,
  isDefault: baseProfileFields.isDefault,
  isActive: baseProfileFields.isActive,
});

const reorderSchema = z
  .array(
    z.object({
      id: z.string().trim().min(1),
      sortOrder: z.number().int().min(0),
    })
  )
  .min(1);

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const where =
      query.active === 'true'
        ? { isActive: true }
        : query.active === 'false'
          ? { isActive: false }
          : {};

    const profiles = await prisma.businessProfile.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: { select: { invoices: true } },
      },
    });
    res.json({ data: profiles });
  } catch (err) {
    next(err);
  }
});

router.patch('/reorder', validate({ body: reorderSchema }), async (req, res, next) => {
  try {
    const items = req.body as z.infer<typeof reorderSchema>;
    await prisma.$transaction(
      items.map((item) =>
        prisma.businessProfile.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );
    const profiles = await prisma.businessProfile.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { invoices: true } } },
    });
    res.json({ data: profiles });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createProfileSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createProfileSchema>;
    const stateInfo = findStateByCode(body.stateCode);
    if (!stateInfo) {
      throw new AppError(400, 'Invalid Indian GST stateCode');
    }

    const created = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.businessProfile.count();
      const shouldBeDefault = existingCount === 0 || Boolean(body.isDefault);
      const shouldBeActive = shouldBeDefault ? true : body.isActive ?? true;

      if (shouldBeDefault && existingCount > 0) {
        await tx.businessProfile.updateMany({
          where: { isDefault: true },
          data: { isDefault: false },
        });
      }

      const maxSort = await tx.businessProfile.aggregate({ _max: { sortOrder: true } });
      const nextSortOrder = (maxSort._max.sortOrder ?? -1) + 1;

      return tx.businessProfile.create({
        data: {
          label: body.label,
          legalName: body.legalName,
          tradeName: body.tradeName ?? null,
          gstin: body.gstin,
          pan: body.pan ?? null,
          addressLine1: body.addressLine1,
          addressLine2: body.addressLine2 ?? null,
          city: body.city,
          state: body.state?.trim() || stateInfo.name,
          stateCode: stateInfo.code,
          pincode: body.pincode,
          phone: body.phone ?? null,
          email: body.email ?? null,
          bankName: body.bankName ?? null,
          bankAccountNo: body.bankAccountNo ?? null,
          bankIfsc: body.bankIfsc ?? null,
          bankBranch: body.bankBranch ?? null,
          upiId: body.upiId ?? null,
          logoUrl: body.logoUrl ?? null,
          logoPublicId: body.logoPublicId ?? null,
          invoicePrefix: body.invoicePrefix,
          invoiceTerms: body.invoiceTerms ?? null,
          isDefault: shouldBeDefault,
          isActive: shouldBeActive,
          sortOrder: nextSortOrder,
        },
        include: {
          _count: { select: { invoices: true } },
        },
      });
    }, { maxWait: 30000, timeout: 60000 });

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const profile = await prisma.businessProfile.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { invoices: true } } },
    });
    if (!profile) {
      throw new AppError(404, 'Billing profile not found');
    }
    res.json({ data: profile });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateProfileSchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = req.body as z.infer<typeof updateProfileSchema>;

    const existing = await prisma.businessProfile.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Billing profile not found');
    }

    const mergedGstin = body.gstin ?? existing.gstin;
    const mergedStateCode = body.stateCode ?? existing.stateCode;
    const mergedPan = body.pan !== undefined ? body.pan : existing.pan;

    if (mergedGstin.slice(0, 2) !== mergedStateCode) {
      throw new AppError(400, 'First 2 digits of GSTIN must match stateCode', {
        stateCode: ['First 2 digits of GSTIN must match stateCode'],
      });
    }

    if (mergedPan && mergedPan !== mergedGstin.slice(2, 12)) {
      throw new AppError(400, 'PAN must match characters 3 to 12 of GSTIN', {
        pan: ['PAN must match characters 3 to 12 of GSTIN'],
      });
    }

    if (existing.isDefault && body.isActive === false) {
      throw new AppError(
        409,
        'Cannot deactivate the default billing profile. Set another profile as default first.'
      );
    }

    if (existing.isDefault && body.isDefault === false) {
      throw new AppError(
        409,
        'Cannot unset the default flag directly. Choose another profile as default first.'
      );
    }

    const stateInfo = findStateByCode(mergedStateCode);
    if (!stateInfo) {
      throw new AppError(400, 'Invalid Indian GST stateCode');
    }

    const data: Record<string, unknown> = { ...body };
    if (body.stateCode && !body.state) {
      data.state = stateInfo.name;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.isDefault === true) {
        await tx.businessProfile.updateMany({
          where: { id: { not: id }, isDefault: true },
          data: { isDefault: false },
        });
        data.isActive = true;
      }

      return tx.businessProfile.update({
        where: { id },
        data,
        include: { _count: { select: { invoices: true } } },
      });
    }, { maxWait: 30000, timeout: 60000 });

    if (
      existing.logoPublicId &&
      body.logoPublicId !== undefined &&
      body.logoPublicId !== existing.logoPublicId
    ) {
      deleteImage(existing.logoPublicId).catch((err) => {
        console.warn('Failed to delete old profile logo from Cloudinary:', err);
      });
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/set-default', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.businessProfile.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Billing profile not found');
    }
    if (!existing.isActive) {
      throw new AppError(409, 'Activate this billing profile before setting it as default');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.businessProfile.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
      return tx.businessProfile.update({
        where: { id },
        data: { isDefault: true },
        include: { _count: { select: { invoices: true } } },
      });
    }, { maxWait: 30000, timeout: 60000 });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle-active', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.businessProfile.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Billing profile not found');
    }

    if (existing.isActive && existing.isDefault) {
      throw new AppError(
        409,
        'Cannot deactivate the default billing profile. Set another profile as default first.'
      );
    }

    const updated = await prisma.businessProfile.update({
      where: { id },
      data: { isActive: !existing.isActive },
      include: { _count: { select: { invoices: true } } },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.businessProfile.findUnique({
      where: { id },
      include: { _count: { select: { invoices: true } } },
    });
    if (!existing) {
      throw new AppError(404, 'Billing profile not found');
    }
    if (existing._count.invoices > 0) {
      throw new AppError(
        409,
        'Cannot delete a billing profile that has invoices. Deactivate it instead.'
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.businessProfile.delete({ where: { id } });

      if (existing.isDefault) {
        const replacement =
          (await tx.businessProfile.findFirst({
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          })) ??
          (await tx.businessProfile.findFirst({
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          }));

        if (replacement) {
          await tx.businessProfile.update({
            where: { id: replacement.id },
            data: { isDefault: true, isActive: true },
          });
        }
      }
    }, { maxWait: 30000, timeout: 60000 });

    if (existing.logoPublicId) {
      deleteImage(existing.logoPublicId).catch((err) => {
        console.warn('Failed to delete billing profile logo from Cloudinary:', err);
      });
    }

    res.json({ data: { deleted: true, id } });
  } catch (err) {
    next(err);
  }
});

export default router;
