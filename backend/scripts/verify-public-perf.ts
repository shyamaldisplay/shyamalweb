import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BASE = `http://localhost:${process.env.PORT || 5000}`;

function assert(cond: boolean, message: string) {
  if (!cond) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`PASS: ${message}`);
}

async function main() {
  const liveRes = await fetch(`${BASE}/api/health/live`);
  const liveJson = (await liveRes.json()) as { ok?: boolean };
  assert(liveRes.status === 200 && liveJson.ok === true, 'GET /api/health/live returns 200');

  const readyRes = await fetch(`${BASE}/api/health/ready`);
  const readyJson = (await readyRes.json()) as { ok?: boolean; db?: boolean };
  assert(readyRes.status === 200 && readyJson.db === true, 'GET /api/health/ready confirms DB ok');

  const prodRes = await fetch(`${BASE}/api/public/products?page=1&limit=50`);
  const prodJson = (await prodRes.json()) as { data?: any[]; meta?: { total?: number } };
  assert(
    prodRes.status === 200 &&
      Array.isArray(prodJson.data) &&
      prodJson.data.length > 0 &&
      typeof prodJson.meta?.total === 'number',
    `GET /api/public/products returns populated list (${prodJson.data?.length ?? 0} items)`
  );

  const firstItem = prodJson.data![0];
  assert(
    typeof firstItem.id === 'string' &&
      typeof firstItem.slug === 'string' &&
      Array.isArray(firstItem.sizes) &&
      Array.isArray(firstItem.colours) &&
      !('gstRate' in firstItem) &&
      !('description' in firstItem),
    'List items use lean public payload with sizes/colours and omit heavy/internal fields'
  );

  assert(
    prodRes.headers.get('cache-control') === 'no-cache' && Boolean(prodRes.headers.get('etag')),
    'Public GET returns Cache-Control: no-cache and weak ETag'
  );

  const etag = prodRes.headers.get('etag')!;
  const revalRes = await fetch(`${BASE}/api/public/products?page=1&limit=50`, {
    headers: { 'If-None-Match': etag },
  });
  assert(revalRes.status === 304, 'Conditional GET with If-None-Match returns 304');

  const catRes = await fetch(`${BASE}/api/public/categories`);
  const catJson = (await catRes.json()) as { data?: Array<{ productCount?: number }> };
  assert(
    catRes.status === 200 &&
      Array.isArray(catJson.data) &&
      catJson.data.some((c) => (c.productCount ?? 0) > 0),
    'GET /api/public/categories returns active categories with productCount'
  );

  console.log('\nAll public product list & caching regression checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
