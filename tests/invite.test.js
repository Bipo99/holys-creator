import { test, expect, vi } from 'vitest';
import { handleInvite } from '../api/invite.js';

const deps = (role = 'staff') => ({
  siteUrl: 'https://x.it',
  getUserFromToken: vi.fn(async (t) => (t === 'good' ? { id: 'u1' } : null)),
  getRole: vi.fn(async () => role),
  clientExists: vi.fn(async (id) => id === 'c1'),
  inviteUserByEmail: vi.fn(async () => ({ error: null })),
});
const body = { email: 'nuovo@cliente.it', fullName: 'Nuovo', clientId: 'c1' };

test('senza token: 401', async () => {
  expect((await handleInvite({ headers: {}, body }, deps())).status).toBe(401);
});
test('utente cliente: 403', async () => {
  const d = deps('client');
  expect((await handleInvite({ headers: { authorization: 'Bearer good' }, body }, d)).status).toBe(403);
  expect(d.inviteUserByEmail).not.toHaveBeenCalled();
});
test('email non valida: 400', async () => {
  const r = await handleInvite({ headers: { authorization: 'Bearer good' }, body: { ...body, email: 'abc' } }, deps());
  expect(r.status).toBe(400);
  expect(r.body.error).toBe('Email non valida.');
});
test('cliente inesistente: 400', async () => {
  const r = await handleInvite({ headers: { authorization: 'Bearer good' }, body: { ...body, clientId: 'zzz' } }, deps());
  expect(r.status).toBe(400);
});
test('staff valido: 200 e invito come client', async () => {
  const d = deps();
  const r = await handleInvite({ headers: { authorization: 'Bearer good' }, body }, d);
  expect(r).toEqual({ status: 200, body: { ok: true } });
  expect(d.inviteUserByEmail).toHaveBeenCalledWith('nuovo@cliente.it', {
    data: { role: 'client', client_id: 'c1', full_name: 'Nuovo' },
    redirectTo: 'https://x.it/area/',
  });
});
