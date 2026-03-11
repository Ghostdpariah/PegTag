/**
 * Server-side product image optimization.
 * Resize to max 1200px (longest side), output WebP for small file size.
 * Call from server actions only (uses sharp).
 */

import sharp from "sharp";

const MAX_DIMENSION_PX = 1200;
const WEBP_QUALITY = 85;
const ACCEPTED_INPUT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const PRODUCT_IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024; // 10MB
export const PRODUCT_IMAGE_UPLOAD_MAX_MB = 10;

export function isAcceptedProductImageType(mime: string): boolean {
  return ACCEPTED_INPUT_TYPES.includes(mime as (typeof ACCEPTED_INPUT_TYPES)[number]);
}

export type OptimizeResult = { buffer: Buffer; contentType: string };

/**
 * Resize image to max 1200px on longest side, convert to WebP.
 * Returns buffer and content type for storage upload.
 */
export async function optimizeProductImage(
  inputBuffer: Buffer,
  mimeType: string,
): Promise<OptimizeResult> {
  const pipeline = sharp(inputBuffer);
  const meta = await pipeline.metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const scale =
    w > MAX_DIMENSION_PX || h > MAX_DIMENSION_PX
      ? MAX_DIMENSION_PX / Math.max(w, h)
      : 1;

  const width = scale < 1 ? Math.round(w * scale) : w;
  const height = scale < 1 ? Math.round(h * scale) : h;

  const output = await sharp(inputBuffer)
    .resize(width, height, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();

  return { buffer: output, contentType: "image/webp" };
}
