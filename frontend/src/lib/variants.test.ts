import { describe, expect, it } from 'vitest';
import {
  colourToSwatch,
  findVariant,
  getColours,
  getSizes,
  isCombinationAvailable,
  priceSummary,
} from './variants';
import type { ProductVariant } from '../types';

function makeVariant(
  overrides: Partial<ProductVariant> & { id: string; label: string }
): ProductVariant {
  return {
    productId: 'prod-1',
    size: null,
    colour: null,
    sku: null,
    price: null,
    priceNote: null,
    isActive: true,
    sortOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('variants helpers', () => {
  it('handles Gazebo-Tent-like 3 sizes x 2 colours matrix', () => {
    const gazeboVariants: ProductVariant[] = [
      makeVariant({ id: 'v1', label: '10x10 ft - Red', size: '10x10 ft', colour: 'Red', sortOrder: 1 }),
      makeVariant({ id: 'v2', label: '10x10 ft - Blue', size: '10x10 ft', colour: 'Blue', sortOrder: 2 }),
      makeVariant({ id: 'v3', label: '6.5x6.5 ft - Red', size: '6.5x6.5 ft', colour: 'Red', sortOrder: 3 }),
      makeVariant({ id: 'v4', label: '6.5x6.5 ft - Blue', size: '6.5x6.5 ft', colour: 'Blue', sortOrder: 4 }),
      makeVariant({ id: 'v5', label: '10x20 ft - Red', size: '10x20 ft', colour: 'Red', sortOrder: 5 }),
      makeVariant({ id: 'v6', label: '10x20 ft - Blue', size: '10x20 ft', colour: 'Blue', sortOrder: 6 }),
      makeVariant({
        id: 'v-inactive',
        label: '12x12 ft - Green',
        size: '12x12 ft',
        colour: 'Green',
        isActive: false,
        sortOrder: 7,
      }),
    ];

    expect(getSizes(gazeboVariants)).toEqual(['10x10 ft', '6.5x6.5 ft', '10x20 ft']);
    expect(getColours(gazeboVariants)).toEqual(['Red', 'Blue']);
    expect(findVariant(gazeboVariants, '6.5x6.5 ft', 'Blue')?.id).toBe('v4');
    expect(isCombinationAvailable(gazeboVariants, '10x20 ft', 'Red')).toBe(true);
    expect(isCombinationAvailable(gazeboVariants, '12x12 ft', 'Green')).toBe(false);
    expect(isCombinationAvailable(gazeboVariants, '10x10 ft', 'Green')).toBe(false);
    expect(priceSummary(gazeboVariants)).toEqual({
      from: null,
      to: null,
      hasPrice: false,
      allSame: false,
      hasUnpriced: true,
    });
  });

  it('handles colour-only products', () => {
    const clipOnVariants: ProductVariant[] = [
      makeVariant({ id: 'c1', label: 'Black', colour: 'Black', sortOrder: 1 }),
      makeVariant({ id: 'c2', label: 'Silver', colour: 'Silver', sortOrder: 2 }),
    ];

    expect(getSizes(clipOnVariants)).toEqual([]);
    expect(getColours(clipOnVariants)).toEqual(['Black', 'Silver']);
    expect(findVariant(clipOnVariants, null, 'Silver')?.id).toBe('c2');
    expect(isCombinationAvailable(clipOnVariants, null, 'Black')).toBe(true);
    expect(isCombinationAvailable(clipOnVariants, 'A4', 'Black')).toBe(false);
  });

  it('handles size-only products', () => {
    const printedGazebo: ProductVariant[] = [
      makeVariant({ id: 'p1', label: '6.5x6.5 ft', size: '6.5x6.5 ft', price: 750000, sortOrder: 1 }),
      makeVariant({ id: 'p2', label: '10x10 ft', size: '10x10 ft', price: 900000, sortOrder: 2 }),
    ];

    expect(getSizes(printedGazebo)).toEqual(['6.5x6.5 ft', '10x10 ft']);
    expect(getColours(printedGazebo)).toEqual([]);
    expect(findVariant(printedGazebo, '10x10 ft', null)?.id).toBe('p2');
    expect(priceSummary(printedGazebo)).toEqual({
      from: 750000,
      to: 900000,
      hasPrice: true,
      allSame: false,
      hasUnpriced: false,
    });
  });

  it('handles products with neither size nor colour', () => {
    const tripod: ProductVariant[] = [
      makeVariant({ id: 't1', label: 'Standard', sortOrder: 1 }),
    ];

    expect(getSizes(tripod)).toEqual([]);
    expect(getColours(tripod)).toEqual([]);
    expect(findVariant(tripod, null, null)?.id).toBe('t1');
    expect(isCombinationAvailable(tripod, null, null)).toBe(true);
  });

  it('parses single, two-tone, and unknown colours', () => {
    expect(colourToSwatch('Red')).toEqual({
      hex: '#DC2626',
      isSplit: false,
      needsBorder: false,
      isUnknown: false,
    });
    expect(colourToSwatch('White').needsBorder).toBe(true);
    expect(colourToSwatch('Red and White')).toEqual({
      hex: '#DC2626',
      secondaryHex: '#FFFFFF',
      isSplit: true,
      needsBorder: true,
      isUnknown: false,
    });
    expect(colourToSwatch('Orange with White')).toEqual({
      hex: '#F97316',
      secondaryHex: '#FFFFFF',
      isSplit: true,
      needsBorder: true,
      isUnknown: false,
    });
    expect(colourToSwatch('Metallic Bronze')).toEqual({
      hex: '#94A3B8',
      isSplit: false,
      needsBorder: false,
      isUnknown: true,
    });
  });

  it('computes priceSummary accurately when some prices are null or all equal', () => {
    const partial: ProductVariant[] = [
      makeVariant({ id: '1', label: 'A', price: 400000, sortOrder: 1 }),
      makeVariant({ id: '2', label: 'B', price: null, sortOrder: 2 }),
    ];
    expect(priceSummary(partial)).toEqual({
      from: 400000,
      to: 400000,
      hasPrice: true,
      allSame: true,
      hasUnpriced: true,
    });

    const uniform: ProductVariant[] = [
      makeVariant({ id: '1', label: 'A', price: 400000, sortOrder: 1 }),
      makeVariant({ id: '2', label: 'B', price: 400000, sortOrder: 2 }),
    ];
    expect(priceSummary(uniform)).toEqual({
      from: 400000,
      to: 400000,
      hasPrice: true,
      allSame: true,
      hasUnpriced: false,
    });
  });
});
