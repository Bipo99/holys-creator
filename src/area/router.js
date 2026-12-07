/** Hash routes: #/ (board), #/post/:id, #/clienti, #/nuovo */
export function parseRoute(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'post' && parts[1]) return { name: 'post', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'clienti') return { name: 'clients' };
  if (parts[0] === 'nuovo') return { name: 'new' };
  return { name: 'board' };
}
export const navigate = (hash) => { if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash; };
export const onRoute = (cb) => { addEventListener('hashchange', () => cb(parseRoute())); };
