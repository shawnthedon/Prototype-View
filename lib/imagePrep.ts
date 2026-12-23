// Image Preparation Engine (Spec §3C, §6)
// - Validates format, corrects orientation, preserves aspect ratio
// - Resizes generation copy to max 300×300, compresses to ≤180 KB
// - NEVER overwrites the original photograph

export const GEN_MAX_WIDTH = 300;
export const GEN_MAX_HEIGHT = 300;
export const GEN_MAX_PAYLOAD_BYTES = 180 * 1024;

export interface PreparedImage {
  dataUrl: string;
  width: number;
  height: number;
  payloadBytes: number;
  quality: number;
}

export function dataUrlToBytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  // base64 → bytes (approx, without decoding full buffer)
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

export function validateImageFile(file: File): string | null {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    return `Unsupported format "${file.type || "unknown"}". Use JPEG, PNG or WebP.`;
  }
  if (file.size > 20 * 1024 * 1024) {
    return "File exceeds 20 MB. Please compress before upload.";
  }
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Rotate an image data URL by 90° steps (0/90/180/270).
 * Returns a new data URL; original is untouched.
 */
export async function rotateImageDataUrl(
  dataUrl: string,
  degrees: number
): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  const swap = degrees === 90 || degrees === 270;
  canvas.width = swap ? img.height : img.width;
  canvas.height = swap ? img.width : img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  return canvas.toDataURL("image/jpeg", 0.92);
}

/**
 * Prepare the generation copy: fit within 300×300 preserving aspect ratio,
 * JPEG-compressed, payload ≤180 KB (quality stepped down if needed).
 */
export async function prepareGenerationImage(
  originalDataUrl: string
): Promise<PreparedImage> {
  const img = await loadImage(originalDataUrl);
  const scale = Math.min(
    GEN_MAX_WIDTH / img.width,
    GEN_MAX_HEIGHT / img.height,
    1
  );
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0, width, height);

  // Step quality down until payload fits the limit
  let quality = 0.82;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  let bytes = dataUrlToBytes(dataUrl);
  while (bytes > GEN_MAX_PAYLOAD_BYTES && quality > 0.3) {
    quality = Math.round((quality - 0.1) * 100) / 100;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    bytes = dataUrlToBytes(dataUrl);
  }

  return { dataUrl, width, height, payloadBytes: bytes, quality };
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
