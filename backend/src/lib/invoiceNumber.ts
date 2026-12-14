import { Prisma } from '@prisma/client';

export function getFinancialYear(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 3 = April
  const startYear = month >= 3 ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endYearShort}`;
}

export async function allocateInvoiceNumber(
  tx: Prisma.TransactionClient,
  businessProfileId: string,
  prefix: string,
  date: Date = new Date()
): Promise<{ invoiceNo: string; financialYear: string }> {
  const financialYear = getFinancialYear(date);

  const rows = await tx.$queryRaw<Array<{ lastNumber: number }>>`
    INSERT INTO "InvoiceCounter" ("businessProfileId", "financialYear", "lastNumber")
    VALUES (${businessProfileId}, ${financialYear}, 1)
    ON CONFLICT ("businessProfileId", "financialYear")
    DO UPDATE SET "lastNumber" = "InvoiceCounter"."lastNumber" + 1
    RETURNING "lastNumber"
  `;

  const nextNumber = rows[0]?.lastNumber;
  if (!nextNumber) {
    throw new Error('Failed to allocate invoice number');
  }

  const cleanPrefix = prefix.trim().toUpperCase();
  const invoiceNo = `${cleanPrefix}/${financialYear}/${String(nextNumber).padStart(4, '0')}`;

  return { invoiceNo, financialYear };
}
