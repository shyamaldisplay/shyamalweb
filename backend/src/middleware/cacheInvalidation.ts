import { NextFunction, Request, Response } from 'express';
import { publicCache } from '../lib/cache';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function attachInvalidation(res: Response) {
  const origEnd = res.end.bind(res);
  let done = false;
  res.end = ((...args: Parameters<Response['end']>) => {
    if (!done && res.statusCode >= 200 && res.statusCode < 400) {
      done = true;
      publicCache.invalidateAll();
    }
    return origEnd(...args);
  }) as Response['end'];
}

export function invalidatePublicCacheOnWrite(req: Request, res: Response, next: NextFunction) {
  if (WRITE_METHODS.has(req.method.toUpperCase())) {
    attachInvalidation(res);
  }
  next();
}

export function invalidatePublicCacheOnDelete(req: Request, res: Response, next: NextFunction) {
  if (req.method.toUpperCase() === 'DELETE') {
    attachInvalidation(res);
  }
  next();
}
