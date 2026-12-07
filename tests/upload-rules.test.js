import { test, expect } from 'vitest';
import { validateFile, MAX_BYTES } from '../src/area/upload-rules.js';

test('limite 50 MB', () => {
  expect(MAX_BYTES).toBe(50 * 1024 * 1024);
  expect(validateFile({ size: 60 * 1024 * 1024, type: 'video/mp4' })).toEqual({ ok: false, error: 'Il file supera i 50 MB.' });
  expect(validateFile({ size: MAX_BYTES, type: 'video/mp4' })).toEqual({ ok: true });
});
test('formati ammessi', () => {
  expect(validateFile({ size: 1000, type: 'image/gif' })).toEqual({ ok: false, error: 'Formato non supportato: usa JPG, PNG, WEBP, MP4 o MOV.' });
  for (const type of ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']) {
    expect(validateFile({ size: 1000, type })).toEqual({ ok: true });
  }
});
