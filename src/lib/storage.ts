import { storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export async function uploadProfilePhoto(
  userId: string,
  file: File,
  type: 'avatar' | 'photo' = 'avatar'
): Promise<string> {
  if (!storage) throw new Error('Firebase Storage not initialized');

  const extension = file.name.split('.').pop() || 'jpg';
  const filename = type === 'avatar'
    ? `avatar.${extension}`
    : `photo_${Date.now()}.${extension}`;

  const storageRef = ref(storage, `humans/${userId}/${filename}`);

  await uploadBytes(storageRef, file);
  const downloadUrl = await getDownloadURL(storageRef);

  return downloadUrl;
}

export async function uploadMultiplePhotos(
  userId: string,
  files: File[]
): Promise<string[]> {
  const uploadPromises = files.map((file) =>
    uploadProfilePhoto(userId, file, 'photo')
  );

  return Promise.all(uploadPromises);
}
