import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import prisma from './lib/prisma';
import healthRouter from './routes/health';
import publicRouter from './routes/public';
import adminRouter from './routes/admin';
import { getPublicBannersPayload } from './routes/public/banners';
import { getPublicCategoriesPayload } from './routes/public/categories';
import { getPublicProductsListPayload } from './routes/public/products';
import { getPublicSettingsPayload } from './routes/public/settings';
import { errorHandler } from './middleware/error';

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 5000;
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS) || 20_000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(compression());
app.use(
  cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) return callback(null, true);
      const normalized = requestOrigin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin not allowed: ${requestOrigin}`));
    },
    credentials: true,
  })
);
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Global request timeout returning clean 503 JSON
app.use((req, res, next) => {
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      res.status(503).json({
        error: {
          message: 'Request timed out. Please try again.',
        },
      });
    }
  }, REQUEST_TIMEOUT_MS);

  res.on('finish', () => clearTimeout(timer));
  res.on('close', () => clearTimeout(timer));
  next();
});

app.use('/api/health', healthRouter);
app.use('/api/public', publicRouter);
app.use('/api/admin', adminRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found',
    },
  });
});

app.use(errorHandler);

async function warmPublicCache() {
  const t0 = performance.now();
  try {
    await Promise.all([
      getPublicSettingsPayload(),
      getPublicBannersPayload(),
      getPublicCategoriesPayload(),
      getPublicProductsListPayload({ sort: 'manual', page: 1, limit: 12 }),
      getPublicProductsListPayload({ featured: 'true', sort: 'manual', page: 1, limit: 8 }),
    ]);
    console.log(`Public cache warmed in ${(performance.now() - t0).toFixed(0)}ms`);
  } catch (err) {
    console.warn('Public cache warm-up failed (will populate on demand):', err);
  }
}

const server = app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  void warmPublicCache();
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    try {
      await prisma.$disconnect();
    } finally {
      process.exit(0);
    }
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

export default app;
