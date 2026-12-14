import { Router } from 'express';
import { format, startOfMonth, subMonths } from 'date-fns';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { validate } from '../../middleware/validate';

const router = Router();

const dashboardQuerySchema = z.object({
  businessProfileId: z.string().trim().optional(),
});

router.get('/', validate({ query: dashboardQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof dashboardQuerySchema>;
    const profileFilter =
      query.businessProfileId && query.businessProfileId !== 'all'
        ? { businessProfileId: query.businessProfileId }
        : {};

    const now = new Date();
    const monthStart = startOfMonth(now);
    const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const fyStart = new Date(fyStartYear, 3, 1, 0, 0, 0, 0);
    const sixMonthsStart = startOfMonth(subMonths(now, 5));

    const [
      productsCount,
      activeProductsCount,
      categoriesCount,
      newInquiriesCount,
      totalInquiriesCount,
      customersCount,
      activeProfilesCount,
      thisMonthAgg,
      thisFyAgg,
      unpaidInvoices,
      lastInquiries,
      lastInvoices,
      recentIssuedInvoices,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.category.count(),
      prisma.inquiry.count({ where: { status: 'NEW' } }),
      prisma.inquiry.count(),
      prisma.customer.count(),
      prisma.businessProfile.count({ where: { isActive: true } }),
      prisma.invoice.aggregate({
        where: { status: 'ISSUED', invoiceDate: { gte: monthStart }, ...profileFilter },
        _sum: { grandTotal: true },
      }),
      prisma.invoice.aggregate({
        where: { status: 'ISSUED', invoiceDate: { gte: fyStart }, ...profileFilter },
        _sum: { grandTotal: true },
      }),
      prisma.invoice.findMany({
        where: {
          status: 'ISSUED',
          paymentStatus: { in: ['UNPAID', 'PARTIAL'] },
          ...profileFilter,
        },
        select: { grandTotal: true, amountPaid: true },
      }),
      prisma.inquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          product: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.invoice.findMany({
        where: profileFilter,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          businessProfile: { select: { id: true, label: true, gstin: true } },
        },
      }),
      prisma.invoice.findMany({
        where: { status: 'ISSUED', invoiceDate: { gte: sixMonthsStart }, ...profileFilter },
        select: { invoiceDate: true, grandTotal: true },
      }),
    ]);

    const outstandingAmount = unpaidInvoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.grandTotal - inv.amountPaid),
      0
    );

    const monthBuckets = new Map<string, { month: string; label: string; sales: number; count: number }>();
    for (let i = 5; i >= 0; i -= 1) {
      const d = startOfMonth(subMonths(now, i));
      const key = format(d, 'yyyy-MM');
      monthBuckets.set(key, {
        month: key,
        label: format(d, 'MMM yyyy'),
        sales: 0,
        count: 0,
      });
    }

    for (const inv of recentIssuedInvoices) {
      const key = format(new Date(inv.invoiceDate), 'yyyy-MM');
      const bucket = monthBuckets.get(key);
      if (bucket) {
        bucket.sales += inv.grandTotal;
        bucket.count += 1;
      }
    }

    res.json({
      data: {
        counts: {
          products: productsCount,
          activeProducts: activeProductsCount,
          categories: categoriesCount,
          newInquiries: newInquiriesCount,
          totalInquiries: totalInquiriesCount,
          customers: customersCount,
          businessProfiles: activeProfilesCount,
        },
        thisMonthSales: thisMonthAgg._sum.grandTotal ?? 0,
        thisFySales: thisFyAgg._sum.grandTotal ?? 0,
        outstandingAmount,
        lastInquiries,
        lastInvoices,
        monthlySales: Array.from(monthBuckets.values()),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
