import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { generateDocId, storage } from './firebase';

export interface CompressedPhotoResult {
  uploadedUrl?: string;
  previewUrl: string;
  sizeKb: number;
  uploadError?: boolean;
}

/**
 * Compresses a photo chosen from phone camera or gallery using HTML5 Canvas
 * so uploads stay fast on Algerian 4G connections.
 */
export function compressImageFile(file: File, maxWidth = 960, quality = 0.78): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Compression failed'));
          }
        },
        'image/jpeg',
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image failed to load'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses and uploads a phone photo to Firebase Storage.
 * Falls back gracefully with a local preview if Storage rules deny unauthenticated upload,
 * keeping Firestore documents free of large base64 blobs.
 */
export async function compressAndUploadPhoto(file: File): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Not an image file');
  }

  const blob = await compressImageFile(file);
  const previewUrl = URL.createObjectURL(blob);
  const sizeKb = Math.max(1, Math.round(blob.size / 1024));

  try {
    const fileId = generateDocId('photo');
    const storageRef = ref(storage, `listings/uploads/${fileId}.jpg`);
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    const uploadedUrl = await getDownloadURL(storageRef);
    URL.revokeObjectURL(previewUrl);
    return { uploadedUrl, previewUrl: uploadedUrl, sizeKb };
  } catch {
    return { previewUrl, sizeKb, uploadError: true };
  }
}
