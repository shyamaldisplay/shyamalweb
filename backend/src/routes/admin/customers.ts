import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { resolveState } from '../../lib/states';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const pincodeRegex = /^\d{6}$/;

function nullableString(schema: z.ZodString) {
  return schema.or(z.literal('').transform(() => null)).nullable().optional();
}

const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(200),
  phone: nullableString(z.string().trim().max(30)),
  email: nullableString(z.string().trim().email('Invalid email')),
  gstin: nullableString(z.string().trim().toUpperCase().regex(gstinRegex, 'Invalid GSTIN format')),
  addressLine: nullableString(z.string().trim().max(400)),
  city: nullableString(z.string().trim().max(100)),
  state: nullableString(z.string().trim().max(100)),
  stateCode: nullableString(z.string().trim().regex(/^\d{2}$/, 'stateCode must be 2 digits')),
  pincode: nullableString(z.string().trim().regex(pincodeRegex, 'Pincode must be 6 digits')),
});

const updateCustomerSchema = customerSchema.partial();

const listQuerySchema = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const { page, limit, skip } = parsePagination(query);

    const where: Prisma.CustomerWhereInput = {};
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { phone: { contains: query.q, mode: 'insensitive' } },
        { gstin: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    res.json({
      data: customers,
      meta: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: customerSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof customerSchema>;
    let resolved: { state?: string | null; stateCode?: string | null };
    try {
      resolved = resolveState({ state: body.state, stateCode: body.stateCode });
    } catch (err) {
      throw new AppError(400, err instanceof Error ? err.message : 'Invalid state');
    }

    const customer = await prisma.customer.create({
      data: {
        name: body.name,
        phone: body.phone ?? null,
        email: body.email ?? null,
        gstin: body.gstin ?? null,
        addressLine: body.addressLine ?? null,
        city: body.city ?? null,
        state: resolved.state ?? null,
        stateCode: resolved.stateCode ?? null,
        pincode: body.pincode ?? null,
      },
    });

    res.status(201).json({ data: customer });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        invoices: {
          orderBy: { invoiceDate: 'desc' },
          select: {
            id: true,
            invoiceNo: true,
            status: true,
            paymentStatus: true,
            invoiceDate: true,
            grandTotal: true,
            amountPaid: true,
          },
        },
      },
    });
    if (!customer) {
      throw new AppError(404, 'Customer not found');
    }

    const issuedInvoices = customer.invoices.filter((inv) => inv.status === 'ISSUED');
    const totalBilled = issuedInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalPaid = issuedInvoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
    const outstanding = issuedInvoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.grandTotal - inv.amountPaid),
      0
    );

    res.json({
      data: {
        ...customer,
        summary: {
          invoiceCount: customer.invoices.length,
          issuedCount: issuedInvoices.length,
          totalBilled,
          totalPaid,
          outstanding,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateCustomerSchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Customer not found');
    }

    const body = req.body as z.infer<typeof updateCustomerSchema>;
    let resolved: { state?: string | null; stateCode?: string | null } = {};
    if (body.state !== undefined || body.stateCode !== undefined) {
      try {
        resolved = resolveState({ state: body.state, stateCode: body.stateCode });
      } catch (err) {
        throw new AppError(400, err instanceof Error ? err.message : 'Invalid state');
      }
    }

    const updated = await prisma.customer.update({
      where: { id: existing.id },
      data: {
        ...body,
        ...(body.state !== undefined || body.stateCode !== undefined
          ? { state: resolved.state ?? null, stateCode: resolved.stateCode ?? null }
          : {}),
      },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: {
            invoices: { where: { status: 'ISSUED' } },
          },
        },
      },
    });

    if (!customer) {
      throw new AppError(404, 'Customer not found');
    }

    if (customer._count.invoices > 0) {
      throw new AppError(
        409,
        'Cannot delete customer because they have issued invoices.'
      );
    }

    await prisma.customer.delete({ where: { id: customer.id } });
    res.json({ data: { deleted: true, id: customer.id } });
  } catch (err) {
    next(err);
  }
});

export default router;
