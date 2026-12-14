import path from 'node:path';
import dotenv from 'dotenv';
import { generateUniqueSlug } from '../src/lib/slug';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface CategorySeedInput {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

const INITIAL_CATEGORIES: CategorySeedInput[] = [
  {
    sortOrder: 1,
    name: 'Printing Rolls',
    slug: 'printing-rolls',
    description: 'Vinyl, flex, star, canvas and wallpaper printing rolls.',
  },
  {
    sortOrder: 2,
    name: 'Roll Up Standy',
    slug: 'roll-up-standy',
    description: 'Regular and luxury roll up standees in multiple sizes.',
  },
  {
    sortOrder: 3,
    name: 'PVC Foam Sheets',
    slug: 'pvc-foam-sheets',
    description: 'PVC foam sheets for signage and display work.',
  },
  {
    sortOrder: 4,
    name: 'LED Frames and Boards',
    slug: 'led-frames-and-boards',
    description: 'Slim LED frames, A4 table top LED frames, fabric boards and LED menu books.',
  },
  {
    sortOrder: 5,
    name: 'Lollipop Display Flange',
    slug: 'lollipop-display-flange',
    description: 'Advertising lollipop flanges in 18x18 and 24x24 inch, plus routing lollipop.',
  },
  {
    sortOrder: 6,
    name: 'Clip On Frames',
    slug: 'clip-on-frames',
    description: 'Clip on frames in black and silver, all sizes available.',
  },
  {
    sortOrder: 7,
    name: 'Outdoor Advertising Umbrella',
    slug: 'outdoor-advertising-umbrella',
    description: 'Outdoor advertising umbrellas in red, yellow, blue and orange with white.',
  },
  {
    sortOrder: 8,
    name: 'Promotional Tables and Canopy Tents',
    slug: 'promotional-tables-and-canopy-tents',
    description: 'Promotional advertising tables and canopy tents in 4x4x7 and 6x6x7 sizes, plain or printed.',
  },
  {
    sortOrder: 9,
    name: 'Gazebo Tents',
    slug: 'gazebo-tents',
    description: 'Pop-up gazebo tents in 6.5x6.5, 10x10 and 10x20 sizes, plain or printed.',
  },
  {
    sortOrder: 10,
    name: 'Display Stands',
    slug: 'display-stands',
    description: 'Wood easels, aluminium tripod easels, A-frame stands, magnetic pop ups and adjustable backdrops.',
  },
  {
    sortOrder: 11,
    name: 'LED Lights and Power Supply',
    slug: 'led-lights-and-power-supply',
    description: 'LED power supplies from 60 W to 700 W, LED light modules and direct LED.',
  },
  {
    sortOrder: 12,
    name: 'Digital Printing Ink and Adhesives',
    slug: 'digital-printing-ink-and-adhesives',
    description: 'Digital printing ink, eco ink, instant adhesive gum and rivets.',
  },
];

async function main() {
  const { prisma } = await import('../src/lib/prisma');

  let created = 0;
  let existing = 0;

  try {
    for (const item of INITIAL_CATEGORIES) {
      const slug = await generateUniqueSlug(item.name, async () => false);
      if (slug !== item.slug) {
        throw new Error(`Slug mismatch for "${item.name}": expected "${item.slug}", got "${slug}"`);
      }

      const found = await prisma.category.findUnique({
        where: { slug },
        select: { id: true },
      });

      await prisma.category.upsert({
        where: { slug },
        update: {},
        create: {
          name: item.name,
          slug,
          description: item.description,
          image: null,
          isActive: true,
          sortOrder: item.sortOrder,
        },
      });

      if (found) {
        existing += 1;
        console.log(`[existing] ${item.sortOrder}. ${item.name} (${slug})`);
      } else {
        created += 1;
        console.log(`[created]  ${item.sortOrder}. ${item.name} (${slug})`);
      }
    }

    console.log(`\nSummary: ${created} created, ${existing} existing (total processed: ${INITIAL_CATEGORIES.length}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Failed to add initial categories:', err);
  process.exit(1);
});
