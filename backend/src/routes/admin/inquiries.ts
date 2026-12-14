import { Router } from 'express';
import { InquiryStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const listQuerySchema = z.object({
  status: z.nativeEnum(InquiryStatus).optional(),
  q: z.string().trim().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const updateInquirySchema = z.object({
  status: z.nativeEnum(InquiryStatus).optional(),
  adminNote: z.string().trim().max(2000).nullable().optional(),
});

router.get('/counts', async (_req, res, next) => {
  try {
    const grouped = await prisma.inquiry.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const counts: Record<InquiryStatus, number> = {
      NEW: 0,
      CONTACTED: 0,
      CLOSED: 0,
    };
    for (const row of grouped) {
      counts[row.status] = row._count._all;
    }

    res.json({
      data: {
        ...counts,
        total: counts.NEW + counts.CONTACTED + counts.CLOSED,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const { page, limit, skip } = parsePagination(query);

    const where: Prisma.InquiryWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { phone: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
        { message: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to) {
        const toDate = new Date(query.to);
        if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
          toDate.setHours(23, 59, 59, 999);
        }
        where.createdAt.lte = toDate;
      }
    }

    const [total, inquiries] = await Promise.all([
      prisma.inquiry.count({ where }),
      prisma.inquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          product: { select: { id: true, name: true, slug: true } },
        },
      }),
    ]);

    res.json({
      data: inquiries,
      meta: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const inquiry = await prisma.inquiry.findUnique({
      where: { id: req.params.id },
      include: {
        product: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }
    res.json({ data: inquiry });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateInquirySchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.inquiry.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Inquiry not found');
    }

    const body = req.body as z.infer<typeof updateInquirySchema>;
    const updated = await prisma.inquiry.update({
      where: { id: existing.id },
      data: body,
      include: {
        product: { select: { id: true, name: true, slug: true } },
      },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.inquiry.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Inquiry not found');
    }
    await prisma.inquiry.delete({ where: { id: existing.id } });
    res.json({ data: { deleted: true, id: existing.id } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/to-customer', async (req, res, next) => {
  try {
    const inquiry = await prisma.inquiry.findUnique({ where: { id: req.params.id } });
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    const customer = await prisma.customer.create({
      data: {
        name: inquiry.name,
        phone: inquiry.phone,
        email: inquiry.email,
      },
    });

    res.status(201).json({ data: customer });
  } catch (err) {
    next(err);
  }
});

export default router;
