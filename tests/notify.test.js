import { test, expect, vi } from 'vitest';
import { handleNotify } from '../api/notify.js';

const record = { kind: 'approved', post_id: 'p1', client_id: 'c1', actor_id: 'u1' };
const deps = (over = {}) => ({
  secret: 's3cret',
  resendKey: 'rk',
  from: 'Holys <n@x.it>',
  siteUrl: 'https://x.it',
  loadContext: vi.fn(async () => ({ post: { id: 'p1', title: 'T' }, clientName: 'C', clientUsers: [{ email: 'c@x.it' }], staffUsers: [{ email: 's@x.it' }], actorName: 'A' })),
  send: vi.fn(async () => ({ ok: true })),
  ...over,
});

test('senza segreto valido: 401 e nessun invio', async () => {
  const d = deps();
  const r = await handleNotify({ headers: { 'x-notify-secret': 'no' }, body: { type: 'INSERT', record } }, d);
  expect(r.status).toBe(401);
  expect(d.send).not.toHaveBeenCalled();
});
test('evento approvato: invia allo staff', async () => {
  const d = deps();
  const r = await handleNotify({ headers: { 'x-notify-secret': 's3cret' }, body: { type: 'INSERT', record } }, d);
  expect(r.status).toBe(200);
  expect(d.send).toHaveBeenCalledWith(expect.objectContaining({ to: ['s@x.it'], from: 'Holys <n@x.it>' }));
});
test('senza chiave Resend: 200 skipped, nessun invio', async () => {
  const d = deps({ resendKey: '' });
  const r = await handleNotify({ headers: { 'x-notify-secret': 's3cret' }, body: { type: 'INSERT', record } }, d);
  expect(r).toEqual({ status: 200, body: { skipped: true } });
  expect(d.send).not.toHaveBeenCalled();
});
test('evento che non notifica: 200 senza invio', async () => {
  const d = deps();
  const r = await handleNotify({ headers: { 'x-notify-secret': 's3cret' }, body: { type: 'INSERT', record: { ...record, kind: 'new_version' } } }, d);
  expect(r.status).toBe(200);
  expect(d.send).not.toHaveBeenCalled();
});
