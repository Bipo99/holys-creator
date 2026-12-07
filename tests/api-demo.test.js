import { test, expect, beforeEach } from 'vitest';
import { createDemoBackend } from '../src/area/api-demo.js';

let api;
beforeEach(async () => { api = createDemoBackend({ storage: null }); });

test('accesso demo come cliente vede solo i suoi post', async () => {
  await api.signInDemo('client');
  const s = await api.getSession();
  expect(s.profile.role).toBe('client');
  const posts = await api.listPosts();
  expect(posts.length).toBeGreaterThan(0);
  expect(posts.every((p) => p.client_id === s.profile.client_id)).toBe(true);
});
test('chiedi modifiche richiede commento e riporta in lavorazione', async () => {
  await api.signInDemo('client');
  const p = (await api.listPosts()).find((x) => x.stage === 'in_revisione');
  await expect(api.decide(p.id, 'changes', ' ')).rejects.toThrow('Il commento è obbligatorio.');
  const r = await api.decide(p.id, 'changes', 'Cambia colore');
  expect(r.stage).toBe('in_lavorazione');
  expect(r.changes_requested).toBe(true);
  await expect(api.decide(p.id, 'approve')).rejects.toThrow('Il post non è più in revisione.');
});
test('lo staff non approva e una nuova versione torna in revisione', async () => {
  await api.signInDemo('staff');
  const p = (await api.listPosts()).find((x) => x.stage === 'in_lavorazione');
  await expect(api.setStage(p.id, 'approvato')).rejects.toThrow('Solo il cliente può approvare un post.');
  const v = await api.addVersion(p.id, 'nuova', []);
  expect(v.number).toBeGreaterThan(0);
  const { post } = await api.getPost(p.id);
  expect(post.stage).toBe('in_revisione');
});
test('subscribe notifica i cambi', async () => {
  await api.signInDemo('staff');
  const seen = [];
  const off = api.subscribe((e) => seen.push(e.table));
  const p = (await api.listPosts())[0];
  await api.setStage(p.id, 'programmato');
  off();
  expect(seen).toContain('posts');
});
