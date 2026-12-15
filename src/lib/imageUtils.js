// Product photos are stored as small JPEG data URLs so they travel with the
// product record and appear on every device after the next cloud sync.
export const PRODUCT_IMAGE_FALLBACK = '/product-placeholder.svg';
export const MAX_PRODUCT_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_SYNC_IMAGE_CHARS = 90_000;

export function normalizeProductImageSource(value) {
  if (typeof value !== 'string' || value.length > 350_000) return PRODUCT_IMAGE_FALLBACK;
  if (value === PRODUCT_IMAGE_FALLBACK) return value;
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  if (/^\/images\/[a-z0-9/_-]+\.(?:png|jpe?g|webp|svg)$/i.test(value)) return value;
  return PRODUCT_IMAGE_FALLBACK;
}

function drawImageToJpeg(image, width, height, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not prepare the product photo.');
  // Transparent PNGs should have a white background when converted to JPEG.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

function fitDimensions(width, height, maxDim) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

function loadImageFile(file) {
  if (typeof createImageBitmap === 'function') return createImageBitmap(file);
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This photo format could not be opened. Choose a JPG, PNG, or WebP photo.'));
    };
    image.src = objectUrl;
  });
}

export async function compressImageFile(file, maxDim = 700, quality = 0.72) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Choose an image file to upload.');
  }
  if (!file.size || file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error('Choose a photo smaller than 15 MB.');
  }

  let image;
  try {
    image = await loadImageFile(file);
    const dimensions = fitDimensions(image.width, image.height, maxDim);
    return drawImageToJpeg(image, dimensions.width, dimensions.height, quality);
  } catch (error) {
    if (error instanceof Error && error.message) throw error;
    throw new Error('This photo could not be opened. Choose a JPG, PNG, or WebP photo.');
  } finally {
    image?.close?.();
  }
}

// Shrink large inline images before sync so a few product photos cannot exceed
// the API body limit and cloud images remain small enough for mobile networks.
export function compressBase64IfLarge(dataUrl, maxChars = MAX_SYNC_IMAGE_CHARS) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image') || dataUrl.length <= maxChars) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        for (const [maxDim, quality] of [[600, 0.68], [480, 0.58], [360, 0.5], [280, 0.42]]) {
          const dimensions = fitDimensions(image.width, image.height, maxDim);
          const compressed = drawImageToJpeg(image, dimensions.width, dimensions.height, quality);
          if (compressed.length <= maxChars) {
            resolve(compressed);
            return;
          }
        }
        // The final small version is preferable to sending a large image that
        // may cause the whole device sync request to be rejected.
        const dimensions = fitDimensions(image.width, image.height, 220);
        resolve(drawImageToJpeg(image, dimensions.width, dimensions.height, 0.35));
      } catch {
        resolve(dataUrl);
      }
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}
