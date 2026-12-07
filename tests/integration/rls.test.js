import { describe, test, expect, beforeEach } from 'vitest';
import { configured, signIn } from './env.js';
import { seed } from '../../supabase/seed-test.mjs';

describe.skipIf(!configured)('RLS e funzioni', () => {
  let ids;
  beforeEach(async () => { ids = await seed(); }, 30000);

  test('beta non vede i post di Alfa', async () => {
    const beta = await signIn('beta@test.local');
    const { data } = await beta.from('posts').select('id, client_id');
    expect(data.every((p) => p.client_id === ids.betaId)).toBe(true);
    expect(data.some((p) => p.id === ids.postId)).toBe(false);
  });

  test('alfa non può aggiornare direttamente un post', async () => {
    const alfa = await signIn('alfa@test.local');
    const { data } = await alfa.from('posts').update({ stage: 'approvato' }).eq('id', ids.postId).select();
    expect(data ?? []).toHaveLength(0);
    const { data: still } = await alfa.from('posts').select('stage').eq('id', ids.postId).single();
    expect(still.stage).toBe('in_revisione');
  });

  test('chiedi modifiche senza commento è rifiutato', async () => {
    const alfa = await signIn('alfa@test.local');
    const { error } = await alfa.rpc('client_decide', { p_post: ids.postId, p_decision: 'changes', p_comment: '  ' });
    expect(error.message).toBe('Il commento è obbligatorio.');
  });

  test('chiedi modifiche riporta in lavorazione con commento ed evento', async () => {
    const alfa = await signIn('alfa@test.local');
    const { data, error } = await alfa.rpc('client_decide', { p_post: ids.postId, p_decision: 'changes', p_comment: 'Cambiare il titolo' });
    expect(error).toBeNull();
    expect(data.stage).toBe('in_lavorazione');
    expect(data.changes_requested).toBe(true);
    const { data: c } = await alfa.from('comments').select('body').eq('post_id', ids.postId);
    expect(c.map((x) => x.body)).toContain('Cambiare il titolo');
  });

  test('alfa approva, poi una seconda decisione è rifiutata', async () => {
    const alfa = await signIn('alfa@test.local');
    const first = await alfa.rpc('client_decide', { p_post: ids.postId, p_decision: 'approve', p_comment: null });
    expect(first.error).toBeNull();
    expect(first.data.stage).toBe('approvato');
    const { data: ev } = await alfa.from('post_events').select('kind').eq('post_id', ids.postId);
    expect(ev.map((e) => e.kind)).toContain('approved');
    const second = await alfa.rpc('client_decide', { p_post: ids.postId, p_decision: 'approve', p_comment: null });
    expect(second.error.message).toBe('Il post non è più in revisione.');
  });

  test('beta non può decidere sul post di Alfa', async () => {
    const beta = await signIn('beta@test.local');
    const { error } = await beta.rpc('client_decide', { p_post: ids.postId, p_decision: 'approve', p_comment: null });
    expect(error.message).toBe('Post non trovato.');
  });

  test('lo staff non approva ma sposta le altre fasi', async () => {
    const staff = await signIn('staff@test.local');
    const bad = await staff.rpc('staff_set_stage', { p_post: ids.postId, p_stage: 'approvato' });
    expect(bad.error.message).toBe('Solo il cliente può approvare un post.');
    const ok = await staff.rpc('staff_set_stage', { p_post: ids.postId, p_stage: 'programmato' });
    expect(ok.error).toBeNull();
    expect(ok.data.stage).toBe('programmato');
  });

  test('un cliente non può usare le funzioni staff', async () => {
    const alfa = await signIn('alfa@test.local');
    const { error } = await alfa.rpc('staff_set_stage', { p_post: ids.postId, p_stage: 'pubblicato' });
    expect(error.message).toBe('Operazione riservata allo staff.');
  });

  test('nuova versione: numero successivo e ritorno in revisione', async () => {
    const alfa = await signIn('alfa@test.local');
    await alfa.rpc('client_decide', { p_post: ids.postId, p_decision: 'changes', p_comment: 'Altro colore' });
    const staff = await signIn('staff@test.local');
    const { data: v, error } = await staff.rpc('staff_add_version', { p_post: ids.postId, p_caption: 'v2', p_media: [] });
    expect(error).toBeNull();
    expect(v.number).toBe(2);
    const { data: p } = await alfa.from('posts').select('stage, changes_requested').eq('id', ids.postId).single();
    expect(p).toEqual({ stage: 'in_revisione', changes_requested: false });
  });

  test('alfa non commenta i post di Beta', async () => {
    const alfa = await signIn('alfa@test.local');
    const { error } = await alfa.from('comments').insert({ post_id: ids.betaPostId, body: 'ciao' });
    expect(error).not.toBeNull();
  });

  test('storage: beta non carica né scarica file di Alfa', async () => {
    const staff = await signIn('staff@test.local');
    const path = `${ids.alfaId}/${ids.postId}/prova.png`;
    const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    const up = await staff.storage.from('post-media').upload(path, png, { upsert: true, contentType: 'image/png' });
    expect(up.error).toBeNull();
    const beta = await signIn('beta@test.local');
    const bu = await beta.storage.from('post-media').upload(`${ids.alfaId}/${ids.postId}/x.png`, png, { contentType: 'image/png' });
    expect(bu.error).not.toBeNull();
    const bd = await beta.storage.from('post-media').download(path);
    expect(bd.error).not.toBeNull();
    const alfa = await signIn('alfa@test.local');
    const ad = await alfa.storage.from('post-media').download(path);
    expect(ad.error).toBeNull();
  });

  test('storage: gif rifiutata', async () => {
    const staff = await signIn('staff@test.local');
    const gif = new Blob([new Uint8Array([71, 73, 70])], { type: 'image/gif' });
    const r = await staff.storage.from('post-media').upload(`${ids.alfaId}/${ids.postId}/x.gif`, gif, { contentType: 'image/gif' });
    expect(r.error).not.toBeNull();
  });
});
