import { describe, expect, it } from 'vitest';
import { calculateInvoiceTotals } from './gst';

describe('calculateInvoiceTotals', () => {
  it('calculates Rs 4500 inclusive at 18% intra-state correctly', () => {
    const res = calculateInvoiceTotals({
      items: [{ quantity: 1, unitPrice: 450000 }],
      gstRate: 18,
      discount: 0,
      customerStateCode: '24',
      businessStateCode: '24',
    });

    expect(res.isInterState).toBe(false);
    expect(res.items[0].gstRate).toBe(18);
    expect(res.items[0].taxableValue).toBe(381356);
    expect(res.items[0].cgst).toBe(34322);
    expect(res.items[0].sgst).toBe(34322);
    expect(res.items[0].igst).toBe(0);
    expect(res.grandTotal).toBe(450000);
    expect(res.roundOff).toBe(0);
  });

  it('calculates Rs 4500 inclusive at 18% inter-state correctly', () => {
    const res = calculateInvoiceTotals({
      items: [{ quantity: 1, unitPrice: 450000 }],
      gstRate: 18,
      discount: 0,
      customerStateCode: '27',
      businessStateCode: '24',
    });

    expect(res.isInterState).toBe(true);
    expect(res.items[0].taxableValue).toBe(381356);
    expect(res.items[0].cgst).toBe(0);
    expect(res.items[0].sgst).toBe(0);
    expect(res.items[0].igst).toBe(68644);
  });

  it('applies a changed global GST rate (12%) and preserves line & rounding invariants with discount', () => {
    const res = calculateInvoiceTotals({
      items: [
        { quantity: 3, unitPrice: 12505 },
        { quantity: 2, unitPrice: 8999 },
        { quantity: 1, unitPrice: 5000 },
      ],
      gstRate: 12,
      discount: 1234,
      customerStateCode: '24',
      businessStateCode: '24',
    });

    const sumLines = res.items.reduce((sum, item) => sum + item.lineTotal, 0);
    expect(sumLines).toBe(res.grandTotal - res.roundOff);
    for (const item of res.items) {
      expect(item.gstRate).toBe(12);
      expect(item.taxableValue + item.cgst + item.sgst + item.igst).toBe(item.lineTotal);
    }
  });
});
