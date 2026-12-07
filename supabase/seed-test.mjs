// Crea dati di test idempotenti: clienti Alfa e Beta, utenti staff/alfa/beta, un post Alfa in revisione.
// Uso: node supabase/seed-test.mjs  (legge .env.test)
import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';

export async function seed(env = loadEnv('test', process.cwd(), '')) {
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const must = ({ data, error }) => { if (error) throw error; return data; };

  async function client(name) {
    const found = must(await db.from('clients').select('id').eq('name', name).maybeSingle());
    return found ?? must(await db.from('clients').insert({ name }).select('id').single());
  }
  const alfa = await client('Test Alfa');
  const beta = await client('Test Beta');

  const { users } = must(await db.auth.admin.listUsers({ perPage: 1000 }));
  async function user(email, meta) {
    const u = users.find((x) => x.email === email);
    if (u) return u.id;
    return must(await db.auth.admin.createUser({ email, password: env.TEST_PASSWORD, email_confirm: true, user_metadata: meta })).user.id;
  }
  const staffId = await user('staff@test.local', { role: 'staff', full_name: 'Staff Test' });
  await user('alfa@test.local', { role: 'client', client_id: alfa.id, full_name: 'Utente Alfa' });
  await user('beta@test.local', { role: 'client', client_id: beta.id, full_name: 'Utente Beta' });

  // post di prova sempre "fresco" in revisione con una versione
  await db.from('posts').delete().eq('client_id', alfa.id).eq('title', 'Post di prova');
  const post = must(await db.from('posts').insert({ client_id: alfa.id, title: 'Post di prova', channel: 'instagram', format: 'post', stage: 'in_revisione', due_date: '2026-12-20' }).select().single());
  must(await db.from('post_versions').insert({ post_id: post.id, number: 1, caption: 'Didascalia di prova', author_id: staffId }).select());
  const betaPost = must(await db.from('posts').select('id').eq('client_id', beta.id).limit(1)).at(0)
    ?? must(await db.from('posts').insert({ client_id: beta.id, title: 'Post Beta', channel: 'linkedin', format: 'video' }).select('id').single());
  return { alfaId: alfa.id, betaId: beta.id, postId: post.id, betaPostId: betaPost.id, staffId };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('seed-test.mjs')) {
  seed().then((r) => console.log('seed ok', r)).catch((e) => { console.error(e); process.exit(1); });
}
