import { NextFunction, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { verifyToken } from '../lib/jwt';
import { AppError } from './error';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string | null;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    let token: string | undefined = req.cookies?.token;

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      }
    }

    if (!token) {
      throw new AppError(401, 'Authentication required');
    }

    let payload: { adminId: string; email: string };
    try {
      payload = verifyToken(token);
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token');
    }

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { id: true, email: true, name: true },
    });

    if (!admin) {
      throw new AppError(401, 'Admin account not found');
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}
