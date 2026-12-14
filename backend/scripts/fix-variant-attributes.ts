import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface ExpectedVariantSpec {
  size: string | null;
  colour: string | null;
  legacyLabels: string[];
  clearLegacySizeValue?: string;
}

interface ProductCatalogRule {
  slug: string;
  specsToEnsure?: Record<string, string>;
  variants: ExpectedVariantSpec[];
}

function normalizeToken(val: string): string {
  return val
    .toLowerCase()
    .replace(/\*/g, 'x')
    .replace(/\s+/g, '')
    .trim();
}

function buildExpectedLabel(size: string | null, colour: string | null, fallback = 'Standard'): string {
  if (size && colour) return `${size} - ${colour}`;
  if (size) return size;
  if (colour) return colour;
  return fallback;
}

function combo(
  size: string | null,
  colour: string | null,
  extraLegacy: string[] = [],
  clearLegacySizeValue?: string
): ExpectedVariantSpec {
  const autoLegacy = [
    buildExpectedLabel(size, colour),
    ...(size && colour ? [`${size} ${colour}`, `${size}-${colour}`, colour, size] : []),
    ...extraLegacy,
  ];
  return {
    size,
    colour,
    legacyLabels: Array.from(new Set(autoLegacy)),
    clearLegacySizeValue,
  };
}

function matrix(sizes: string[], colours: string[]): ExpectedVariantSpec[] {
  const out: ExpectedVariantSpec[] = [];
  for (const s of sizes) {
    for (const c of colours) {
      out.push(combo(s, c));
    }
  }
  return out;
}

const CATALOG_RULES: ProductCatalogRule[] = [
  {
    slug: 'gazebo-tent',
    variants: matrix(['10x10 ft', '6.5x6.5 ft', '10x20 ft'], ['Red', 'Blue']),
  },
  {
    slug: 'promotional-canopy-tent',
    variants: matrix(['4x4x7 ft', '6x6x7 ft'], ['Red', 'Blue']),
  },
  {
    slug: 'printed-canopy',
    variants: [combo('4x4x7 ft', null), combo('6x6x7 ft', null)],
  },
  {
    slug: 'printed-gazebo-full-branding',
    variants: [combo('6.5x6.5 ft', null), combo('10x10 ft', null)],
  },
  {
    slug: 'printed-gazebo-back-and-side-walls',
    variants: [combo('6.5x6.5 ft', null), combo('10x10 ft', null)],
  },
  {
    slug: 'printed-gazebo-back-wall',
    variants: [combo('6.5x6.5 ft', null), combo('10x10 ft', null)],
  },
  {
    slug: 'clip-on-frame',
    specsToEnsure: { Sizes: 'All sizes available' },
    variants: [
      combo(null, 'Black', ['Black'], 'All sizes available'),
      combo(null, 'Silver', ['Silver'], 'All sizes available'),
    ],
  },
  {
    slug: 'a4-table-top-led-frame',
    variants: [combo('A4', 'Black', ['Black']), combo('A4', 'White', ['White'])],
  },
  {
    slug: 'lollipop-display-flange',
    variants: [combo('18x18 inch', 'Black'), combo('24x24 inch', 'Black')],
  },
  {
    slug: 'routing-lollipop',
    variants: [combo('18x18 inch', null)],
  },
  {
    slug: 'outdoor-advertising-umbrella',
    variants: [
      combo(null, 'Red and White'),
      combo(null, 'Yellow and White'),
      combo(null, 'Blue and White'),
      combo(null, 'Orange and White'),
    ],
  },
  {
    slug: 'promotional-advertising-table',
    specsToEnsure: { Thickness: '10 mm' },
    variants: [combo('2x6 ft', 'White')],
  },
  {
    slug: 'roll-up-standy',
    variants: [combo('6x3 ft', null), combo('5x2 ft', null), combo('2.5x6 ft', null)],
  },
  {
    slug: 'luxury-roll-up-standy',
    variants: [combo('6x3 ft', null), combo('A4', null)],
  },
  {
    slug: 'slim-led-frame',
    variants: [combo('A1', null), combo('A2', null), combo('A3', null), combo('A4', null)],
  },
  {
    slug: 'fabric-board',
    variants: [combo('All sizes available', null)],
  },
  {
    slug: 'led-menu-book',
    variants: [combo('2 page', null), combo('4 page', null)],
  },
  {
    slug: 'led-power-supply',
    variants: [
      combo('60 W', null),
      combo('100 W', null),
      combo('200 W', null),
      combo('300 W', null),
      combo('400 W', null),
      combo('700 W', null),
    ],
  },
  {
    slug: 'led-light-module',
    variants: [combo(null, 'White'), combo(null, 'Warm White'), combo(null, 'Red')],
  },
  {
    slug: 'direct-led',
    variants: [combo(null, 'White'), combo(null, 'Warm White')],
  },
  {
    slug: 'digital-printing-ink',
    variants: [
      combo('5 litre', 'Cyan', ['Cyan']),
      combo('5 litre', 'Magenta', ['Magenta']),
      combo('5 litre', 'Yellow', ['Yellow']),
      combo('5 litre', 'Black', ['Black']),
    ],
  },
  {
    slug: 'eco-ink',
    variants: [
      combo('5 litre', 'Cyan', ['Cyan']),
      combo('5 litre', 'Magenta', ['Magenta']),
      combo('5 litre', 'Yellow', ['Yellow']),
      combo('5 litre', 'Black', ['Black']),
    ],
  },
  {
    slug: 'instant-adhesive-gum',
    variants: [combo('15 ml', null)],
  },
  {
    slug: 'rivet',
    variants: [combo('Small', null), combo('Big', null)],
  },
  {
    slug: 'wood-display-easel',
    variants: [combo('5 ft', null)],
  },
  {
    slug: 'advertising-a-frame-stand',
    variants: [combo('2.5x5 ft', null)],
  },
  {
    slug: 'magnetic-pop-up-display',
    variants: [combo('10x10 ft', null)],
  },
  {
    slug: 'adjustable-backdrop',
    variants: [combo('8x8 ft', null)],
  },
  {
    slug: 'aluminium-tripod-display-easel-stand',
    variants: [combo(null, null, ['Standard'])],
  },
];

async function printAudit(prisma: typeof import('../src/lib/prisma').prisma, heading: string) {
  const products = await prisma.product.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      variants: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });

  const auditRows: Array<{
    product: string;
    label: string;
    size: string;
    colour: string;
    price: string;
  }> = [];

  for (const p of products) {
    for (const v of p.variants) {
      auditRows.push({
        product: p.slug,
        label: v.label,
        size: v.size ?? 'null',
        colour: v.colour ?? 'null',
        price: v.price === null ? 'null' : String(v.price),
      });
    }
  }

  console.log(`\n=== ${heading} (${products.length} products, ${auditRows.length} variants) ===`);
  console.table(auditRows);

  const ruleBySlug = new Map(CATALOG_RULES.map((r) => [r.slug, r]));
  const missingAttrIssues: Array<{ product: string; label: string; missing: string }> = [];

  for (const p of products) {
    const rule = ruleBySlug.get(p.slug);
    if (!rule) continue;
    for (const v of p.variants) {
      const normLabel = normalizeToken(v.label);
      const matched = rule.variants.find((exp) => {
        if (v.size && v.colour && exp.size && exp.colour) {
          return (
            normalizeToken(v.size) === normalizeToken(exp.size) &&
            normalizeToken(v.colour) === normalizeToken(exp.colour)
          );
        }
        return exp.legacyLabels.some((l) => normalizeToken(l) === normLabel);
      });
      if (!matched) continue;
      const missing: string[] = [];
      if (matched.size !== null && !v.size) missing.push(`size (${matched.size})`);
      if (matched.colour !== null && !v.colour) missing.push(`colour (${matched.colour})`);
      if (missing.length > 0) {
        missingAttrIssues.push({ product: p.slug, label: v.label, missing: missing.join(', ') });
      }
    }
  }

  console.log(`\nVariants missing expected size/colour (${missingAttrIssues.length}):`);
  if (missingAttrIssues.length > 0) {
    console.table(missingAttrIssues);
  } else {
    console.log('  (none)');
  }
}

async function main() {
  const { prisma } = await import('../src/lib/prisma');

  try {
    await printAudit(prisma, 'AUDIT BEFORE FIX');

    const skippedMissingSlugs: string[] = [];
    const changeSummary: Array<{
      slug: string;
      updatedVariants: number;
      createdVariants: number;
      updatedSpecs: number;
    }> = [];

    for (const rule of CATALOG_RULES) {
      const product = await prisma.product.findUnique({
        where: { slug: rule.slug },
        include: {
          variants: {
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          },
        },
      });

      if (!product) {
        skippedMissingSlugs.push(rule.slug);
        continue;
      }

      let updatedVariants = 0;
      let createdVariants = 0;
      let updatedSpecs = 0;

      // 1. Ensure specs when required
      if (rule.specsToEnsure) {
        const currentSpecs =
          product.specs && typeof product.specs === 'object' && !Array.isArray(product.specs)
            ? { ...(product.specs as Record<string, unknown>) }
            : {};
        let specsDirty = false;
        for (const [k, val] of Object.entries(rule.specsToEnsure)) {
          if (currentSpecs[k] === undefined || currentSpecs[k] === null || String(currentSpecs[k]).trim() === '') {
            currentSpecs[k] = val;
            specsDirty = true;
          }
        }
        if (specsDirty) {
          await prisma.product.update({
            where: { id: product.id },
            data: { specs: currentSpecs as object },
          });
          updatedSpecs += 1;
        }
      }

      // 2. Update existing variants where size/colour is null (or clear legacy placeholder size on clip-on-frame)
      const matchedExpectedIndices = new Set<number>();

      for (const existingVar of product.variants) {
        const normLabel = normalizeToken(existingVar.label);
        const expIndex = rule.variants.findIndex((exp, idx) => {
          if (matchedExpectedIndices.has(idx)) return false;
          if (
            existingVar.size &&
            existingVar.colour &&
            exp.size &&
            exp.colour &&
            normalizeToken(existingVar.size) === normalizeToken(exp.size) &&
            normalizeToken(existingVar.colour) === normalizeToken(exp.colour)
          ) {
            return true;
          }
          if (
            existingVar.size &&
            !existingVar.colour &&
            exp.size &&
            !exp.colour &&
            normalizeToken(existingVar.size) === normalizeToken(exp.size)
          ) {
            return true;
          }
          if (
            !existingVar.size &&
            existingVar.colour &&
            !exp.size &&
            exp.colour &&
            normalizeToken(existingVar.colour) === normalizeToken(exp.colour)
          ) {
            return true;
          }
          return exp.legacyLabels.some((l) => normalizeToken(l) === normLabel);
        });

        if (expIndex === -1) continue;
        matchedExpectedIndices.add(expIndex);
        const exp = rule.variants[expIndex];

        let nextSize = existingVar.size;
        let nextColour = existingVar.colour;
        let nextLabel = existingVar.label;
        let changed = false;

        if (exp.clearLegacySizeValue && existingVar.size === exp.clearLegacySizeValue) {
          nextSize = null;
          changed = true;
        } else if (existingVar.size === null && exp.size !== null) {
          nextSize = exp.size;
          changed = true;
        }

        if (existingVar.colour === null && exp.colour !== null) {
          nextColour = exp.colour;
          changed = true;
        }

        const expectedRebuiltLabel = buildExpectedLabel(nextSize, nextColour, existingVar.label);
        const isStillLegacyLabel = exp.legacyLabels.some((l) => normalizeToken(l) === normLabel);
        if (isStillLegacyLabel && existingVar.label !== expectedRebuiltLabel) {
          nextLabel = expectedRebuiltLabel;
          changed = true;
        }

        if (changed) {
          await prisma.productVariant.update({
            where: { id: existingVar.id },
            data: {
              size: nextSize,
              colour: nextColour,
              label: nextLabel,
            },
          });
          updatedVariants += 1;
        }
      }

      // 3. Create any missing variant combinations
      let nextSortOrder =
        product.variants.reduce((max, vr) => Math.max(max, vr.sortOrder), 0) + 1;

      for (let i = 0; i < rule.variants.length; i += 1) {
        if (matchedExpectedIndices.has(i)) continue;
        const exp = rule.variants[i];
        await prisma.productVariant.create({
          data: {
            productId: product.id,
            label: buildExpectedLabel(exp.size, exp.colour),
            size: exp.size,
            colour: exp.colour,
            sku: null,
            price: null,
            priceNote: null,
            isActive: true,
            sortOrder: nextSortOrder,
          },
        });
        nextSortOrder += 1;
        createdVariants += 1;
      }

      if (updatedVariants > 0 || createdVariants > 0 || updatedSpecs > 0) {
        changeSummary.push({
          slug: rule.slug,
          updatedVariants,
          createdVariants,
          updatedSpecs,
        });
      }
    }

    console.log('\n=== FIX SUMMARY ===');
    if (changeSummary.length === 0) {
      console.log('0 changes applied.');
    } else {
      console.table(changeSummary);
    }

    if (skippedMissingSlugs.length > 0) {
      console.log('\nSkipped slugs (not found in DB):', skippedMissingSlugs.join(', '));
    }

    await printAudit(prisma, 'AUDIT AFTER FIX');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('fix-variant-attributes failed:', err);
  process.exit(1);
});
