import { Router } from 'express';
import { BusinessProfile, InvoiceStatus, PaymentMode, PaymentStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { calculateInvoiceTotals } from '../../lib/gst';
import { allocateInvoiceNumber } from '../../lib/invoiceNumber';
import { generateInvoicePdf } from '../../lib/pdf';
import { findStateByCode } from '../../lib/states';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const invoiceItemInputSchema = z
  .object({
    variantId: z.string().trim().min(1).optional(),
    description: z.string().trim().min(1).max(300).optional(),
    hsnCode: z.string().trim().max(20).nullable().optional(),
    unit: z.string().trim().min(1).max(30).optional(),
    quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    unitPrice: z.number().int().min(0, 'unitPrice must be non-negative integer paise').optional(),
  })
  .refine((item) => Boolean(item.variantId || item.description), {
    message: 'Each item must specify variantId or description',
  });

const createInvoiceSchema = z
  .object({
    businessProfileId: z.string().trim().min(1).optional(),
    customerId: z.string().trim().min(1).optional(),
    customerName: z.string().trim().min(1).max(200).optional(),
    customerPhone: z.string().trim().max(30).nullable().optional(),
    customerGstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(gstinRegex, 'Invalid customer GSTIN')
      .or(z.literal('').transform(() => null))
      .nullable()
      .optional(),
    customerAddress: z.string().trim().max(500).nullable().optional(),
    customerStateCode: z
      .string()
      .trim()
      .refine((c) => Boolean(findStateByCode(c)), { message: 'Invalid customerStateCode' })
      .or(z.literal('').transform(() => null))
      .nullable()
      .optional(),
    saveCustomer: z.boolean().optional().default(false),
    invoiceDate: z.coerce.date().optional(),
    dueDate: z.coerce.date().nullable().optional(),
    discount: z.number().int().min(0).optional().default(0),
    notes: z.string().trim().max(2000).nullable().optional(),
    terms: z.string().trim().max(3000).nullable().optional(),
    items: z.array(invoiceItemInputSchema).min(1, 'At least one invoice item is required'),
  })
  .refine((body) => Boolean(body.customerId || body.customerName), {
    message: 'Either customerId or customerName is required',
  });

const updateInvoiceSchema = z.object({
  businessProfileId: z.string().trim().min(1).optional(),
  customerId: z.string().trim().min(1).nullable().optional(),
  customerName: z.string().trim().min(1).max(200).optional(),
  customerPhone: z.string().trim().max(30).nullable().optional(),
  customerGstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, 'Invalid customer GSTIN')
    .or(z.literal('').transform(() => null))
    .nullable()
    .optional(),
  customerAddress: z.string().trim().max(500).nullable().optional(),
  customerStateCode: z
    .string()
    .trim()
    .refine((c) => Boolean(findStateByCode(c)), { message: 'Invalid customerStateCode' })
    .or(z.literal('').transform(() => null))
    .nullable()
    .optional(),
  saveCustomer: z.boolean().optional().default(false),
  invoiceDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().nullable().optional(),
  discount: z.number().int().min(0).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  terms: z.string().trim().max(3000).nullable().optional(),
  items: z.array(invoiceItemInputSchema).min(1).optional(),
});

const listQuerySchema = z.object({
  businessProfileId: z.string().trim().optional(),
  status: z.nativeEnum(InvoiceStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  customerId: z.string().trim().optional(),
  q: z.string().trim().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const cancelSchema = z.object({
  reason: z.string().trim().min(1, 'Cancellation reason is required').max(500),
});

const paymentSchema = z.object({
  amount: z.number().int().min(1, 'Payment amount must be a positive integer in paise'),
  mode: z.nativeEnum(PaymentMode),
  reference: z.string().trim().max(150).nullable().optional(),
  paidAt: z.coerce.date().optional(),
  note: z.string().trim().max(500).nullable().optional(),
});

type ItemInput = z.infer<typeof invoiceItemInputSchema>;

const profileSummarySelect = {
  id: true,
  label: true,
  legalName: true,
  tradeName: true,
  gstin: true,
  invoicePrefix: true,
  stateCode: true,
  state: true,
} as const;

function formatCustomerAddress(customer: {
  addressLine: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
}): string | null {
  const parts = [
    customer.addressLine,
    [customer.city, customer.state, customer.pincode].filter(Boolean).join(', '),
  ].filter((p) => p && p.trim().length > 0);
  return parts.length > 0 ? parts.join(', ') : null;
}

function formatProfileAddress(profile: BusinessProfile): string {
  return [
    profile.addressLine1,
    profile.addressLine2,
    [profile.city, profile.state, profile.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');
}

function buildSellerSnapshot(profile: BusinessProfile) {
  return {
    sellerLegalName: profile.legalName,
    sellerTradeName: profile.tradeName ?? null,
    sellerGstin: profile.gstin,
    sellerAddress: formatProfileAddress(profile),
    sellerStateCode: profile.stateCode,
    sellerPan: profile.pan ?? null,
    sellerBankDetails: {
      bankName: profile.bankName ?? null,
      bankAccountNo: profile.bankAccountNo ?? null,
      bankIfsc: profile.bankIfsc ?? null,
      bankBranch: profile.bankBranch ?? null,
    },
    sellerUpiId: profile.upiId ?? null,
    sellerLogoUrl: profile.logoUrl ?? null,
  };
}

async function getGlobalGstRate(tx: Prisma.TransactionClient): Promise<number> {
  const settings = await tx.businessSettings.findUnique({
    where: { id: 1 },
    select: { gstRate: true },
  });
  return settings?.gstRate ?? 18;
}

async function resolveBillingProfile(
  tx: Prisma.TransactionClient,
  businessProfileId?: string | null
): Promise<BusinessProfile> {
  if (businessProfileId) {
    const profile = await tx.businessProfile.findUnique({ where: { id: businessProfileId } });
    if (!profile) {
      throw new AppError(404, 'Billing profile not found');
    }
    if (!profile.isActive) {
      throw new AppError(409, `Billing profile "${profile.label}" is inactive`);
    }
    return profile;
  }

  const defaultProfile =
    (await tx.businessProfile.findFirst({
      where: { isDefault: true, isActive: true },
    })) ??
    (await tx.businessProfile.findFirst({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }));

  if (!defaultProfile) {
    throw new AppError(
      409,
      'No active billing profile found. Add a billing profile in Settings first.'
    );
  }

  return defaultProfile;
}

async function resolveInvoicePayload(
  tx: Prisma.TransactionClient,
  params: {
    businessProfileId?: string | null;
    customerId?: string | null;
    customerName?: string;
    customerPhone?: string | null;
    customerGstin?: string | null;
    customerAddress?: string | null;
    customerStateCode?: string | null;
    saveCustomer?: boolean;
    discount: number;
    items: ItemInput[];
  }
) {
  const variantIds = params.items
    .map((i) => i.variantId)
    .filter((id): id is string => Boolean(id));

  const [profile, customer, variants, globalGstRate] = await Promise.all([
    resolveBillingProfile(tx, params.businessProfileId),
    params.customerId ? tx.customer.findUnique({ where: { id: params.customerId } }) : Promise.resolve(null),
    variantIds.length
      ? tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: { product: true },
        })
      : Promise.resolve([]),
    getGlobalGstRate(tx),
  ]);
  const businessStateCode = profile.stateCode;

  let customerId = params.customerId ?? null;
  let customerName = params.customerName ?? '';
  let customerPhone = params.customerPhone ?? null;
  let customerGstin = params.customerGstin ?? null;
  let customerAddress = params.customerAddress ?? null;
  let customerStateCode = params.customerStateCode ?? null;

  if (customerId) {
    if (!customer) {
      throw new AppError(404, 'Customer not found');
    }
    customerName = params.customerName ?? customer.name;
    customerPhone = params.customerPhone !== undefined ? params.customerPhone : customer.phone;
    customerGstin = params.customerGstin !== undefined ? params.customerGstin : customer.gstin;
    customerAddress =
      params.customerAddress !== undefined
        ? params.customerAddress
        : formatCustomerAddress(customer);
    customerStateCode =
      params.customerStateCode !== undefined ? params.customerStateCode : customer.stateCode;
  } else {
    if (!customerName.trim()) {
      throw new AppError(400, 'customerName is required when customerId is omitted');
    }
    if (params.saveCustomer) {
      const stateInfo = customerStateCode ? findStateByCode(customerStateCode) : undefined;
      const newCustomer = await tx.customer.create({
        data: {
          name: customerName,
          phone: customerPhone,
          gstin: customerGstin,
          addressLine: customerAddress,
          stateCode: customerStateCode,
          state: stateInfo?.name ?? null,
        },
      });
      customerId = newCustomer.id;
    }
  }

  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const resolvedLines = params.items.map((item) => {
    if (item.variantId) {
      const variant = variantMap.get(item.variantId);
      if (!variant) {
        throw new AppError(404, `Product variant "${item.variantId}" not found`);
      }
      const unitPrice = item.unitPrice ?? variant.price;
      if (unitPrice === null || unitPrice === undefined) {
        throw new AppError(
          400,
          `Variant "${variant.label}" has no price set; provide an explicit unitPrice`
        );
      }
      return {
        productId: variant.productId,
        variantId: variant.id,
        description: item.description ?? `${variant.product.name} - ${variant.label}`,
        hsnCode: item.hsnCode !== undefined ? item.hsnCode : variant.product.hsnCode,
        unit: item.unit ?? variant.product.unit,
        quantity: item.quantity,
        unitPrice,
        gstRate: globalGstRate,
      };
    }

    if (!item.description) {
      throw new AppError(400, 'Custom invoice items require a description');
    }
    if (item.unitPrice === undefined) {
      throw new AppError(400, `Custom item "${item.description}" requires unitPrice`);
    }

    return {
      productId: null,
      variantId: null,
      description: item.description,
      hsnCode: item.hsnCode ?? null,
      unit: item.unit ?? 'pcs',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      gstRate: globalGstRate,
    };
  });

  let calc;
  try {
    calc = calculateInvoiceTotals({
      items: resolvedLines.map((l) => ({
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        gstRate: l.gstRate,
      })),
      discount: params.discount,
      customerStateCode,
      businessStateCode,
    });
  } catch (err) {
    throw new AppError(400, err instanceof Error ? err.message : 'Invalid invoice math');
  }

  return {
    profile,
    sellerSnapshot: buildSellerSnapshot(profile),
    customerId,
    customerName,
    customerPhone,
    customerGstin,
    customerAddress,
    customerStateCode,
    calc,
    items: resolvedLines.map((line, index) => ({
      productId: line.productId,
      variantId: line.variantId,
      description: line.description,
      hsnCode: line.hsnCode,
      unit: line.unit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      gstRate: line.gstRate,
      lineTotal: calc.items[index].lineTotal,
      taxableValue: calc.items[index].taxableValue,
      cgst: calc.items[index].cgst,
      sgst: calc.items[index].sgst,
      igst: calc.items[index].igst,
      sortOrder: index,
    })),
  };
}

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const query = req.query as unknown as z.infer<typeof listQuerySchema>;
    const { page, limit, skip } = parsePagination(query);

    const where: Prisma.InvoiceWhereInput = {};
    if (query.businessProfileId && query.businessProfileId !== 'all') {
      where.businessProfileId = query.businessProfileId;
    }
    if (query.status) where.status = query.status;
    if (query.paymentStatus) where.paymentStatus = query.paymentStatus;
    if (query.customerId) where.customerId = query.customerId;
    if (query.q) {
      where.OR = [
        { invoiceNo: { contains: query.q, mode: 'insensitive' } },
        { customerName: { contains: query.q, mode: 'insensitive' } },
        { sellerGstin: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.from || query.to) {
      where.invoiceDate = {};
      if (query.from) where.invoiceDate.gte = new Date(query.from);
      if (query.to) {
        const toDate = new Date(query.to);
        if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
          toDate.setHours(23, 59, 59, 999);
        }
        where.invoiceDate.lte = toDate;
      }
    }

    const [total, invoices] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
        orderBy: [{ invoiceDate: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: {
          businessProfile: { select: profileSummarySelect },
          customer: { select: { id: true, name: true, phone: true } },
          _count: { select: { items: true, payments: true } },
        },
      }),
    ]);

    res.json({
      data: invoices,
      meta: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createInvoiceSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createInvoiceSchema>;

    const created = await prisma.$transaction(async (tx) => {
      const prepared = await resolveInvoicePayload(tx, {
        businessProfileId: body.businessProfileId,
        customerId: body.customerId,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        customerGstin: body.customerGstin,
        customerAddress: body.customerAddress,
        customerStateCode: body.customerStateCode,
        saveCustomer: body.saveCustomer,
        discount: body.discount,
        items: body.items,
      });

      return tx.invoice.create({
        data: {
          status: 'DRAFT',
          paymentStatus: 'UNPAID',
          invoiceDate: body.invoiceDate ?? new Date(),
          dueDate: body.dueDate ?? null,
          businessProfileId: prepared.profile.id,
          ...prepared.sellerSnapshot,
          customerId: prepared.customerId,
          customerName: prepared.customerName,
          customerPhone: prepared.customerPhone,
          customerGstin: prepared.customerGstin,
          customerAddress: prepared.customerAddress,
          customerStateCode: prepared.customerStateCode,
          placeOfSupplyCode: prepared.calc.placeOfSupplyCode,
          isInterState: prepared.calc.isInterState,
          subtotal: prepared.calc.subtotal,
          discount: prepared.calc.discount,
          taxableTotal: prepared.calc.taxableTotal,
          cgstTotal: prepared.calc.cgstTotal,
          sgstTotal: prepared.calc.sgstTotal,
          igstTotal: prepared.calc.igstTotal,
          roundOff: prepared.calc.roundOff,
          grandTotal: prepared.calc.grandTotal,
          notes: body.notes ?? null,
          terms: body.terms !== undefined ? body.terms : prepared.profile.invoiceTerms ?? null,
          items: {
            create: prepared.items,
          },
        },
        include: {
          businessProfile: { select: profileSummarySelect },
          items: { orderBy: { sortOrder: 'asc' } },
          payments: true,
          customer: true,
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
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        businessProfile: { select: profileSummarySelect },
        items: { orderBy: { sortOrder: 'asc' } },
        payments: { orderBy: { paidAt: 'asc' } },
        customer: true,
      },
    });
    if (!invoice) {
      throw new AppError(404, 'Invoice not found');
    }
    res.json({ data: invoice });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ body: updateInvoiceSchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const body = req.body as z.infer<typeof updateInvoiceSchema>;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.invoice.findUnique({
        where: { id },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
      if (!existing) {
        throw new AppError(404, 'Invoice not found');
      }
      if (existing.status !== 'DRAFT') {
        throw new AppError(409, 'Only DRAFT invoices can be edited');
      }

      const itemsToUse: ItemInput[] =
        body.items ??
        existing.items.map((item) => ({
          variantId: item.variantId ?? undefined,
          description: item.description,
          hsnCode: item.hsnCode,
          unit: item.unit,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        }));

      const prepared = await resolveInvoicePayload(tx, {
        businessProfileId:
          body.businessProfileId !== undefined
            ? body.businessProfileId
            : existing.businessProfileId,
        customerId: body.customerId !== undefined ? body.customerId : existing.customerId,
        customerName: body.customerName ?? existing.customerName,
        customerPhone: body.customerPhone !== undefined ? body.customerPhone : existing.customerPhone,
        customerGstin: body.customerGstin !== undefined ? body.customerGstin : existing.customerGstin,
        customerAddress:
          body.customerAddress !== undefined ? body.customerAddress : existing.customerAddress,
        customerStateCode:
          body.customerStateCode !== undefined ? body.customerStateCode : existing.customerStateCode,
        saveCustomer: body.saveCustomer,
        discount: body.discount ?? existing.discount,
        items: itemsToUse,
      });

      await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });

      return tx.invoice.update({
        where: { id: existing.id },
        data: {
          invoiceDate: body.invoiceDate ?? existing.invoiceDate,
          dueDate: body.dueDate !== undefined ? body.dueDate : existing.dueDate,
          businessProfileId: prepared.profile.id,
          ...prepared.sellerSnapshot,
          customerId: prepared.customerId,
          customerName: prepared.customerName,
          customerPhone: prepared.customerPhone,
          customerGstin: prepared.customerGstin,
          customerAddress: prepared.customerAddress,
          customerStateCode: prepared.customerStateCode,
          placeOfSupplyCode: prepared.calc.placeOfSupplyCode,
          isInterState: prepared.calc.isInterState,
          subtotal: prepared.calc.subtotal,
          discount: prepared.calc.discount,
          taxableTotal: prepared.calc.taxableTotal,
          cgstTotal: prepared.calc.cgstTotal,
          sgstTotal: prepared.calc.sgstTotal,
          igstTotal: prepared.calc.igstTotal,
          roundOff: prepared.calc.roundOff,
          grandTotal: prepared.calc.grandTotal,
          notes: body.notes !== undefined ? body.notes : existing.notes,
          terms: body.terms !== undefined ? body.terms : existing.terms,
          items: {
            create: prepared.items,
          },
        },
        include: {
          businessProfile: { select: profileSummarySelect },
          items: { orderBy: { sortOrder: 'asc' } },
          payments: { orderBy: { paidAt: 'asc' } },
          customer: true,
        },
      });
    }, { maxWait: 30000, timeout: 60000 });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'Invoice not found');
    }
    if (existing.status !== 'DRAFT') {
      throw new AppError(409, 'Only DRAFT invoices can be deleted');
    }

    await prisma.invoice.delete({ where: { id: existing.id } });
    res.json({ data: { deleted: true, id: existing.id } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/issue', async (req, res, next) => {
  try {
    const id = req.params.id as string;

    const { issuedId, warnings } = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.invoice.findUnique({
          where: { id },
          include: {
            items: { orderBy: { sortOrder: 'asc' } },
          },
        });
        if (!existing) {
          throw new AppError(404, 'Invoice not found');
        }
        if (existing.status !== 'DRAFT') {
          throw new AppError(409, 'Only DRAFT invoices can be issued');
        }
        if (existing.items.length === 0 || existing.grandTotal <= 0) {
          throw new AppError(400, 'Invoice must have at least one item and grandTotal > 0 to be issued');
        }
        if (!existing.businessProfileId) {
          throw new AppError(409, 'Invoice has no billing profile assigned');
        }

        const profile = await tx.businessProfile.findUnique({
          where: { id: existing.businessProfileId },
        });
        if (!profile || !profile.isActive) {
          throw new AppError(
            409,
            'Cannot issue invoice: the assigned billing profile is missing or inactive'
          );
        }

        const globalGstRate = await getGlobalGstRate(tx);
        const calc = calculateInvoiceTotals({
          items: existing.items.map((item) => ({
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            gstRate: globalGstRate,
          })),
          discount: existing.discount,
          customerStateCode: existing.customerStateCode,
          businessStateCode: profile.stateCode,
        });

        if (calc.grandTotal <= 0) {
          throw new AppError(400, 'Invoice must have grandTotal > 0 to be issued');
        }

        const { invoiceNo, financialYear } = await allocateInvoiceNumber(
          tx,
          profile.id,
          profile.invoicePrefix,
          existing.invoiceDate
        );

        const warningsList: string[] = [];
        if (!profile.bankName || !profile.bankAccountNo) {
          warningsList.push('Bank details not set on billing profile');
        }
        if (!profile.logoUrl) {
          warningsList.push('Logo not set on billing profile');
        }
        if (invoiceNo.length > 16) {
          warningsList.push(`Invoice number "${invoiceNo}" exceeds 16 characters`);
        }

        for (let idx = 0; idx < existing.items.length; idx += 1) {
          const item = existing.items[idx];
          const computed = calc.items[idx];
          await tx.invoiceItem.update({
            where: { id: item.id },
            data: {
              gstRate: globalGstRate,
              lineTotal: computed.lineTotal,
              taxableValue: computed.taxableValue,
              cgst: computed.cgst,
              sgst: computed.sgst,
              igst: computed.igst,
            },
          });
        }

        await tx.invoice.update({
          where: { id: existing.id },
          data: {
            status: 'ISSUED',
            invoiceNo,
            financialYear,
            issuedAt: new Date(),
            ...buildSellerSnapshot(profile),
            placeOfSupplyCode: calc.placeOfSupplyCode,
            isInterState: calc.isInterState,
            subtotal: calc.subtotal,
            discount: calc.discount,
            taxableTotal: calc.taxableTotal,
            cgstTotal: calc.cgstTotal,
            sgstTotal: calc.sgstTotal,
            igstTotal: calc.igstTotal,
            roundOff: calc.roundOff,
            grandTotal: calc.grandTotal,
          },
          select: { id: true },
        });

        return { issuedId: existing.id, warnings: warningsList };
      },
      { maxWait: 30000, timeout: 60000 }
    );

    const issued = await prisma.invoice.findUnique({
      where: { id: issuedId },
      include: {
        businessProfile: { select: profileSummarySelect },
        items: { orderBy: { sortOrder: 'asc' } },
        payments: { orderBy: { paidAt: 'asc' } },
        customer: true,
      },
    });

    res.json({
      data: issued,
      warnings,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', validate({ body: cancelSchema }), async (req, res, next) => {
  try {
    const id = req.params.id as string;
    const { reason } = req.body as z.infer<typeof cancelSchema>;

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Invoice not found');
    }
    if (existing.status !== 'ISSUED') {
      throw new AppError(409, 'Only ISSUED invoices can be cancelled');
    }

    const cancelled = await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        status: 'CANCELLED',
        cancelReason: reason,
        cancelledAt: new Date(),
      },
      include: {
        businessProfile: { select: profileSummarySelect },
        items: { orderBy: { sortOrder: 'asc' } },
        payments: { orderBy: { paidAt: 'asc' } },
        customer: true,
      },
    });

    res.json({ data: cancelled });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const duplicated = await prisma.$transaction(async (tx) => {
      const existing = await tx.invoice.findUnique({
        where: { id: req.params.id },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
      if (!existing) {
        throw new AppError(404, 'Invoice not found');
      }

      let profile: BusinessProfile | null = null;
      if (existing.businessProfileId) {
        const candidate = await tx.businessProfile.findUnique({
          where: { id: existing.businessProfileId },
        });
        if (candidate?.isActive) profile = candidate;
      }
      if (!profile) {
        profile = await resolveBillingProfile(tx, null);
      }

      const globalGstRate = await getGlobalGstRate(tx);
      const calc = calculateInvoiceTotals({
        items: existing.items.map((i) => ({
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          gstRate: globalGstRate,
        })),
        discount: existing.discount,
        customerStateCode: existing.customerStateCode,
        businessStateCode: profile.stateCode,
      });

      return tx.invoice.create({
        data: {
          status: 'DRAFT',
          paymentStatus: 'UNPAID',
          invoiceDate: new Date(),
          dueDate: null,
          businessProfileId: profile.id,
          ...buildSellerSnapshot(profile),
          customerId: existing.customerId,
          customerName: existing.customerName,
          customerPhone: existing.customerPhone,
          customerGstin: existing.customerGstin,
          customerAddress: existing.customerAddress,
          customerStateCode: existing.customerStateCode,
          placeOfSupplyCode: calc.placeOfSupplyCode,
          isInterState: calc.isInterState,
          subtotal: calc.subtotal,
          discount: calc.discount,
          taxableTotal: calc.taxableTotal,
          cgstTotal: calc.cgstTotal,
          sgstTotal: calc.sgstTotal,
          igstTotal: calc.igstTotal,
          roundOff: calc.roundOff,
          grandTotal: calc.grandTotal,
          amountPaid: 0,
          notes: existing.notes,
          terms: existing.terms ?? profile.invoiceTerms ?? null,
          items: {
            create: existing.items.map((item, idx) => ({
              productId: item.productId,
              variantId: item.variantId,
              description: item.description,
              hsnCode: item.hsnCode,
              unit: item.unit,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              gstRate: globalGstRate,
              lineTotal: calc.items[idx].lineTotal,
              taxableValue: calc.items[idx].taxableValue,
              cgst: calc.items[idx].cgst,
              sgst: calc.items[idx].sgst,
              igst: calc.items[idx].igst,
              sortOrder: item.sortOrder,
            })),
          },
        },
        include: {
          businessProfile: { select: profileSummarySelect },
          items: { orderBy: { sortOrder: 'asc' } },
          payments: true,
          customer: true,
        },
      });
    }, { maxWait: 30000, timeout: 60000 });

    res.status(201).json({ data: duplicated });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/pdf', async (req, res, next) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        businessProfile: true,
      },
    });

    if (!invoice) {
      throw new AppError(404, 'Invoice not found');
    }

    const pdfBuffer = await generateInvoicePdf(invoice);
    const filename = (invoice.invoiceNo || `draft-${invoice.id}`).replace(/[^a-zA-Z0-9_-]/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/payments', validate({ body: paymentSchema }), async (req, res, next) => {
  try {
    const invoiceId = req.params.id as string;
    const body = req.body as z.infer<typeof paymentSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) {
        throw new AppError(404, 'Invoice not found');
      }
      if (invoice.status !== 'ISSUED') {
        throw new AppError(409, 'Payments can only be recorded on ISSUED invoices');
      }

      const balance = invoice.grandTotal - invoice.amountPaid;
      if (body.amount > balance) {
        throw new AppError(400, 'Payment amount exceeds remaining invoice balance');
      }

      const payment = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: body.amount,
          mode: body.mode,
          reference: body.reference ?? null,
          paidAt: body.paidAt ?? new Date(),
          note: body.note ?? null,
        },
      });

      const agg = await tx.payment.aggregate({
        where: { invoiceId: invoice.id },
        _sum: { amount: true },
      });
      const amountPaid = agg._sum.amount ?? 0;
      const paymentStatus: PaymentStatus =
        amountPaid <= 0 ? 'UNPAID' : amountPaid >= invoice.grandTotal ? 'PAID' : 'PARTIAL';

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: { amountPaid, paymentStatus },
        include: {
          payments: { orderBy: { paidAt: 'asc' } },
        },
      });

      return { payment, invoice: updatedInvoice };
    }, { maxWait: 30000, timeout: 60000 });

    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
