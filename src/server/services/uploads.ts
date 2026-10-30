// src/server/services/uploads.ts
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getUploadsDir } from '../config/env';

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

const MIME_TO_EXT: Record<SupportedImageMime, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Inspects magic bytes of a binary buffer to detect real image format,
 * preventing disguised HTML/SVG/script file uploads.
 */
export function detectImageMimeFromBuffer(buf: Buffer): SupportedImageMime | null {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export interface SavedUploadResult {
  url: string;
  filename: string;
  mimeType: SupportedImageMime;
  size: number;
}

/**
 * Validates and persists a base64 / data-URL encoded watch photo into `data/uploads/`.
 */
export function saveBase64WatchImage(dataInput: string): SavedUploadResult {
  if (!dataInput || typeof dataInput !== 'string') {
    const err: any = new Error('Image payload (dataBase64) is required');
    err.status = 400;
    err.code = 'ValidationError';
    throw err;
  }

  let rawBase64 = dataInput.trim();
  const dataUrlMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/s);
  if (dataUrlMatch) {
    rawBase64 = dataUrlMatch[2].trim();
  }

  // Reject malformed non-base64 payloads cleanly
  const cleanBase64 = rawBase64.replace(/\s+/g, '');
  if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    const err: any = new Error('Malformed base64 image data');
    err.status = 400;
    err.code = 'InvalidImageData';
    throw err;
  }

  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0) {
    const err: any = new Error('Uploaded image file is empty');
    err.status = 400;
    err.code = 'InvalidImageData';
    throw err;
  }

  if (buffer.length > MAX_UPLOAD_SIZE_BYTES) {
    const err: any = new Error('Image file exceeds maximum allowed size of 5 MB');
    err.status = 413;
    err.code = 'PayloadTooLarge';
    throw err;
  }

  const detectedMime = detectImageMimeFromBuffer(buffer);
  if (!detectedMime) {
    const err: any = new Error('Unsupported or invalid image format. Allowed formats: JPEG, PNG, WebP');
    err.status = 400;
    err.code = 'UnsupportedMediaType';
    throw err;
  }

  const ext = MIME_TO_EXT[detectedMime];
  const filename = `${crypto.randomUUID()}${ext}`;
  const uploadsDir = getUploadsDir();

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const targetPath = path.join(uploadsDir, filename);
  fs.writeFileSync(targetPath, buffer);

  return {
    url: `/uploads/${filename}`,
    filename,
    mimeType: detectedMime,
    size: buffer.length,
  };
}
