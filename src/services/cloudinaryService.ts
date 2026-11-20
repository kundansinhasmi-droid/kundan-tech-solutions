import { auth } from '../lib/firebase';

export type CloudinaryFolderType = 'products' | 'stores' | 'categories';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

interface SignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  allowedFormats: string;
  error?: string;
}

export function validateImageFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) || !ALLOWED_EXTENSIONS.has(ext)) {
    return 'Unsupported file format. Please upload a JPG, JPEG, PNG, or WebP image.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image exceeds the 5 MB size limit. Please choose a smaller file.';
  }
  return null;
}

export async function uploadImageToCloudinary(params: {
  file: File;
  folderType: CloudinaryFolderType;
  storeId?: string;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const { file, folderType, storeId, onProgress } = params;

  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must be signed in to upload images.');
  }

  const idToken = await currentUser.getIdToken();

  // 1. Request signed upload parameters from /api/cloudinary-signature
  const sigRes = await fetch('/api/cloudinary-signature', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      folderType,
      ...(storeId ? { storeId } : {}),
    }),
  });

  const sigData = (await sigRes.json().catch(() => ({}))) as Partial<SignatureResponse>;
  if (!sigRes.ok || !sigData.signature || !sigData.cloudName || !sigData.apiKey) {
    throw new Error(sigData.error || 'Failed to authorize Cloudinary image upload.');
  }

  // 2. Upload directly to Cloudinary using signed parameters
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sigData.apiKey);
  formData.append('timestamp', String(sigData.timestamp));
  formData.append('signature', sigData.signature);
  if (sigData.folder) {
    formData.append('folder', sigData.folder);
  }
  if (sigData.allowedFormats) {
    formData.append('allowed_formats', sigData.allowedFormats);
  }

  const uploadEndpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sigData.cloudName)}/image/upload`;

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadEndpoint);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const responseJson = JSON.parse(xhr.responseText || '{}') as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300 && responseJson.secure_url) {
          onProgress?.(100);
          resolve(responseJson.secure_url);
        } else {
          reject(
            new Error(
              responseJson.error?.message || `Cloudinary upload failed (HTTP ${xhr.status}).`
            )
          );
        }
      } catch {
        reject(new Error('Invalid response received from Cloudinary.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading image to Cloudinary.'));
    };

    xhr.send(formData);
  });
}
