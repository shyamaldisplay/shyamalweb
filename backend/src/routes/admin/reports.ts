import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { endOfMonth, format, parse, startOfMonth } from 'date-fns';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { validate } from '../../middleware/validate';
import { formatPaiseToRupees } from '../../lib/gst';

const router = Router();

const baseFilterSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  businessProfileId: z.string().trim().optional(),
});

const salesQuerySchema = baseFilterSchema.extend({
  groupBy: z.enum(['day', 'month']).optional().default('month'),
});

const gstQuerySchema = baseFilterSchema.extend({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'month must be YYYY-MM').optional(),
});

const topProductsSchema = baseFilterSchema.extend({
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

const outstandingSchema = z.object({
  businessProfileId: z.string().trim().optional(),
});

function buildProfileFilter(businessProfileId?: string): { businessProfileId?: string } {
  if (!businessProfileId || businessProfileId === 'all') return {};
  return { businessProfileId };
}

function buildDateFilter(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined;
  const filter: Prisma.DateTimeFilter = {};
  if (from) {
    filter.gte = new Date(from);
  }
  if (to) {
    const toDate = new Date(to);
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      toDate.setHours(23, 59, 59, 999);
    }
    filter.lte = toDate;
  }
  return filter;
}

function escapeCsv(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.get('/sales', validate({ query: salesQuerySchema }), async (req, res, next) => {
  try {
    const { from, to, groupBy, businessProfileId } =
      req.query as unknown as z.infer<typeof salesQuerySchema>;
    const dateFilter = buildDateFilter(from, to);

    const invoices = await prisma.invoice.findMany({
      where: {
        status: 'ISSUED',
        ...buildProfileFilter(businessProfileId),
        ...(dateFilter ? { invoiceDate: dateFilter } : {}),
      },
      orderBy: { invoiceDate: 'asc' },
    });

    const totals = {
      count: invoices.length,
      subtotal: 0,
      discount: 0,
      taxableTotal: 0,
      cgstTotal: 0,
      sgstTotal: 0,
      igstTotal: 0,
      grandTotal: 0,
    };

    const seriesMap = new Map<
      string,
      { period: string; count: number; taxableTotal: number; taxTotal: number; grandTotal: number }
    >();

    for (const inv of invoices) {
      totals.subtotal += inv.subtotal;
      totals.discount += inv.discount;
      totals.taxableTotal += inv.taxableTotal;
      totals.cgstTotal += inv.cgstTotal;
      totals.sgstTotal += inv.sgstTotal;
      totals.igstTotal += inv.igstTotal;
      totals.grandTotal += inv.grandTotal;

      const key =
        groupBy === 'day'
          ? format(new Date(inv.invoiceDate), 'yyyy-MM-dd')
          : format(new Date(inv.invoiceDate), 'yyyy-MM');

      const existing = seriesMap.get(key) ?? {
        period: key,
        count: 0,
        taxableTotal: 0,
        taxTotal: 0,
        grandTotal: 0,
      };
      existing.count += 1;
      existing.taxableTotal += inv.taxableTotal;
      existing.taxTotal += inv.cgstTotal + inv.sgstTotal + inv.igstTotal;
      existing.grandTotal += inv.grandTotal;
      seriesMap.set(key, existing);
    }

    res.json({
      data: {
        totals,
        series: Array.from(seriesMap.values()),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/gst', validate({ query: gstQuerySchema }), async (req, res, next) => {
  try {
    const { month, from, to, businessProfileId } =
      req.query as unknown as z.infer<typeof gstQuerySchema>;

    let dateFilter: Prisma.DateTimeFilter | undefined;
    if (month) {
      const parsed = parse(month, 'yyyy-MM', new Date());
      dateFilter = {
        gte: startOfMonth(parsed),
        lte: endOfMonth(parsed),
      };
    } else {
      dateFilter = buildDateFilter(from, to);
    }

    const invoices = await prisma.invoice.findMany({
      where: {
        status: 'ISSUED',
        ...buildProfileFilter(businessProfileId),
        ...(dateFilter ? { invoiceDate: dateFilter } : {}),
      },
      include: {
        items: true,
        businessProfile: {
          select: { id: true, label: true, legalName: true, gstin: true },
        },
      },
      orderBy: { invoiceDate: 'asc' },
    });

    const summary = {
      invoiceCount: invoices.length,
      taxableTotal: 0,
      cgstTotal: 0,
      sgstTotal: 0,
      igstTotal: 0,
      totalTax: 0,
      grandTotal: 0,
    };

    const rateMap = new Map<
      number,
      {
        gstRate: number;
        taxableValue: number;
        cgst: number;
        sgst: number;
        igst: number;
        totalTax: number;
      }
    >();

    const profileMap = new Map<
      string,
      {
        businessProfileId: string | null;
        label: string;
        gstin: string | null;
        invoiceCount: number;
        taxableTotal: number;
        cgstTotal: number;
        sgstTotal: number;
        igstTotal: number;
        totalTax: number;
        grandTotal: number;
      }
    >();

    for (const inv of invoices) {
      const taxForInv = inv.cgstTotal + inv.sgstTotal + inv.igstTotal;
      summary.taxableTotal += inv.taxableTotal;
      summary.cgstTotal += inv.cgstTotal;
      summary.sgstTotal += inv.sgstTotal;
      summary.igstTotal += inv.igstTotal;
      summary.totalTax += taxForInv;
      summary.grandTotal += inv.grandTotal;

      const gstin = inv.sellerGstin ?? inv.businessProfile?.gstin ?? null;
      const pKey = `${inv.businessProfileId ?? 'none'}:${gstin ?? ''}`;
      const pEntry = profileMap.get(pKey) ?? {
        businessProfileId: inv.businessProfileId,
        label: inv.businessProfile?.label ?? inv.sellerLegalName ?? 'Unassigned',
        gstin,
        invoiceCount: 0,
        taxableTotal: 0,
        cgstTotal: 0,
        sgstTotal: 0,
        igstTotal: 0,
        totalTax: 0,
        grandTotal: 0,
      };
      pEntry.invoiceCount += 1;
      pEntry.taxableTotal += inv.taxableTotal;
      pEntry.cgstTotal += inv.cgstTotal;
      pEntry.sgstTotal += inv.sgstTotal;
      pEntry.igstTotal += inv.igstTotal;
      pEntry.totalTax += taxForInv;
      pEntry.grandTotal += inv.grandTotal;
      profileMap.set(pKey, pEntry);

      for (const item of inv.items) {
        const entry = rateMap.get(item.gstRate) ?? {
          gstRate: item.gstRate,
          taxableValue: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalTax: 0,
        };
        entry.taxableValue += item.taxableValue;
        entry.cgst += item.cgst;
        entry.sgst += item.sgst;
        entry.igst += item.igst;
        entry.totalTax += item.cgst + item.sgst + item.igst;
        rateMap.set(item.gstRate, entry);
      }
    }

    const rateBreakup = Array.from(rateMap.values()).sort((a, b) => a.gstRate - b.gstRate);
    const profileBreakup = Array.from(profileMap.values());

    res.json({
      data: {
        summary,
        rateBreakup,
        profileBreakup,
        invoices,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/top-products', validate({ query: topProductsSchema }), async (req, res, next) => {
  try {
    const { from, to, limit, businessProfileId } =
      req.query as unknown as z.infer<typeof topProductsSchema>;
    const dateFilter = buildDateFilter(from, to);

    const items = await prisma.invoiceItem.findMany({
      where: {
        invoice: {
          status: 'ISSUED',
          ...buildProfileFilter(businessProfileId),
          ...(dateFilter ? { invoiceDate: dateFilter } : {}),
        },
      },
      select: {
        productId: true,
        description: true,
        quantity: true,
        lineTotal: true,
      },
    });

    const grouped = new Map<
      string,
      { productId: string | null; description: string; quantity: number; revenue: number }
    >();

    for (const item of items) {
      const key = item.productId || `custom:${item.description}`;
      const entry = grouped.get(key) ?? {
        productId: item.productId,
        description: item.description,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += item.quantity;
      entry.revenue += item.lineTotal;
      grouped.set(key, entry);
    }

    const top = Array.from(grouped.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit);

    res.json({ data: top });
  } catch (err) {
    next(err);
  }
});

router.get('/outstanding', validate({ query: outstandingSchema }), async (req, res, next) => {
  try {
    const { businessProfileId } = req.query as unknown as z.infer<typeof outstandingSchema>;

    const invoices = await prisma.invoice.findMany({
      where: {
        status: 'ISSUED',
        paymentStatus: { in: ['UNPAID', 'PARTIAL'] },
        ...buildProfileFilter(businessProfileId),
      },
      include: {
        customer: {
          select: { id: true, name: true, phone: true, gstin: true },
        },
      },
      orderBy: { invoiceDate: 'asc' },
    });

    const customerMap = new Map<
      string,
      {
        customerId: string | null;
        customerName: string;
        customerPhone: string | null;
        customerGstin: string | null;
        totalBilled: number;
        totalPaid: number;
        balance: number;
        invoices: Array<{
          id: string;
          invoiceNo: string | null;
          invoiceDate: Date;
          dueDate: Date | null;
          grandTotal: number;
          amountPaid: number;
          balance: number;
          paymentStatus: string;
        }>;
      }
    >();

    for (const inv of invoices) {
      const balance = Math.max(0, inv.grandTotal - inv.amountPaid);
      if (balance <= 0) continue;

      const key = inv.customerId || `inline:${inv.customerName}:${inv.customerPhone ?? ''}`;
      const entry = customerMap.get(key) ?? {
        customerId: inv.customerId,
        customerName: inv.customer?.name ?? inv.customerName,
        customerPhone: inv.customer?.phone ?? inv.customerPhone,
        customerGstin: inv.customer?.gstin ?? inv.customerGstin,
        totalBilled: 0,
        totalPaid: 0,
        balance: 0,
        invoices: [],
      };

      entry.totalBilled += inv.grandTotal;
      entry.totalPaid += inv.amountPaid;
      entry.balance += balance;
      entry.invoices.push({
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        grandTotal: inv.grandTotal,
        amountPaid: inv.amountPaid,
        balance,
        paymentStatus: inv.paymentStatus,
      });

      customerMap.set(key, entry);
    }

    const data = Array.from(customerMap.values()).sort((a, b) => b.balance - a.balance);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.get('/invoices.csv', validate({ query: baseFilterSchema }), async (req, res, next) => {
  try {
    const { from, to, businessProfileId } =
      req.query as unknown as z.infer<typeof baseFilterSchema>;
    const dateFilter = buildDateFilter(from, to);

    const invoices = await prisma.invoice.findMany({
      where: {
        status: 'ISSUED',
        ...buildProfileFilter(businessProfileId),
        ...(dateFilter ? { invoiceDate: dateFilter } : {}),
      },
      include: {
        businessProfile: { select: { label: true, gstin: true } },
      },
      orderBy: { invoiceDate: 'asc' },
    });

    const headers = [
      'Invoice No',
      'Seller GSTIN',
      'Billing Profile',
      'Invoice Date',
      'Customer Name',
      'Customer GSTIN',
      'Place of Supply',
      'Payment Status',
      'Subtotal (Rs)',
      'Discount (Rs)',
      'Taxable (Rs)',
      'CGST (Rs)',
      'SGST (Rs)',
      'IGST (Rs)',
      'Round Off (Rs)',
      'Grand Total (Rs)',
      'Amount Paid (Rs)',
      'Balance (Rs)',
    ];

    const lines = [headers.map(escapeCsv).join(',')];

    for (const inv of invoices) {
      const balance = Math.max(0, inv.grandTotal - inv.amountPaid);
      lines.push(
        [
          inv.invoiceNo,
          inv.sellerGstin ?? inv.businessProfile?.gstin ?? '',
          inv.businessProfile?.label ?? inv.sellerLegalName ?? '',
          format(new Date(inv.invoiceDate), 'yyyy-MM-dd'),
          inv.customerName,
          inv.customerGstin,
          inv.placeOfSupplyCode,
          inv.paymentStatus,
          formatPaiseToRupees(inv.subtotal),
          formatPaiseToRupees(inv.discount),
          formatPaiseToRupees(inv.taxableTotal),
          formatPaiseToRupees(inv.cgstTotal),
          formatPaiseToRupees(inv.sgstTotal),
          formatPaiseToRupees(inv.igstTotal),
          formatPaiseToRupees(inv.roundOff),
          formatPaiseToRupees(inv.grandTotal),
          formatPaiseToRupees(inv.amountPaid),
          formatPaiseToRupees(balance),
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="invoices.csv"');
    res.send(lines.join('\r\n'));
  } catch (err) {
    next(err);
  }
});

export default router;
