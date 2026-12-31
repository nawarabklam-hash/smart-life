/**
 * Makes a photo smaller in the browser before it is uploaded (owner's request): at most 1600px wide,
 * WebP at quality 0.82. The server still makes its own three sizes; this only saves upload time on a
 * phone connection. Safari cannot write WebP: a JPEG photo becomes a smaller JPEG there (a PNG stays,
 * JPEG has no transparency). Anything that cannot be redrawn (or comes out bigger) is sent as it was.
 * `maxHeight`: for uploads the API refuses above a size in pixels, however long the picture is.
 */
const MAX_WIDTH = 1600;
const QUALITY = 0.82;

export async function compressImage(file: File, { maxHeight = Infinity }: { maxHeight?: number } = {}): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, maxHeight / bitmap.height);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  let blob = await encode("image/webp");
  // A browser without a WebP encoder returns PNG instead.
  if (blob?.type !== "image/webp") blob = file.type === "image/jpeg" ? await encode("image/jpeg") : null;
  if (!blob || blob.size >= file.size) return file;
  const name = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`, { type: blob.type });
}
