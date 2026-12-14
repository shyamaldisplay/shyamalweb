import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

type ResultStatus = 'uploaded' | 'skipped' | 'failed';

interface UploadResultRow {
  slug: string;
  status: ResultStatus;
  url: string;
  note?: string;
}

function resolveCategoryPicsDir(): string {
  const candidates = [
    path.resolve(__dirname, '../../category pics/category-pics'),
    path.resolve(__dirname, '../../category-pics'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  throw new Error(`Could not find category-pics directory. Checked: ${candidates.join(', ')}`);
}

async function main() {
  const force = process.argv.includes('--force');
  const picsDir = resolveCategoryPicsDir();

  const { prisma } = await import('../src/lib/prisma');
  const { uploadImage, deleteImage } = await import('../src/lib/cloudinary');

  const results: UploadResultRow[] = [];
  let uploadedCount = 0;
  let alreadyHasImageCount = 0;
  let noImageProvidedCount = 0;
  let failedCount = 0;

  try {
    const entries = fs.readdirSync(picsDir, { withFileTypes: true });
    const jpgFiles = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.jpg'))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b));

    const fileSlugs = new Set<string>();

    console.log(`Source directory: ${picsDir}`);
    console.log(`Mode: ${force ? '--force (replace existing images)' : 'fill missing images only'}\n`);

    for (const fileName of jpgFiles) {
      const slug = path.basename(fileName, path.extname(fileName));
      fileSlugs.add(slug);
      const filePath = path.join(picsDir, fileName);

      try {
        const category = await prisma.category.findUnique({
          where: { slug },
          select: { id: true, slug: true, image: true, imagePublicId: true },
        });

        if (!category) {
          console.warn(`[warning] No category found with slug "${slug}" — skipping ${fileName}`);
          results.push({ slug, status: 'skipped', url: '-', note: 'category not found' });
          continue;
        }

        if (category.image !== null && !force) {
          console.log(`[skipped] ${slug}: already has image`);
          alreadyHasImageCount += 1;
          results.push({
            slug,
            status: 'skipped',
            url: category.image,
            note: 'already has image',
          });
          continue;
        }

        const oldPublicId = category.imagePublicId;
        const uploaded = await uploadImage(filePath, 'shyamalsign/categories', {
          public_id: slug,
          overwrite: true,
        });

        await prisma.category.update({
          where: { id: category.id },
          data: {
            image: uploaded.secure_url,
            imagePublicId: uploaded.public_id,
          },
        });

        if (force && oldPublicId && oldPublicId !== uploaded.public_id) {
          try {
            await deleteImage(oldPublicId);
          } catch (delErr) {
            console.warn(`[warning] Uploaded new image for "${slug}", but failed to delete old asset "${oldPublicId}":`, delErr);
          }
        }

        uploadedCount += 1;
        console.log(`[uploaded] ${slug} -> ${uploaded.secure_url}`);
        results.push({ slug, status: 'uploaded', url: uploaded.secure_url });
      } catch (err) {
        failedCount += 1;
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[failed]   ${slug}: ${message}`);
        results.push({ slug, status: 'failed', url: '-', note: message });
      }
    }

    const allCategories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { slug: true, image: true },
    });

    for (const cat of allCategories) {
      if (!fileSlugs.has(cat.slug)) {
        noImageProvidedCount += 1;
        console.log(`[skipped] ${cat.slug}: no image provided`);
        results.push({
          slug: cat.slug,
          status: 'skipped',
          url: cat.image ?? '-',
          note: 'no image provided',
        });
      }
    }

    console.log('\nFinal results:');
    console.table(results.map(({ slug, status, url }) => ({ slug, status, url })));

    console.log(
      `Summary: ${uploadedCount} uploaded, ${alreadyHasImageCount} already has image, ${noImageProvidedCount} no image provided, ${failedCount} failed.`
    );

    if (failedCount > 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Upload script failed:', err);
  process.exit(1);
});
