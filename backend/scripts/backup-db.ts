import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { Prisma } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function maskDatabaseUrl(raw?: string): string {
  if (!raw) return '(unset)';
  try {
    const u = new URL(raw);
    return `${u.protocol}//${u.username ? `${u.username}:****@` : ''}${u.hostname}:${u.port}${u.pathname}`;
  } catch {
    return '(invalid URL)';
  }
}

async function main() {
  const { prisma } = await import('../src/lib/prisma');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.resolve(__dirname, '../backups', timestamp);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Source DB: ${maskDatabaseUrl(process.env.DATABASE_URL)}`);
  console.log(`Backup directory: ${outDir}\n`);

  const models = Prisma.dmmf.datamodel.models;
  const counts: Array<{ table: string; rows: number; file: string }> = [];

  try {
    for (const model of models) {
      const delegateName = model.name.charAt(0).toLowerCase() + model.name.slice(1);
      const delegate = (prisma as unknown as Record<string, { findMany: () => Promise<unknown[]> }>)[
        delegateName
      ];

      if (!delegate || typeof delegate.findMany !== 'function') {
        throw new Error(`Missing Prisma delegate for model "${model.name}" (${delegateName})`);
      }

      const rows = await delegate.findMany();
      const fileName = `${model.name}.json`;
      fs.writeFileSync(path.join(outDir, fileName), JSON.stringify(rows, null, 2), 'utf8');
      counts.push({ table: model.name, rows: rows.length, file: fileName });
    }

    fs.writeFileSync(
      path.join(outDir, 'manifest.json'),
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          sourceHost: new URL(process.env.DATABASE_URL!).hostname,
          tables: counts,
        },
        null,
        2
      ),
      'utf8'
    );

    console.table(counts);
    const totalRows = counts.reduce((sum, c) => sum + c.rows, 0);
    console.log(`Backup complete: ${counts.length} tables, ${totalRows} total rows exported.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Database backup failed:', err);
  process.exit(1);
});
