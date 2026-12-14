import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../lib/prisma';
import { signToken } from '../../lib/jwt';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
  },
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
}

router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const admin = await prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      throw new AppError(401, 'Invalid email or password');
    }

    const matches = await bcrypt.compare(password, admin.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Invalid email or password');
    }

    const token = signToken({ adminId: admin.id, email: admin.email });
    res.cookie('token', token, getCookieOptions());

    res.json({
      data: {
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    path: '/',
  });
  res.json({ data: { loggedOut: true } });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ data: req.admin });
});

router.post(
  '/change-password',
  requireAdmin,
  validate({ body: changePasswordSchema }),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
      const adminId = req.admin!.id;

      const admin = await prisma.admin.findUnique({
        where: { id: adminId },
      });
      if (!admin) {
        throw new AppError(404, 'Admin not found');
      }

      const matches = await bcrypt.compare(currentPassword, admin.passwordHash);
      if (!matches) {
        throw new AppError(400, 'Current password is incorrect');
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.admin.update({
        where: { id: adminId },
        data: { passwordHash },
      });

      res.json({ data: { changed: true } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
