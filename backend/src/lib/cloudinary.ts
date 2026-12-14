import 'dotenv/config';
import type {} from 'multer';
import { v2 as cloudinary, UploadApiOptions, UploadApiResponse } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export type UploadableFile = Express.Multer.File | Buffer | string;

export async function uploadImage(
  file: UploadableFile,
  folder = 'shyamalsign/',
  extraOptions: Partial<UploadApiOptions> = {}
): Promise<UploadApiResponse> {
  const options: UploadApiOptions = {
    folder,
    resource_type: 'image',
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    ...extraOptions,
  };

  if (typeof file === 'string') {
    return cloudinary.uploader.upload(file, options);
  }

  if (!Buffer.isBuffer(file) && file.path) {
    return cloudinary.uploader.upload(file.path, options);
  }

  const buffer = Buffer.isBuffer(file) ? file : file.buffer;
  if (!buffer) {
    throw new Error('Invalid file input: missing buffer or path');
  }

  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error || !result) {
        reject(error ?? new Error('Cloudinary upload failed'));
        return;
      }
      resolve(result);
    });
    stream.end(buffer);
  });
}

export async function deleteImage(publicId: string) {
  return cloudinary.uploader.destroy(publicId);
}

export default cloudinary;
