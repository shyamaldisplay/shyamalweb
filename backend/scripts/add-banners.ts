import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface BannerSeed {
  fileName: string;
  title: string;
  subtitle: string;
  linkUrl: string;
  sortOrder: number;
}

const INITIAL_BANNERS: BannerSeed[] = [
  {
    sortOrder: 1,
    fileName: 'banner-01-gazebo-tents.jpg',
    title: 'Pop-up Gazebo Tents',
    subtitle: 'Sizes 6.5x6.5, 10x10 and 10x20 ft. Plain or printed with your brand.',
    linkUrl: '/category/gazebo-tents',
  },
  {
    sortOrder: 2,
    fileName: 'banner-02-printed-gazebo.jpg',
    title: 'Your Brand on Every Side',
    subtitle: 'Printed gazebos with roof, back wall, side walls and valance.',
    linkUrl: '/product/printed-gazebo-full-branding',
  },
  {
    sortOrder: 3,
    fileName: 'banner-03-roll-up-standy.jpg',
    title: 'Roll Up Standees',
    subtitle: 'Regular and luxury standees in 6x3, 5x2 and 2.5x6 ft.',
    linkUrl: '/category/roll-up-standy',
  },
  {
    sortOrder: 4,
    fileName: 'banner-04-led-frames.jpg',
    title: 'Slim LED Frames',
    subtitle: 'Light boxes in A1, A2, A3 and A4 for shops and showrooms.',
    linkUrl: '/category/led-frames-and-boards',
  },
  {
    sortOrder: 5,
    fileName: 'banner-05-canopy-tents.jpg',
    title: 'Promotional Canopy Tents',
    subtitle: '4x4x7 and 6x6x7 ft canopies, plain or printed.',
    linkUrl: '/category/promotional-tables-and-canopy-tents',
  },
  {
    sortOrder: 6,
    fileName: 'banner-06-outdoor-umbrella.jpg',
    title: 'Outdoor Advertising Umbrellas',
    subtitle: 'Red, yellow, blue and orange with white.',
    linkUrl: '/category/outdoor-advertising-umbrella',
  },
];

function resolveBannerPicsDir(): string {
  const dir = path.resolve(__dirname, '../../banner pics');
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    throw new Error(`Could not find banner pics directory at: ${dir}`);
  }
  return dir;
}

async function checkLinkTargetExists(
  prisma: typeof import('../src/lib/prisma').prisma,
  linkUrl: string
): Promise<boolean> {
  if (linkUrl.startsWith('/category/')) {
    const slug = linkUrl.slice('/category/'.length).split(/[?#]/)[0];
    const found = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    return Boolean(found);
  }
  if (linkUrl.startsWith('/product/')) {
    const slug = linkUrl.slice('/product/'.length).split(/[?#]/)[0];
    const found = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    return Boolean(found);
  }
  return true;
}

async function main() {
  const bannerDir = resolveBannerPicsDir();
  const { prisma } = await import('../src/lib/prisma');
  const { uploadImage } = await import('../src/lib/cloudinary');

  const rows: Array<{
    title: string;
    link: string;
    status: 'created' | 'exists';
    imageUrl: string;
  }> = [];

  try {
    for (const item of INITIAL_BANNERS) {
      const existing = await prisma.banner.findFirst({
        where: { title: item.title },
        select: { id: true, imageUrl: true, linkUrl: true },
      });

      if (existing) {
        console.log(`[exists]  ${item.sortOrder}. ${item.title}`);
        rows.push({
          title: item.title,
          link: existing.linkUrl ?? item.linkUrl,
          status: 'exists',
          imageUrl: existing.imageUrl,
        });
        continue;
      }

      const filePath = path.join(bannerDir, item.fileName);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Missing banner image file: ${filePath}`);
      }

      const targetExists = await checkLinkTargetExists(prisma, item.linkUrl);
      if (!targetExists) {
        console.warn(
          `[warning] Target for banner "${item.title}" (${item.linkUrl}) was not found in DB; creating banner anyway.`
        );
      }

      const publicId = path.basename(item.fileName, path.extname(item.fileName));
      const uploaded = await uploadImage(filePath, 'shyamalsign/banners', {
        public_id: publicId,
        overwrite: true,
      });

      await prisma.banner.create({
        data: {
          title: item.title,
          subtitle: item.subtitle,
          imageUrl: uploaded.secure_url,
          publicId: uploaded.public_id,
          linkUrl: item.linkUrl,
          isActive: true,
          sortOrder: item.sortOrder,
        },
      });

      console.log(`[created] ${item.sortOrder}. ${item.title} -> ${uploaded.secure_url}`);
      rows.push({
        title: item.title,
        link: item.linkUrl,
        status: 'created',
        imageUrl: uploaded.secure_url,
      });
    }

    console.log('\nFinal results:');
    console.table(
      rows.map(({ title, link, status, imageUrl }) => ({
        title,
        link,
        status,
        'image URL': imageUrl,
      }))
    );

    const createdCount = rows.filter((r) => r.status === 'created').length;
    const existsCount = rows.filter((r) => r.status === 'exists').length;
    console.log(`Summary: ${createdCount} created, ${existsCount} exists (total processed: ${rows.length}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Failed to add initial banners:', err);
  process.exit(1);
});
