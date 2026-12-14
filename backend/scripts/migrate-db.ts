import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';

const SOURCE_ENV_PATH = path.resolve(__dirname, '../.env');
const TARGET_ENV_PATH = path.resolve(__dirname, '../.env.mumbai');
const BATCH_SIZE = 200;

function maskHost(rawUrl: string): string {
  const u = new URL(rawUrl);
  return `${u.hostname}:${u.port}${u.pathname}`;
}

function appendPoolerTimeouts(rawUrl: string): string {
  const u = new URL(rawUrl);
  if (u.port === '6543' && !u.searchParams.has('pgbouncer')) u.searchParams.set('pgbouncer', 'true');
  if (!u.searchParams.has('connection_limit')) u.searchParams.set('connection_limit', '5');
  if (!u.searchParams.has('connect_timeout')) u.searchParams.set('connect_timeout', '10');
  if (!u.searchParams.has('pool_timeout')) u.searchParams.set('pool_timeout', '10');
  return u.toString();
}

function sanitizeJsonField(val: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (val === null || val === undefined) return Prisma.DbNull;
  return val as Prisma.InputJsonValue;
}

const TABLES_IN_FK_ORDER = [
  'Admin',
  'BusinessSettings',
  'BusinessProfile',
  'Banner',
  'Category',
  'Product',
  'ProductVariant',
  'Customer',
  'Inquiry',
  'InvoiceCounter',
  'Invoice',
  'InvoiceItem',
  'Payment',
] as const;

type ModelName = (typeof TABLES_IN_FK_ORDER)[number];

function getDelegate(client: PrismaClient, modelName: ModelName) {
  const key = modelName.charAt(0).toLowerCase() + modelName.slice(1);
  return (
    client as unknown as Record<
      string,
      {
        findMany: (args?: unknown) => Promise<Record<string, unknown>[]>;
        count: () => Promise<number>;
        createMany: (args: { data: Record<string, unknown>[] }) => Promise<{ count: number }>;
        deleteMany: () => Promise<{ count: number }>;
      }
    >
  )[key];
}

function normalizeRowForInsert(modelName: ModelName, row: Record<string, unknown>): Record<string, unknown> {
  if (modelName === 'Product') {
    return {
      ...row,
      images: row.images === null ? [] : (row.images as Prisma.InputJsonValue),
      specs: sanitizeJsonField(row.specs),
    };
  }
  if (modelName === 'Invoice') {
    return {
      ...row,
      sellerBankDetails: sanitizeJsonField(row.sellerBankDetails),
    };
  }
  return row;
}

async function main() {
  const wipeTarget = process.argv.includes('--wipe-target');

  if (!fs.existsSync(SOURCE_ENV_PATH)) {
    throw new Error(`Missing source env file: ${SOURCE_ENV_PATH}`);
  }
  if (!fs.existsSync(TARGET_ENV_PATH)) {
    throw new Error(`Missing target env file: ${TARGET_ENV_PATH}`);
  }

  const sourceEnv = dotenv.parse(fs.readFileSync(SOURCE_ENV_PATH, 'utf8'));
  const targetEnv = dotenv.parse(fs.readFileSync(TARGET_ENV_PATH, 'utf8'));

  if (!sourceEnv.DATABASE_URL || !targetEnv.DATABASE_URL) {
    throw new Error('Both source (.env) and target (.env.mumbai) must define DATABASE_URL');
  }
  if (!targetEnv.DATABASE_URL.includes('ap-south-1')) {
    throw new Error('Refusing to run: target DATABASE_URL host does not contain "ap-south-1"');
  }

  console.log(`Source host (read-only): ${maskHost(sourceEnv.DATABASE_URL)}`);
  console.log(`Target host:             ${maskHost(targetEnv.DATABASE_URL)}`);
  console.log(`Mode: ${wipeTarget ? '--wipe-target enabled' : 'abort if target non-empty'}\n`);

  const source = new PrismaClient({
    datasources: { db: { url: appendPoolerTimeouts(sourceEnv.DATABASE_URL) } },
  });
  const target = new PrismaClient({
    datasources: { db: { url: appendPoolerTimeouts(targetEnv.DATABASE_URL) } },
  });

  try {
    // 1. Check if target already has data
    const existingTargetCounts: Array<{ table: string; count: number }> = [];
    for (const modelName of TABLES_IN_FK_ORDER) {
      const count = await getDelegate(target, modelName).count();
      if (count > 0) existingTargetCounts.push({ table: modelName, count });
    }

    if (existingTargetCounts.length > 0 && !wipeTarget) {
      throw new Error(
        `Target database already contains rows (${existingTargetCounts
          .map((x) => `${x.table}=${x.count}`)
          .join(', ')}). Re-run with --wipe-target to truncate target tables first.`
      );
    }

    if (wipeTarget && existingTargetCounts.length > 0) {
      console.log('Wiping target tables in reverse foreign-key order...');
      for (const modelName of [...TABLES_IN_FK_ORDER].reverse()) {
        await getDelegate(target, modelName).deleteMany();
      }
      console.log('Target wiped cleanly.\n');
    }

    // 2. Copy table by table in FK order
    for (const modelName of TABLES_IN_FK_ORDER) {
      const rows = await getDelegate(source, modelName).findMany();
      if (rows.length === 0) {
        console.log(`[copy] ${modelName}: 0 rows`);
        continue;
      }

      let inserted = 0;
      for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows
          .slice(i, i + BATCH_SIZE)
          .map((r) => normalizeRowForInsert(modelName, r));
        const res = await getDelegate(target, modelName).createMany({ data: batch });
        inserted += res.count;
      }
      console.log(`[copy] ${modelName}: ${inserted} rows`);
    }

    // 3. Full Verification
    console.log('\n=== VERIFICATION REPORT ===');
    const countTable: Array<{
      table: string;
      sourceCount: number;
      targetCount: number;
      match: boolean;
    }> = [];
    let allCountsMatch = true;

    for (const modelName of TABLES_IN_FK_ORDER) {
      const sourceCount = await getDelegate(source, modelName).count();
      const targetCount = await getDelegate(target, modelName).count();
      const match = sourceCount === targetCount;
      if (!match) allCountsMatch = false;
      countTable.push({ table: modelName, sourceCount, targetCount, match });
    }
    console.table(countTable);

    // Deep integrity checks
    const [srcVariants, tgtVariants] = await Promise.all([
      source.productVariant.findMany({
        select: { label: true, price: true, product: { select: { slug: true } } },
        orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      }),
      target.productVariant.findMany({
        select: { label: true, price: true, product: { select: { slug: true } } },
        orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      }),
    ]);

    const srcPriceSum = srcVariants.reduce((sum, v) => sum + (v.price ?? 0), 0);
    const tgtPriceSum = tgtVariants.reduce((sum, v) => sum + (v.price ?? 0), 0);

    const srcPriced = srcVariants
      .filter((v) => v.price !== null)
      .map((v) => `${v.product.slug}:${v.label}:${v.price}`);
    const tgtPriced = tgtVariants
      .filter((v) => v.price !== null)
      .map((v) => `${v.product.slug}:${v.label}:${v.price}`);

    const [srcProdSlugs, tgtProdSlugs, srcCatSlugs, tgtCatSlugs] = await Promise.all([
      source.product.findMany({ select: { slug: true }, orderBy: { slug: 'asc' } }),
      target.product.findMany({ select: { slug: true }, orderBy: { slug: 'asc' } }),
      source.category.findMany({ select: { slug: true }, orderBy: { slug: 'asc' } }),
      target.category.findMany({ select: { slug: true }, orderBy: { slug: 'asc' } }),
    ]);

    const [srcInvoices, tgtInvoices, srcCounters, tgtCounters, srcAdmins, tgtAdmins] =
      await Promise.all([
        source.invoice.findMany({ select: { grandTotal: true } }),
        target.invoice.findMany({ select: { grandTotal: true } }),
        source.invoiceCounter.findMany({
          orderBy: [{ businessProfileId: 'asc' }, { financialYear: 'asc' }],
        }),
        target.invoiceCounter.findMany({
          orderBy: [{ businessProfileId: 'asc' }, { financialYear: 'asc' }],
        }),
        source.admin.findMany({ select: { email: true, passwordHash: true }, orderBy: { email: 'asc' } }),
        target.admin.findMany({ select: { email: true, passwordHash: true }, orderBy: { email: 'asc' } }),
      ]);

    const srcInvoiceSum = srcInvoices.reduce((s, inv) => s + inv.grandTotal, 0);
    const tgtInvoiceSum = tgtInvoices.reduce((s, inv) => s + inv.grandTotal, 0);

    const checks = [
      {
        check: 'All table row counts equal',
        ok: allCountsMatch,
        detail: `${countTable.filter((c) => c.match).length}/${countTable.length} tables`,
      },
      {
        check: 'Variant price sums equal',
        ok: srcPriceSum === tgtPriceSum,
        detail: `src=${srcPriceSum} tgt=${tgtPriceSum}`,
      },
      {
        check: 'Priced variants identical',
        ok: JSON.stringify(srcPriced) === JSON.stringify(tgtPriced),
        detail: `${srcPriced.length} vs ${tgtPriced.length}`,
      },
      {
        check: 'Product slugs equal',
        ok: JSON.stringify(srcProdSlugs) === JSON.stringify(tgtProdSlugs),
        detail: `${srcProdSlugs.length} vs ${tgtProdSlugs.length}`,
      },
      {
        check: 'Category slugs equal',
        ok: JSON.stringify(srcCatSlugs) === JSON.stringify(tgtCatSlugs),
        detail: `${srcCatSlugs.length} vs ${tgtCatSlugs.length}`,
      },
      {
        check: 'Invoice grandTotal sums equal',
        ok: srcInvoiceSum === tgtInvoiceSum,
        detail: `src=${srcInvoiceSum} tgt=${tgtInvoiceSum}`,
      },
      {
        check: 'InvoiceCounter rows equal',
        ok: JSON.stringify(srcCounters) === JSON.stringify(tgtCounters),
        detail: `${srcCounters.length} vs ${tgtCounters.length}`,
      },
      {
        check: 'Admin email & passwordHash match',
        ok: JSON.stringify(srcAdmins) === JSON.stringify(tgtAdmins) && srcAdmins.length > 0,
        detail: `${tgtAdmins.map((a) => a.email).join(', ')}`,
      },
    ];
    console.table(checks);

    const failed = checks.filter((c) => !c.ok);
    if (failed.length > 0) {
      throw new Error(`Migration verification failed: ${failed.map((f) => f.check).join('; ')}`);
    }

    console.log('ALL MIGRATION VERIFICATION CHECKS PASSED!');
  } finally {
    await source.$disconnect();
    await target.$disconnect();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
