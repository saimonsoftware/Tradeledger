import "server-only";

import sharp from "sharp";

/**
 * PDFs can't embed WebP (how screenshots are stored), so each one is converted to
 * a JPEG that fits an A4 page. A broken file is skipped rather than failing the PDF.
 */
export async function toPdfImage(file: Buffer): Promise<Buffer | null> {
  try {
    return await sharp(file, { limitInputPixels: 40_000_000 })
      .rotate() // respect the photo's orientation
      .resize({ width: 1800, height: 2400, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }) // transparent PNGs on white, like the page
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    return null;
  }
}
