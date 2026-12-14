import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { deleteImage, uploadImage } from '../../lib/cloudinary';
import { validate } from '../../middleware/validate';
import { AppError } from '../../middleware/error';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many uploads. Please try again later.',
    },
  },
});

const ALLOWED_FOLDERS = new Set(['products', 'categories', 'banners', 'logo']);
const ALLOWED_MIMETYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 8,
  },
});

function hasValidImageMagicBytes(buf: Buffer, mimetype: string): boolean {
  if (mimetype === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimetype === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

const deleteUploadSchema = z.object({
  publicId: z.string().trim().min(1, 'publicId is required'),
});

router.post(
  '/',
  uploadLimiter,
  upload.fields([
    { name: 'file', maxCount: 8 },
    { name: 'files', maxCount: 8 },
  ]),
  async (req, res, next) => {
    try {
      const filesMap = req.files as Record<string, Express.Multer.File[]> | undefined;
      const files = [...(filesMap?.file ?? []), ...(filesMap?.files ?? [])];

      if (files.length === 0) {
        throw new AppError(400, 'At least one image file (field "file" or "files") is required');
      }
      if (files.length > 8) {
        throw new AppError(400, 'Maximum 8 images can be uploaded at once');
      }

      const rawFolder =
        (typeof req.body?.folder === 'string' && req.body.folder.trim()) ||
        (typeof req.query?.folder === 'string' && req.query.folder.trim()) ||
        'products';

      if (!ALLOWED_FOLDERS.has(rawFolder)) {
        throw new AppError(400, 'Invalid folder. Allowed: products, categories, banners, logo');
      }

      for (const file of files) {
        if (!ALLOWED_MIMETYPES.has(file.mimetype) || !hasValidImageMagicBytes(file.buffer, file.mimetype)) {
          throw new AppError(
            400,
            `Invalid file "${file.originalname}". Only valid JPG, PNG, or WebP images are allowed.`
          );
        }
      }

      const results = await Promise.all(
        files.map(async (file) => {
          const uploaded = await uploadImage(file.buffer, `shyamalsign/${rawFolder}`);
          return {
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
            width: uploaded.width,
            height: uploaded.height,
          };
        })
      );

      res.status(201).json({ data: results });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/', validate({ body: deleteUploadSchema }), async (req, res, next) => {
  try {
    const { publicId } = req.body as z.infer<typeof deleteUploadSchema>;
    await deleteImage(publicId);
    res.json({ data: { deleted: true, publicId } });
  } catch (err) {
    next(err);
  }
});

export default router;
