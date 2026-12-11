/**
 * iPhone/Android HEIC/HEIF photos cannot be decoded by browser canvas or by the Linux server.
 * Convert them to JPEG in the browser first. Non-HEIC files are returned untouched.
 */
export const convertHeicIfNeeded = async (file: File): Promise<File> => {
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  const isHeic = /\.(heic|heif)$/.test(name) || type === 'image/heic' || type === 'image/heif';
  if (!isHeic) return file;

  const heic2any = (await import('heic2any')).default;
  const result = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  const blob = Array.isArray(result) ? result[0] : result;
  return new File([blob], (file.name || 'photo').replace(/\.[^/.]+$/, '') + '.jpg', {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
};
