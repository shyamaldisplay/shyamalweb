import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { generateUniqueSlug } from '../src/lib/slug';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const rs = (rupees: number) => Math.round(rupees * 100);

interface VariantSeed {
  label: string;
  size: string | null;
  colour: string | null;
  price: number | null;
  priceNote: string | null;
}

interface ProductSeed {
  categorySlug: string;
  name: string;
  unit: string;
  description: string;
  specs?: Record<string, string>;
  isFeatured?: boolean;
  variants: VariantSeed[];
}

function v(opts: {
  size?: string | null;
  colour?: string | null;
  label?: string;
  price?: number | null;
  priceNote?: string | null;
}): VariantSeed {
  const size = opts.size ?? null;
  const colour = opts.colour ?? null;
  const label =
    opts.label ??
    (size && colour ? `${size} - ${colour}` : size ?? colour ?? 'Standard');
  return {
    label,
    size,
    colour,
    price: opts.price ?? null,
    priceNote: opts.priceNote ?? null,
  };
}

const PRINTED_GAZEBO_NOTE = 'with printing, GST inclusive';

const INITIAL_PRODUCTS: ProductSeed[] = [
  // printing-rolls
  {
    categorySlug: 'printing-rolls',
    name: 'Vinyl Roll',
    unit: 'roll',
    description: 'Vinyl printing roll.',
    variants: [v({ label: 'Standard' })],
  },
  {
    categorySlug: 'printing-rolls',
    name: 'Flex Roll',
    unit: 'roll',
    description: 'Flex printing roll.',
    variants: [v({ label: 'Standard' })],
  },
  {
    categorySlug: 'printing-rolls',
    name: 'Star Roll',
    unit: 'roll',
    description: 'Star printing roll.',
    variants: [v({ label: 'Standard' })],
  },
  {
    categorySlug: 'printing-rolls',
    name: 'Canvas Roll',
    unit: 'roll',
    description: 'Canvas printing roll.',
    variants: [v({ label: 'Standard' })],
  },
  {
    categorySlug: 'printing-rolls',
    name: 'Wallpaper Roll',
    unit: 'roll',
    description: 'Wallpaper printing roll.',
    variants: [v({ label: 'Standard' })],
  },

  // roll-up-standy
  {
    categorySlug: 'roll-up-standy',
    name: 'Roll Up Standy',
    unit: 'pcs',
    description: 'Regular roll up standee available in 6x3 ft, 5x2 ft and 2.5x6 ft sizes.',
    variants: [
      v({ size: '6x3 ft' }),
      v({ size: '5x2 ft' }),
      v({ size: '2.5x6 ft' }),
    ],
  },
  {
    categorySlug: 'roll-up-standy',
    name: 'Luxury Roll Up Standy',
    unit: 'pcs',
    description: 'Luxury roll up standee available in 6x3 ft and A4 sizes.',
    variants: [v({ size: '6x3 ft' }), v({ size: 'A4' })],
  },

  // pvc-foam-sheets
  {
    categorySlug: 'pvc-foam-sheets',
    name: 'PVC Foam Sheet',
    unit: 'pcs',
    description: 'PVC foam sheet for signage and display work.',
    variants: [v({ label: 'Standard' })],
  },

  // led-frames-and-boards
  {
    categorySlug: 'led-frames-and-boards',
    name: 'Slim LED Frame',
    unit: 'pcs',
    description: 'Slim LED frame available in A1, A2, A3 and A4 sizes.',
    specs: {
      A1: '60.5 x 85 cm',
      A2: '43.5 x 60 cm',
      A3: '31.1 x 42.7 cm',
      A4: '22.5 x 30.4 cm',
    },
    variants: [
      v({ size: 'A1' }),
      v({ size: 'A2' }),
      v({ size: 'A3' }),
      v({ size: 'A4' }),
    ],
  },
  {
    categorySlug: 'led-frames-and-boards',
    name: 'A4 Table Top LED Frame',
    unit: 'pcs',
    description: 'A4 table top LED frame with 5V Type-C charging.',
    specs: {
      Size: 'A4 (8x12 inch)',
      'Paper size': '210 x 297 mm',
      Charging: '5V Type-C',
    },
    variants: [v({ colour: 'Black' }), v({ colour: 'White' })],
  },
  {
    categorySlug: 'led-frames-and-boards',
    name: 'Fabric Board',
    unit: 'pcs',
    description: 'LED fabric display board available in all sizes.',
    variants: [v({ label: 'All sizes available' })],
  },
  {
    categorySlug: 'led-frames-and-boards',
    name: 'LED Menu Book',
    unit: 'pcs',
    description: 'LED menu book available in 2 page and 4 page options.',
    variants: [v({ size: '2 page' }), v({ size: '4 page' })],
  },

  // lollipop-display-flange
  {
    categorySlug: 'lollipop-display-flange',
    name: 'Lollipop Display Flange',
    unit: 'pcs',
    description: 'Advertising lollipop display flange in black finish.',
    variants: [
      v({ size: '18x18 inch', colour: 'Black' }),
      v({ size: '24x24 inch', colour: 'Black' }),
    ],
  },
  {
    categorySlug: 'lollipop-display-flange',
    name: 'Routing Lollipop',
    unit: 'pcs',
    description: 'Routing lollipop display flange in 18x18 inch size.',
    variants: [v({ size: '18x18 inch' })],
  },

  // clip-on-frames
  {
    categorySlug: 'clip-on-frames',
    name: 'Clip On Frame',
    unit: 'pcs',
    description: 'Clip on frame in black and silver, all sizes available.',
    variants: [
      v({ label: 'Black', size: 'All sizes available', colour: 'Black' }),
      v({ label: 'Silver', size: 'All sizes available', colour: 'Silver' }),
    ],
  },

  // outdoor-advertising-umbrella
  {
    categorySlug: 'outdoor-advertising-umbrella',
    name: 'Outdoor Advertising Umbrella',
    unit: 'pcs',
    description: 'Outdoor advertising umbrella available in four colour combinations with white.',
    variants: [
      v({ colour: 'Red and White' }),
      v({ colour: 'Yellow and White' }),
      v({ colour: 'Blue and White' }),
      v({ colour: 'Orange and White' }),
    ],
  },

  // promotional-tables-and-canopy-tents
  {
    categorySlug: 'promotional-tables-and-canopy-tents',
    name: 'Promotional Advertising Table',
    unit: 'pcs',
    description: 'Promotional advertising table in 2x6 ft size.',
    specs: {
      Thickness: '10 mm',
    },
    variants: [v({ size: '2x6 ft', colour: 'White' })],
  },
  {
    categorySlug: 'promotional-tables-and-canopy-tents',
    name: 'Promotional Canopy Tent',
    unit: 'pcs',
    description: 'Promotional canopy tent available in 4x4x7 ft and 6x6x7 ft sizes.',
    variants: [
      v({ size: '4x4x7 ft', colour: 'Red' }),
      v({ size: '4x4x7 ft', colour: 'Blue' }),
      v({ size: '6x6x7 ft', colour: 'Red' }),
      v({ size: '6x6x7 ft', colour: 'Blue' }),
    ],
  },
  {
    categorySlug: 'promotional-tables-and-canopy-tents',
    name: 'Printed Canopy',
    unit: 'pcs',
    description: 'Canopy with printing.',
    variants: [
      v({ size: '4x4x7 ft', price: rs(4000), priceNote: PRINTED_GAZEBO_NOTE }),
      v({ size: '6x6x7 ft', price: rs(4500), priceNote: PRINTED_GAZEBO_NOTE }),
    ],
  },

  // gazebo-tents
  {
    categorySlug: 'gazebo-tents',
    name: 'Gazebo Tent',
    unit: 'pcs',
    isFeatured: true,
    description: 'Pop-up gazebo tent in 10x10 ft, 6.5x6.5 ft and 10x20 ft sizes.',
    specs: {
      Features: 'UV protection, water resistant, sun block, rain guard, quick fold',
    },
    variants: [
      v({ size: '10x10 ft', colour: 'Red' }),
      v({ size: '10x10 ft', colour: 'Blue' }),
      v({ size: '6.5x6.5 ft', colour: 'Red' }),
      v({ size: '6.5x6.5 ft', colour: 'Blue' }),
      v({ size: '10x20 ft', colour: 'Red' }),
      v({ size: '10x20 ft', colour: 'Blue' }),
    ],
  },
  {
    categorySlug: 'gazebo-tents',
    name: 'Printed Gazebo - Full Branding',
    unit: 'pcs',
    isFeatured: true,
    description: 'Gazebo with printed roof, back wall, side walls and valance.',
    variants: [
      v({ size: '6.5x6.5 ft', price: rs(7500), priceNote: PRINTED_GAZEBO_NOTE }),
      v({ size: '10x10 ft', price: rs(9000), priceNote: PRINTED_GAZEBO_NOTE }),
    ],
  },
  {
    categorySlug: 'gazebo-tents',
    name: 'Printed Gazebo - Back and Side Walls',
    unit: 'pcs',
    description: 'Gazebo with printed back and side walls.',
    variants: [
      v({ size: '6.5x6.5 ft', price: rs(7000), priceNote: PRINTED_GAZEBO_NOTE }),
      v({ size: '10x10 ft', price: rs(8500), priceNote: PRINTED_GAZEBO_NOTE }),
    ],
  },
  {
    categorySlug: 'gazebo-tents',
    name: 'Printed Gazebo - Back Wall',
    unit: 'pcs',
    description: 'Gazebo with printed back wall.',
    variants: [
      v({ size: '6.5x6.5 ft', price: rs(6500), priceNote: PRINTED_GAZEBO_NOTE }),
      v({ size: '10x10 ft', price: rs(7500), priceNote: PRINTED_GAZEBO_NOTE }),
    ],
  },

  // display-stands
  {
    categorySlug: 'display-stands',
    name: 'Wood Display Easel',
    unit: 'pcs',
    description: '5 ft Sheesham wood display easel.',
    specs: {
      Height: '5 ft',
      Material: 'Sheesham wood',
    },
    variants: [v({ size: '5 ft' })],
  },
  {
    categorySlug: 'display-stands',
    name: 'Aluminium Tripod Display Easel Stand',
    unit: 'pcs',
    description: 'Aluminium tripod display easel stand.',
    variants: [v({ label: 'Standard' })],
  },
  {
    categorySlug: 'display-stands',
    name: 'Advertising A-Frame Stand',
    unit: 'pcs',
    description: 'Advertising A-frame display stand in 2.5x5 ft size.',
    variants: [v({ size: '2.5x5 ft' })],
  },
  {
    categorySlug: 'display-stands',
    name: 'Magnetic Pop Up Display',
    unit: 'pcs',
    description: 'Magnetic pop up display in 10x10 ft size.',
    variants: [v({ size: '10x10 ft' })],
  },
  {
    categorySlug: 'display-stands',
    name: 'Adjustable Backdrop',
    unit: 'pcs',
    description: 'Adjustable backdrop stand in 8x8 ft size.',
    variants: [v({ size: '8x8 ft' })],
  },

  // led-lights-and-power-supply
  {
    categorySlug: 'led-lights-and-power-supply',
    name: 'LED Power Supply',
    unit: 'pcs',
    description: 'LED power supply available from 60 W to 700 W.',
    variants: [
      v({ size: '60 W' }),
      v({ size: '100 W' }),
      v({ size: '200 W' }),
      v({ size: '300 W' }),
      v({ size: '400 W' }),
      v({ size: '700 W' }),
    ],
  },
  {
    categorySlug: 'led-lights-and-power-supply',
    name: 'LED Light Module',
    unit: 'pcs',
    description: 'LED light module available in white, warm white and red.',
    variants: [
      v({ colour: 'White' }),
      v({ colour: 'Warm White' }),
      v({ colour: 'Red' }),
    ],
  },
  {
    categorySlug: 'led-lights-and-power-supply',
    name: 'Direct LED',
    unit: 'pcs',
    description: 'Direct LED light available in white and warm white.',
    variants: [v({ colour: 'White' }), v({ colour: 'Warm White' })],
  },

  // digital-printing-ink-and-adhesives
  {
    categorySlug: 'digital-printing-ink-and-adhesives',
    name: 'Digital Printing Ink',
    unit: 'litre',
    description: 'Wit Color digital printing ink in 5 litre pack size.',
    specs: {
      Brand: 'Wit Color',
      'Pack size': '5 litre',
    },
    variants: [
      v({ colour: 'Cyan' }),
      v({ colour: 'Magenta' }),
      v({ colour: 'Yellow' }),
      v({ colour: 'Black' }),
    ],
  },
  {
    categorySlug: 'digital-printing-ink-and-adhesives',
    name: 'Eco Ink',
    unit: 'litre',
    description: 'Eco ink in 5 litre pack size.',
    specs: {
      'Pack size': '5 litre',
    },
    variants: [
      v({ colour: 'Cyan' }),
      v({ colour: 'Magenta' }),
      v({ colour: 'Yellow' }),
      v({ colour: 'Black' }),
    ],
  },
  {
    categorySlug: 'digital-printing-ink-and-adhesives',
    name: 'Instant Adhesive Gum',
    unit: 'pcs',
    description: 'High-strength liquid instant adhesive gum in 15 ml pack.',
    specs: {
      'Pack size': '15 ml',
      Form: 'Liquid',
      Strength: 'High',
    },
    variants: [v({ size: '15 ml' })],
  },
  {
    categorySlug: 'digital-printing-ink-and-adhesives',
    name: 'Rivet',
    unit: 'pcs',
    description: 'Signage rivet available in small and big sizes.',
    variants: [v({ size: 'Small' }), v({ size: 'Big' })],
  },
];

function findProductPicsDir(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../product pics/product-pics'),
    path.resolve(__dirname, '../../product-pics'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  return null;
}

async function main() {
  const { prisma } = await import('../src/lib/prisma');

  try {
    const requiredCatSlugs = Array.from(new Set(INITIAL_PRODUCTS.map((p) => p.categorySlug)));
    const categories = await prisma.category.findMany({
      where: { slug: { in: requiredCatSlugs } },
      select: { id: true, slug: true },
    });
    const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));

    const missingCategories = requiredCatSlugs.filter((s) => !categoryBySlug.has(s));
    if (missingCategories.length > 0) {
      throw new Error(
        `Missing required categories in DB: ${missingCategories.join(', ')}. Run scripts/add-categories.ts first.`
      );
    }

    const settings = await prisma.businessSettings.findUnique({
      where: { id: 1 },
      select: { gstRate: true },
    });
    const gstRate = settings?.gstRate ?? 18;

    const rows: Array<{
      product: string;
      category: string;
      variantsCount: number;
      pricedVariantsCount: number;
      status: 'created' | 'exists';
      slug: string;
    }> = [];

    for (let i = 0; i < INITIAL_PRODUCTS.length; i += 1) {
      const item = INITIAL_PRODUCTS[i];
      const sortOrder = i + 1;
      const slug = await generateUniqueSlug(item.name, async () => false);
      const categoryId = categoryBySlug.get(item.categorySlug)!;

      const status = await prisma.$transaction(async (tx) => {
        const existing = await tx.product.findUnique({
          where: { slug },
          select: {
            id: true,
            variants: { select: { price: true } },
          },
        });

        if (existing) {
          console.log(`[exists]  ${sortOrder}. ${item.name} (${slug})`);
          rows.push({
            product: item.name,
            category: item.categorySlug,
            variantsCount: existing.variants.length,
            pricedVariantsCount: existing.variants.filter((vr) => vr.price !== null).length,
            status: 'exists',
            slug,
          });
          return 'exists' as const;
        }

        await tx.product.upsert({
          where: { slug },
          update: {},
          create: {
            name: item.name,
            slug,
            description: item.description,
            categoryId,
            images: [],
            ...(item.specs ? { specs: item.specs } : {}),
            hsnCode: null,
            gstRate,
            unit: item.unit,
            isFeatured: Boolean(item.isFeatured),
            isActive: true,
            sortOrder,
            variants: {
              create: item.variants.map((vr, vIdx) => ({
                label: vr.label,
                size: vr.size,
                colour: vr.colour,
                sku: null,
                price: vr.price,
                priceNote: vr.priceNote,
                isActive: true,
                sortOrder: vIdx + 1,
              })),
            },
          },
        });

        console.log(`[created] ${sortOrder}. ${item.name} (${slug})`);
        rows.push({
          product: item.name,
          category: item.categorySlug,
          variantsCount: item.variants.length,
          pricedVariantsCount: item.variants.filter((vr) => vr.price !== null).length,
          status: 'created',
          slug,
        });
        return 'created' as const;
      });
      void status;
    }

    console.log('\nFinal results:');
    console.table(
      rows.map(({ product, category, variantsCount, pricedVariantsCount, status }) => ({
        product,
        category,
        'variants count': variantsCount,
        'priced variants count': pricedVariantsCount,
        status,
      }))
    );

    const createdCount = rows.filter((r) => r.status === 'created').length;
    const existsCount = rows.filter((r) => r.status === 'exists').length;
    console.log(
      `Summary: ${createdCount} created, ${existsCount} exists (total processed: ${rows.length}, gstRate=${gstRate}%).`
    );

    const picsDir = findProductPicsDir();
    if (picsDir) {
      const folderSet = new Set(
        fs
          .readdirSync(picsDir, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
      );
      const withoutFolder = rows.filter((r) => !folderSet.has(r.slug)).map((r) => r.slug);
      console.log(`\nProduct slugs without matching image folder (${withoutFolder.length}):`);
      for (const s of withoutFolder) {
        console.log(`  - ${s}`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Failed to add initial products:', err);
  process.exit(1);
});
