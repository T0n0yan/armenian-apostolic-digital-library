import { isHeic, sniffImageType } from "../utils/image-magic";

/**
 * Վերբեռնված նկարը՝ պահելու տեսքով. JPEG/PNG/WebP-ն մնում է ինչպես կա, HEIC-ը (Android-ի Chrome-ը
 * այն չի բացում) Cloudflare Images-ով դառնում է WebP ≤1920px (ամսական 5000 փոխարկումը անվճար է)։
 */
export async function normalizePhoto(bytes: Uint8Array, images: ImagesBinding | undefined): Promise<{ bytes: Uint8Array; type: "image/jpeg" | "image/png" | "image/webp" } | { error: string }> {
  const type = sniffImageType(bytes);
  if (type) return { bytes, type };
  if (!isHeic(bytes)) return { error: "Սա JPG, PNG, WebP կամ HEIC նկար չէ։" };
  const failed = { error: "HEIC նկարը չհաջողվեց փոխարկել։ Պահեք այն JPG և փորձեք նորից։" };
  if (!images) return failed;
  try {
    const result = await images.input(new Blob([bytes as Uint8Array<ArrayBuffer>]).stream())
      .transform({ width: 1920, height: 1920, fit: "scale-down" })
      .output({ format: "image/webp", quality: 82 });
    const webp = new Uint8Array(await result.response().arrayBuffer());
    return sniffImageType(webp) === "image/webp" ? { bytes: webp, type: "image/webp" } : failed;
  } catch (error) {
    console.error("heic", error);
    return failed;
  }
}
