export function isRenderableImageSrc(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  return /^(https?:\/\/|\/|data:image\/|blob:)/i.test(trimmed);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Selected file is not a valid image.'));
    img.src = src;
  });
}

export async function processImageUpload(
  file: File,
  options: { maxDimension?: number; maxDataUrlChars?: number } = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 480;
  const maxDataUrlChars = options.maxDataUrlChars ?? 650000;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, SVG, or ICO).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image file must be under 5 MB.');
  }

  const rawDataUrl = await readAsDataUrl(file);

  // Preserve vector SVG and ICO cleanly
  if (file.type === 'image/svg+xml' || file.type === 'image/x-icon' || file.type === 'image/vnd.microsoft.icon') {
    if (rawDataUrl.length > maxDataUrlChars) {
      throw new Error('SVG/ICO file is too large; optimize below 450 KB.');
    }
    return rawDataUrl;
  }

  if (typeof document === 'undefined') {
    return rawDataUrl;
  }

  const img = await loadImageElement(rawDataUrl);
  const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
  const targetWidth = Math.max(1, Math.round((img.width || maxDimension) * scale));
  const targetHeight = Math.max(1, Math.round((img.height || maxDimension) * scale));

  // If already compact and within dimensions, keep original quality
  if (scale === 1 && rawDataUrl.length <= 220000) {
    return rawDataUrl;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const pngUrl = canvas.toDataURL('image/png');
  if (pngUrl.length <= maxDataUrlChars) {
    return pngUrl;
  }

  const webpUrl = canvas.toDataURL('image/webp', 0.86);
  if (webpUrl.length <= maxDataUrlChars) {
    return webpUrl;
  }

  return canvas.toDataURL('image/jpeg', 0.82);
}
