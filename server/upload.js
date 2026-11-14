import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import multer from 'multer';
import sharp from 'sharp';
import { HttpError } from './util.js';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError('Only JPG, PNG or WebP images are allowed.')),
});

export const uploadMw = (field, max) => (req, res, next) =>
  upload.array(field, max)(req, res, (err) => {
    if (!err) return next();
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 5 MB each).' : err.message || 'Upload failed.';
    res.status(400).json({ error: msg });
  });

// Re-encodes every upload (strips metadata, caps size) so only real images are ever stored.
export async function saveImage(buffer) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = crypto.randomBytes(10).toString('hex') + '.jpg';
  try {
    await sharp(buffer)
      .rotate()
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(path.join(UPLOAD_DIR, name));
  } catch {
    throw new HttpError('That file is not a valid image.');
  }
  return `/uploads/${name}`;
}

export const removeImage = (url) =>
  url && url.startsWith('/uploads/') ? fs.unlink(path.join(UPLOAD_DIR, path.basename(url))).catch(() => {}) : null;
