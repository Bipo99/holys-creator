// Supabase backend. Same interface as api-demo.js.
import { createClient as createSupabase } from '@supabase/supabase-js';
import { validateFile } from './upload-rules.js';

const KNOWN = [
  'Il post non è più in revisione.', 'Il commento è obbligatorio.', 'Post non trovato.',
  'Solo il cliente può approvare un post.', 'Operazione riservata allo staff.', 'Decisione non valida.',
];
function toError(error) {
  const msg = error?.message ?? '';
  if (KNOWN.includes(msg)) return new Error(msg);
  if (/Invalid login credentials/i.test(msg)) return new Error('Email o password non corretti.');
  if (/JWT|session/i.test(msg)) return new Error('Sessione scaduta: accedi di nuovo.');
  if (/row-level security|permission/i.test(msg)) return new Error('Non hai i permessi per questa operazione.');
  if (/Failed to fetch|NetworkError/i.test(msg)) return new Error('Connessione assente: riprova tra poco.');
  return new Error('Qualcosa è andato storto, riprova.');
}
const must = ({ data, error }) => { if (error) throw toError(error); return data; };

export function createSupabaseBackend({ url, anonKey }) {
  const sb = createSupabase(url, anonKey);
  const extOf = (file) => (file.name?.split('.').pop() || file.type.split('/')[1] || 'bin').toLowerCase();

  return {
    demo: false,
    client: sb,
    async getSession() {
      const { data } = await sb.auth.getSession();
      const user = data.session?.user;
      if (!user) return null;
      const profile = must(await sb.from('profiles').select('*, client:clients(id, name)').eq('id', user.id).single());
      return { user, profile };
    },
    async signIn(email, password) { must(await sb.auth.signInWithPassword({ email: email.trim(), password })); },
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) { must(await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/area/` })); },
    async updatePassword(password) { must(await sb.auth.updateUser({ password })); },
    onAuthChange(cb) { const { data } = sb.auth.onAuthStateChange((ev) => cb(ev)); return () => data.subscription.unsubscribe(); },

    async listPosts({ clientId } = {}) {
      let q = sb.from('posts').select('*, client:clients(name), comments(count)').order('due_date', { ascending: true, nullsFirst: false });
      if (clientId) q = q.eq('client_id', clientId);
      return must(await q).map(({ comments, ...p }) => ({ ...p, comment_count: comments?.[0]?.count ?? 0 }));
    },
    async getPost(id) {
      const [post, versions, comments, events] = await Promise.all([
        sb.from('posts').select('*, client:clients(name)').eq('id', id).maybeSingle(),
        sb.from('post_versions').select('*').eq('post_id', id).order('number'),
        sb.from('comments').select('*, author:profiles(full_name, role)').eq('post_id', id).order('created_at'),
        sb.from('post_events').select('*, actor:profiles(full_name, role)').eq('post_id', id).order('created_at', { ascending: false }),
      ]);
      const p = must(post);
      if (!p) throw new Error('Post non trovato.');
      return { post: p, versions: must(versions), comments: must(comments), events: must(events) };
    },
    async addComment(postId, body, versionId = null) {
      if (!String(body ?? '').trim()) throw new Error('Scrivi un commento.');
      return must(await sb.from('comments').insert({ post_id: postId, body: body.trim(), version_id: versionId }).select().single());
    },
    async decide(postId, decision, comment = null) {
      return must(await sb.rpc('client_decide', { p_post: postId, p_decision: decision, p_comment: comment }));
    },
    async setStage(postId, stage) { return must(await sb.rpc('staff_set_stage', { p_post: postId, p_stage: stage })); },
    async createPost({ clientId, title, channel, format, dueDate }) {
      if (!String(title ?? '').trim()) throw new Error('Dai un titolo al post.');
      return must(await sb.from('posts').insert({ client_id: clientId, title: title.trim(), channel, format, due_date: dueDate || null }).select().single());
    },
    async uploadMedia(clientId, postId, file) {
      const ok = validateFile(file);
      if (!ok.ok) throw new Error(ok.error);
      const path = `${clientId}/${postId}/${crypto.randomUUID()}.${extOf(file)}`;
      must(await sb.storage.from('post-media').upload(path, file, { contentType: file.type }));
      return { path, type: file.type };
    },
    async addVersion(postId, caption, media) {
      return must(await sb.rpc('staff_add_version', { p_post: postId, p_caption: caption, p_media: media }));
    },
    async signedUrl(path) { return must(await sb.storage.from('post-media').createSignedUrl(path, 3600)).signedUrl; },
    async listClients() { return must(await sb.from('clients').select('*, users:profiles(id, email, full_name)').order('name')); },
    async createClient(name) {
      if (!String(name ?? '').trim()) throw new Error('Scrivi il nome del cliente.');
      return must(await sb.from('clients').insert({ name: name.trim() }).select().single());
    },
    async inviteUser({ email, fullName, clientId }) {
      const { data } = await sb.auth.getSession();
      const r = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
        body: JSON.stringify({ email, fullName, clientId }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || 'Invito non riuscito, riprova.');
      return body;
    },
    subscribe(cb) {
      const ch = sb.channel('area')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, (p) => cb({ table: 'posts', row: p.new }))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments' }, (p) => cb({ table: 'comments', row: p.new }))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'post_events' }, (p) => cb({ table: 'post_events', row: p.new }))
        .subscribe();
      return () => sb.removeChannel(ch);
    },
  };
}
