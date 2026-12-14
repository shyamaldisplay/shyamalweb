import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many inquiries submitted. Please try again later.',
    },
  },
});

const indianPhoneRegex = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;

const createInquirySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => indianPhoneRegex.test(val), {
      message: 'Please provide a valid 10-digit Indian mobile number (optional +91)',
    }),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  message: z.string().trim().max(2000).optional(),
  productId: z.string().trim().min(1).optional(),
  website: z.string().optional(), // honeypot
});

router.post('/', inquiryLimiter, validate({ body: createInquirySchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createInquirySchema>;

    // Honeypot check: silently accept and drop if filled
    if (body.website && body.website.trim().length > 0) {
      res.status(201).json({
        data: {
          received: true,
        },
      });
      return;
    }

    if (body.productId) {
      const product = await prisma.product.findFirst({
        where: { id: body.productId, isActive: true },
        select: { id: true },
      });
      if (!product) {
        throw new AppError(404, 'Referenced product not found');
      }
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email ?? null,
        message: body.message ?? null,
        productId: body.productId ?? null,
      },
    });

    res.status(201).json({ data: inquiry });
  } catch (err) {
    next(err);
  }
});

export default router;
