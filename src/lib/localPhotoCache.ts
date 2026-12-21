/**
 * Lightweight browser-side photo preview cache so uploaded image files render
 * immediately in the user's browser without storing binary/base64 blobs in Firestore.
 */

const CACHE_PREFIX = 'lol_photo_preview_';

export function compressImageFile(file: File, maxWidth = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image size must be under 8 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image content.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image compression is not available in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function saveLocalPhotoPreview(recordId: string, dataUrl: string): boolean {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${recordId}`, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function getLocalPhotoPreview(recordId: string): string | null {
  try {
    return localStorage.getItem(`${CACHE_PREFIX}${recordId}`);
  } catch {
    return null;
  }
}

export function removeLocalPhotoPreview(recordId: string): void {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${recordId}`);
  } catch {
    // Ignore storage access errors
  }
}
