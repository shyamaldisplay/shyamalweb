import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

type ProductUploadStatus = 'uploaded' | 'skipped' | 'no product found' | 'failed';

interface StoredImage {
  url: string;
  publicId: string;
}

interface ProductResultRow {
  slug: string;
  status: ProductUploadStatus;
  imageCount: number;
  note?: string;
}

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const CONCURRENCY = 3;

function resolveProductPicsDir(): string {
  const candidates = [
    path.resolve(__dirname, '../../product pics/product-pics'),
    path.resolve(__dirname, '../../product-pics'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  throw new Error(`Could not find product-pics directory. Checked: ${candidates.join(', ')}`);
}

function parseStoredImages(value: unknown): StoredImage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is StoredImage =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as StoredImage).url === 'string' &&
      typeof (item as StoredImage).publicId === 'string'
  );
}

async function main() {
  const force = process.argv.includes('--force');
  const picsDir = resolveProductPicsDir();

  const { prisma } = await import('../src/lib/prisma');
  const { uploadImage, deleteImage } = await import('../src/lib/cloudinary');

  const results: ProductResultRow[] = [];
  const unmatchedFolders: string[] = [];

  try {
    const folderNames = fs
      .readdirSync(picsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));

    console.log(`Source directory: ${picsDir}`);
    console.log(`Mode: ${force ? '--force (replace existing images)' : 'fill empty images only'}`);
    console.log(`Folders found: ${folderNames.length}\n`);

    let nextIndex = 0;

    async function processFolder(slug: string): Promise<ProductResultRow> {
      const folderPath = path.join(picsDir, slug);
      const files = fs
        .readdirSync(folderPath, { withFileTypes: true })
        .filter((f) => f.isFile() && IMAGE_EXTENSIONS.has(path.extname(f.name).toLowerCase()))
        .map((f) => f.name)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

      if (files.length === 0) {
        console.warn(`[skipped] ${slug}: no image files in folder`);
        return { slug, status: 'skipped', imageCount: 0, note: 'empty folder' };
      }

      const product = await prisma.product.findUnique({
        where: { slug },
        select: { id: true, slug: true, images: true },
      });

      if (!product) {
        console.warn(`[no product found] ${slug}`);
        unmatchedFolders.push(slug);
        return { slug, status: 'no product found', imageCount: 0 };
      }

      const existingImages = parseStoredImages(product.images);
      if (existingImages.length > 0 && !force) {
        console.log(`[skipped] ${slug}: already has images (${existingImages.length})`);
        return { slug, status: 'skipped', imageCount: existingImages.length, note: 'already has images' };
      }

      const uploadedImages: StoredImage[] = [];
      try {
        for (let i = 0; i < files.length; i += 1) {
          const fileName = files[i];
          const filePath = path.join(folderPath, fileName);
          const nn = String(i + 1).padStart(2, '0');
          const publicId = `${slug}-${nn}`;

          const uploaded = await uploadImage(filePath, 'shyamalsign/products', {
            public_id: publicId,
            overwrite: true,
          });

          uploadedImages.push({
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
          });
        }

        await prisma.product.update({
          where: { id: product.id },
          data: {
            images: uploadedImages as unknown as object,
          },
        });

        if (force && existingImages.length > 0) {
          const newPublicIds = new Set(uploadedImages.map((img) => img.publicId));
          for (const oldImg of existingImages) {
            if (oldImg.publicId && !newPublicIds.has(oldImg.publicId)) {
              try {
                await deleteImage(oldImg.publicId);
              } catch (delErr) {
                console.warn(
                  `[warning] Updated "${slug}", but failed to delete old asset "${oldImg.publicId}":`,
                  delErr
                );
              }
            }
          }
        }

        console.log(`[uploaded] ${slug}: ${uploadedImages.length} image(s)`);
        return { slug, status: 'uploaded', imageCount: uploadedImages.length };
      } catch (err) {
        // Roll back any partial uploads from this product attempt
        for (const partial of uploadedImages) {
          try {
            await deleteImage(partial.publicId);
          } catch {
            // best-effort cleanup
          }
        }
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[failed] ${slug}: ${message}`);
        return { slug, status: 'failed', imageCount: 0, note: message };
      }
    }

    async function worker() {
      while (nextIndex < folderNames.length) {
        const idx = nextIndex;
        nextIndex += 1;
        const slug = folderNames[idx];
        const row = await processFolder(slug);
        results[idx] = row;
      }
    }

    const workers = Array.from({ length: Math.min(CONCURRENCY, Math.max(folderNames.length, 1)) }, () =>
      worker()
    );
    await Promise.all(workers);

    const allProducts = await prisma.product.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { slug: true, images: true },
    });

    const productsWithoutImages = allProducts
      .filter((p) => parseStoredImages(p.images).length === 0)
      .map((p) => p.slug);

    console.log('\nFinal results:');
    console.table(
      results.map(({ slug, status, imageCount }) => ({
        slug,
        status,
        'image count': imageCount,
      }))
    );

    const uploadedCount = results.filter((r) => r.status === 'uploaded').length;
    const skippedCount = results.filter((r) => r.status === 'skipped').length;
    const notFoundCount = results.filter((r) => r.status === 'no product found').length;
    const failedCount = results.filter((r) => r.status === 'failed').length;

    console.log(
      `Summary: ${uploadedCount} uploaded, ${skippedCount} skipped, ${notFoundCount} no product found, ${failedCount} failed.`
    );

    console.log('\nExisting product slugs without images:');
    if (productsWithoutImages.length === 0) {
      console.log('  (none)');
    } else {
      for (const s of productsWithoutImages) console.log(`  - ${s}`);
    }

    console.log('\nFolders with no matching product:');
    if (unmatchedFolders.length === 0) {
      console.log('  (none)');
    } else {
      for (const s of unmatchedFolders.sort()) console.log(`  - ${s}`);
    }

    console.log('\nAll existing product slugs in DB:');
    if (allProducts.length === 0) {
      console.log('  (none — database currently has 0 products)');
    } else {
      for (const p of allProducts) console.log(`  - ${p.slug}`);
    }

    if (failedCount > 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Upload product images script failed:', err);
  process.exit(1);
});
