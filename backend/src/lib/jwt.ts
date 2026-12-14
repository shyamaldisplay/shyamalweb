import jwt from 'jsonwebtoken';

export interface AdminTokenPayload {
  adminId: string;
  email: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

export function signToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): AdminTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded !== 'object' || decoded === null || !('adminId' in decoded) || !('email' in decoded)) {
    throw new Error('Invalid token payload');
  }
  return {
    adminId: String(decoded.adminId),
    email: String(decoded.email),
  };
}
