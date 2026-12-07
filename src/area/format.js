export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const CHANNELS = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube', altro: 'Altro' };
export const channelLabel = (c) => CHANNELS[c] ?? c;
export const CHANNEL_IDS = Object.keys(CHANNELS);
export const FORMAT_IDS = ['post', 'carosello', 'reel', 'storia', 'video'];

const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
/** '2026-12-12' → '12 dic' (date-only strings, no timezone shift) */
export function shortDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}
/** timestamp → '7 dic, 15:20' in local time */
export function dateTime(ts) {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
