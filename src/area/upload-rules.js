export const MAX_BYTES = 50 * 1024 * 1024;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'];

export function validateFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) return { ok: false, error: 'Formato non supportato: usa JPG, PNG, WEBP, MP4 o MOV.' };
  if (file.size > MAX_BYTES) return { ok: false, error: 'Il file supera i 50 MB.' };
  return { ok: true };
}
