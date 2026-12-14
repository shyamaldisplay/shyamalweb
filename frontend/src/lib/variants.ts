import type { ProductVariant } from '../types';

export interface PriceSummary {
  from: number | null;
  to: number | null;
  hasPrice: boolean;
  allSame: boolean;
  hasUnpriced: boolean;
}

export interface ColourSwatch {
  hex: string;
  secondaryHex?: string;
  isSplit: boolean;
  needsBorder: boolean;
  isUnknown: boolean;
}

const COLOUR_MAP: Record<string, string> = {
  red: '#DC2626',
  blue: '#1D4ED8',
  black: '#111827',
  white: '#FFFFFF',
  silver: '#CBD5E1',
  yellow: '#FACC15',
  orange: '#F97316',
  cyan: '#06B6D4',
  magenta: '#D946EF',
  'warm white': '#FDE68A',
  green: '#16A34A',
  pink: '#EC4899',
  grey: '#64748B',
  gray: '#64748B',
  brown: '#92400E',
};

const LIGHT_HEXES = new Set(['#FFFFFF', '#FDE68A', '#CBD5E1']);

function sortActive(variants: ProductVariant[]): ProductVariant[] {
  return variants
    .filter((v) => v.isActive)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getSizes(variants: ProductVariant[]): string[] {
  const seen = new Set<string>();
  const sizes: string[] = [];
  for (const v of sortActive(variants)) {
    const val = v.size?.trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      sizes.push(val);
    }
  }
  return sizes;
}

export function getColours(variants: ProductVariant[]): string[] {
  const seen = new Set<string>();
  const colours: string[] = [];
  for (const v of sortActive(variants)) {
    const val = v.colour?.trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      colours.push(val);
    }
  }
  return colours;
}

export function findVariant(
  variants: ProductVariant[],
  size: string | null | undefined,
  colour: string | null | undefined
): ProductVariant | null {
  const targetSize = size?.trim() || null;
  const targetColour = colour?.trim() || null;

  for (const v of sortActive(variants)) {
    const vSize = v.size?.trim() || null;
    const vColour = v.colour?.trim() || null;
    if (vSize === targetSize && vColour === targetColour) {
      return v;
    }
  }
  return null;
}

export function isCombinationAvailable(
  variants: ProductVariant[],
  size: string | null | undefined,
  colour: string | null | undefined
): boolean {
  return findVariant(variants, size, colour) !== null;
}

export function priceSummary(variants: ProductVariant[]): PriceSummary {
  const active = sortActive(variants);
  const priced = active
    .map((v) => v.price)
    .filter((p): p is number => typeof p === 'number');

  if (priced.length === 0) {
    return {
      from: null,
      to: null,
      hasPrice: false,
      allSame: false,
      hasUnpriced: active.length > 0,
    };
  }

  const from = Math.min(...priced);
  const to = Math.max(...priced);
  return {
    from,
    to,
    hasPrice: true,
    allSame: from === to,
    hasUnpriced: priced.length < active.length,
  };
}

export function colourToSwatch(name: string): ColourSwatch {
  const cleaned = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) {
    return {
      hex: '#94A3B8',
      isSplit: false,
      needsBorder: false,
      isUnknown: true,
    };
  }

  const direct = COLOUR_MAP[cleaned];
  if (direct) {
    return {
      hex: direct,
      isSplit: false,
      needsBorder: LIGHT_HEXES.has(direct),
      isUnknown: false,
    };
  }

  const parts = cleaned
    .split(/\s+(?:and|with)\s+|\s*[&/+]\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 2) {
    const c1 = COLOUR_MAP[parts[0]];
    const c2 = COLOUR_MAP[parts[1]];
    if (c1 && c2) {
      return {
        hex: c1,
        secondaryHex: c2,
        isSplit: true,
        needsBorder: LIGHT_HEXES.has(c1) || LIGHT_HEXES.has(c2),
        isUnknown: false,
      };
    }
  }

  return {
    hex: '#94A3B8',
    isSplit: false,
    needsBorder: false,
    isUnknown: true,
  };
}

export function formatVariantDisplayLabel(
  size: string | null | undefined,
  colour: string | null | undefined,
  fallback = 'Standard'
): string {
  const s = size?.trim() || '';
  const c = colour?.trim() || '';
  if (s && c) return `${s} - ${c}`;
  if (s) return s;
  if (c) return c;
  return fallback;
}
