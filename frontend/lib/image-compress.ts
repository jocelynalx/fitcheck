const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_DIMENSION = 1600;
const QUALITY_STEPS = [0.85, 0.72, 0.6, 0.45, 0.3];

export async function compressForUpload(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    bitmap.close();
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    let smallest: Blob | null = null;
    for (const quality of QUALITY_STEPS) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (!blob) continue;
      if (!smallest || blob.size < smallest.size) smallest = blob;
      if (blob.size <= MAX_UPLOAD_BYTES) {
        return new File([blob], "photo.jpg", { type: "image/jpeg" });
      }
    }
    // Never got under budget (extreme resolution). The smallest attempt is
    // still far better than the untouched original.
    return smallest ? new File([smallest], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
