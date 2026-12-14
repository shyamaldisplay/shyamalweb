import { describe, expect, it } from 'vitest';
import { formatINR, paiseToRupees, rupeesToPaise } from './money';

describe('money helpers', () => {
  it('formats paise in Indian rupee grouping without trailing .00 for whole rupees', () => {
    expect(formatINR(12450000)).toBe('₹1,24,500');
    expect(formatINR(3820000)).toBe('₹38,200');
    expect(formatINR(450050)).toBe('₹4,500.50');
    expect(formatINR(0)).toBe('₹0');
  });

  it('converts rupee strings to integer paise and back', () => {
    expect(rupeesToPaise('4500')).toBe(450000);
    expect(rupeesToPaise('4,500.50')).toBe(450050);
    expect(rupeesToPaise('')).toBeNull();
    expect(paiseToRupees(450000)).toBe('4500');
    expect(paiseToRupees(450050)).toBe('4500.50');
    expect(paiseToRupees(null)).toBe('');
  });
});
