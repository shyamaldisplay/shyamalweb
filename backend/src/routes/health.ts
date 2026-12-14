import { Router } from 'express';
import prisma, { withDbRetry } from '../lib/prisma';
import cloudinary from '../lib/cloudinary';

const router = Router();

interface ReadySnapshot {
  ok: boolean;
  db: boolean;
  cloudinary: boolean;
  checkedAt: string;
}

const READY_CACHE_TTL_MS = 15_000;
let readyCache: { value: ReadySnapshot; expiresAt: number } | null = null;
let readyInflight: Promise<ReadySnapshot> | null = null;

async function checkReadiness(): Promise<ReadySnapshot> {
  const now = Date.now();
  if (readyCache && now < readyCache.expiresAt) {
    return readyCache.value;
  }
  if (readyInflight) {
    return readyInflight;
  }

  readyInflight = (async () => {
    let db = false;
    let cloudinaryOk = false;

    await Promise.all([
      withDbRetry(() => prisma.$queryRaw`SELECT 1`, 1)
        .then(() => {
          db = true;
        })
        .catch((error) => {
          console.error('Database health check failed:', error);
        }),
      cloudinary.api
        .ping()
        .then(() => {
          cloudinaryOk = true;
        })
        .catch((error) => {
          console.error('Cloudinary health check failed:', error);
        }),
    ]);

    const snapshot: ReadySnapshot = {
      ok: db,
      db,
      cloudinary: cloudinaryOk,
      checkedAt: new Date().toISOString(),
    };
    readyCache = { value: snapshot, expiresAt: Date.now() + READY_CACHE_TTL_MS };
    return snapshot;
  })().finally(() => {
    readyInflight = null;
  });

  return readyInflight;
}

router.get('/live', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    uptime: Math.round(process.uptime()),
  });
});

router.get('/ready', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const snapshot = await checkReadiness();
  res.status(snapshot.db ? 200 : 503).json(snapshot);
});

router.get('/', async (_req, res) => {
  const snapshot = await checkReadiness();
  res.json({
    ok: true,
    db: snapshot.db,
    cloudinary: snapshot.cloudinary,
  });
});

export default router;
