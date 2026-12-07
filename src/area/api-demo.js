// Demo backend: same interface as api-supabase.js, data kept in the browser.
// Used when VITE_SUPABASE_URL is not set, so the area can be shown before Supabase exists.
import { staffCanMoveTo } from './stages.js';
import { validateFile } from './upload-rules.js';

const KEY = 'hc-area-demo-v1';

function art(title, hue) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><defs><radialGradient id="g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="hsl(${hue},70%,72%)"/><stop offset=".35" stop-color="hsl(${hue},45%,38%)"/><stop offset=".75" stop-color="hsl(${hue},55%,12%)"/><stop offset="1" stop-color="#04070a"/></radialGradient></defs><rect width="800" height="1000" fill="url(#g)"/><circle cx="590" cy="260" r="120" fill="none" stroke="#eaf4f8" stroke-opacity=".45" stroke-width="3"/><text x="70" y="700" fill="#eaf4f8" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="78">${title}</text><rect x="70" y="750" width="520" height="16" rx="8" fill="#eaf4f8" opacity=".8"/><rect x="70" y="786" width="330" height="16" rx="8" fill="#eaf4f8" opacity=".45"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

function seedData() {
  const R = 'c-rossi', B = 'c-bianchi';
  const posts = [
    { id: 'p1', client_id: R, title: 'Lancio collezione inverno', channel: 'instagram', format: 'carosello', due_date: '2026-12-12', stage: 'in_revisione', changes_requested: false },
    { id: 'p2', client_id: R, title: 'Video dietro le quinte', channel: 'tiktok', format: 'reel', due_date: '2026-12-14', stage: 'in_revisione', changes_requested: false },
    { id: 'p3', client_id: R, title: 'Offerta di Natale', channel: 'facebook', format: 'post', due_date: '2026-12-16', stage: 'in_lavorazione', changes_requested: true },
    { id: 'p4', client_id: R, title: 'Intervista al fondatore', channel: 'linkedin', format: 'video', due_date: '2026-12-20', stage: 'brief', changes_requested: false },
    { id: 'p5', client_id: R, title: 'Auguri di fine anno', channel: 'instagram', format: 'storia', due_date: '2026-12-23', stage: 'bozza_pronta', changes_requested: false },
    { id: 'p6', client_id: R, title: 'Nuovo punto vendita', channel: 'instagram', format: 'post', due_date: '2026-12-05', stage: 'programmato', changes_requested: false },
    { id: 'p7', client_id: R, title: 'Black Friday', channel: 'instagram', format: 'reel', due_date: '2026-11-28', stage: 'pubblicato', changes_requested: false },
    { id: 'p8', client_id: B, title: 'Presentazione studio', channel: 'linkedin', format: 'carosello', due_date: '2026-12-15', stage: 'in_revisione', changes_requested: false },
  ].map((p) => ({ ...p, created_at: ago(200), updated_at: ago(2) }));
  const media = (t, h) => [{ path: art(t, h), type: 'image/svg+xml' }];
  const versions = [
    { id: 'v1a', post_id: 'p1', number: 1, caption: 'Arriva la collezione inverno. Tre capi, un solo mood.', media: media('INVERNO', 205), author_id: 'u-staff', created_at: ago(30) },
    { id: 'v1b', post_id: 'p1', number: 2, caption: 'Arriva la collezione inverno ❄ Tre capi, un solo mood: scorri per vederli tutti. Disponibile dal 12 dicembre in negozio e online.', media: [...media('INVERNO', 200), ...media('CAPPOTTO', 190), ...media('SCIARPA', 215)], author_id: 'u-staff', created_at: ago(5) },
    { id: 'v2a', post_id: 'p2', number: 1, caption: 'Una giornata in laboratorio, dal tessuto al capo finito.', media: media('BACKSTAGE', 185), author_id: 'u-staff', created_at: ago(8) },
    { id: 'v3a', post_id: 'p3', number: 1, caption: 'Natale da Rossi: -20% su tutta la collezione fino al 24 dicembre.', media: media('NATALE', 0), author_id: 'u-staff', created_at: ago(40) },
    { id: 'v5a', post_id: 'p5', number: 1, caption: 'Grazie per questo anno insieme. Ci vediamo nel 2027!', media: media('AUGURI', 260), author_id: 'u-staff', created_at: ago(3) },
    { id: 'v6a', post_id: 'p6', number: 1, caption: 'Apriamo in via Roma 12. Vi aspettiamo sabato per l’inaugurazione.', media: media('APERTURA', 170), author_id: 'u-staff', created_at: ago(90) },
    { id: 'v7a', post_id: 'p7', number: 1, caption: 'Black Friday: solo per 48 ore.', media: media('FRIDAY', 225), author_id: 'u-staff', created_at: ago(260) },
    { id: 'v8a', post_id: 'p8', number: 1, caption: 'Chi siamo, in cinque slide.', media: media('STUDIO', 150), author_id: 'u-staff', created_at: ago(6) },
  ];
  const comments = [
    { id: 'm1', post_id: 'p1', version_id: 'v1a', author_id: 'u-giulia', body: 'Possiamo usare la foto del cappotto blu in apertura?', created_at: ago(28) },
    { id: 'm2', post_id: 'p1', version_id: 'v1b', author_id: 'u-staff', body: 'Fatto nella v2, l’abbiamo messa come seconda slide e allungato il testo.', created_at: ago(5) },
    { id: 'm3', post_id: 'p3', version_id: 'v3a', author_id: 'u-giulia', body: 'Lo sconto è del 25%, non del 20%. E aggiungete “anche online”.', created_at: ago(20) },
  ];
  const events = [
    { id: 'e1', post_id: 'p1', client_id: R, actor_id: 'u-staff', kind: 'stage_change', from_stage: 'bozza_pronta', to_stage: 'in_revisione', created_at: ago(30) },
    { id: 'e2', post_id: 'p1', client_id: R, actor_id: 'u-giulia', kind: 'changes_requested', from_stage: 'in_revisione', to_stage: 'in_lavorazione', note: 'Possiamo usare la foto del cappotto blu in apertura?', created_at: ago(28) },
    { id: 'e3', post_id: 'p1', client_id: R, actor_id: 'u-staff', kind: 'new_version', version_id: 'v1b', created_at: ago(5) },
    { id: 'e4', post_id: 'p1', client_id: R, actor_id: 'u-staff', kind: 'stage_change', from_stage: 'in_lavorazione', to_stage: 'in_revisione', created_at: ago(5) },
    { id: 'e5', post_id: 'p3', client_id: R, actor_id: 'u-giulia', kind: 'changes_requested', from_stage: 'in_revisione', to_stage: 'in_lavorazione', note: 'Lo sconto è del 25%, non del 20%.', created_at: ago(20) },
  ];
  return {
    clients: [{ id: R, name: 'Rossi Srl', created_at: ago(500) }, { id: B, name: 'Bianchi Studio', created_at: ago(400) }],
    profiles: [
      { id: 'u-staff', email: 'marco@holyscreator.it', full_name: 'Marco', role: 'staff', client_id: null },
      { id: 'u-giulia', email: 'giulia@rossi.example', full_name: 'Giulia', role: 'client', client_id: R },
      { id: 'u-luca', email: 'luca@bianchi.example', full_name: 'Luca', role: 'client', client_id: B },
    ],
    posts, versions, comments, events, session: null,
  };
}

export function createDemoBackend({ storage = globalThis.localStorage } = {}) {
  let db;
  try { db = storage && JSON.parse(storage.getItem(KEY)); } catch { db = null; }
  if (!db?.posts) db = seedData();
  const listeners = new Set();
  const uid = () => Math.random().toString(36).slice(2, 10);
  const now = () => new Date().toISOString();
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ } };
  const emit = (table, row) => listeners.forEach((cb) => cb({ table, row }));
  if (storage && typeof addEventListener === 'function') {
    addEventListener('storage', (e) => {
      if (e.key !== KEY || !e.newValue) return;
      const next = JSON.parse(e.newValue);
      db = { ...next, session: db.session };
      emit('posts', null);
    });
  }
  const me = () => db.profiles.find((p) => p.id === db.session);
  const fail = (m) => { throw new Error(m); };
  const visible = (post) => post && (me()?.role === 'staff' || post.client_id === me()?.client_id);
  const getVisible = (id) => { const p = db.posts.find((x) => x.id === id); return visible(p) ? p : fail('Post non trovato.'); };
  const requireStaff = () => (me()?.role === 'staff' ? null : fail('Operazione riservata allo staff.'));
  const latest = (postId) => db.versions.filter((v) => v.post_id === postId).sort((a, b) => b.number - a.number)[0];
  const event = (post, kind, extra = {}) => {
    const e = { id: uid(), post_id: post.id, client_id: post.client_id, actor_id: db.session, kind, created_at: now(), ...extra };
    db.events.push(e);
    return e;
  };
  const named = (id) => { const p = db.profiles.find((x) => x.id === id); return p ? { full_name: p.full_name, role: p.role } : null; };

  return {
    demo: true,
    async getSession() { const p = me(); return p ? { user: { id: p.id, email: p.email }, profile: { ...p, client: db.clients.find((c) => c.id === p.client_id) ?? null } } : null; },
    async signInDemo(role) { db.session = role === 'staff' ? 'u-staff' : 'u-giulia'; save(); },
    async signIn() { fail('In modalità demo usa i pulsanti di accesso rapido.'); },
    async signOut() { db.session = null; save(); },
    async resetPassword() { fail('Non disponibile in modalità demo.'); },
    async updatePassword() { fail('Non disponibile in modalità demo.'); },
    onAuthChange() { return () => {}; },
    async resetDemo() { const s = db.session; db = seedData(); db.session = s; save(); emit('posts', null); },

    async listPosts({ clientId } = {}) {
      return db.posts.filter(visible).filter((p) => !clientId || p.client_id === clientId).map((p) => ({
        ...p,
        client: { name: db.clients.find((c) => c.id === p.client_id)?.name ?? '' },
        comment_count: db.comments.filter((c) => c.post_id === p.id).length,
      }));
    },
    async getPost(id) {
      const post = getVisible(id);
      return {
        post: { ...post, client: { name: db.clients.find((c) => c.id === post.client_id)?.name ?? '' } },
        versions: db.versions.filter((v) => v.post_id === id).sort((a, b) => a.number - b.number),
        comments: db.comments.filter((c) => c.post_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((c) => ({ ...c, author: named(c.author_id) })),
        events: db.events.filter((e) => e.post_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((e) => ({ ...e, actor: named(e.actor_id) })),
      };
    },
    async addComment(postId, body, versionId = null) {
      getVisible(postId);
      if (!String(body ?? '').trim()) fail('Scrivi un commento.');
      const c = { id: uid(), post_id: postId, version_id: versionId, author_id: db.session, body: body.trim(), created_at: now() };
      db.comments.push(c); save(); emit('comments', c);
      return c;
    },
    async decide(postId, decision, comment = '') {
      const post = getVisible(postId);
      if (me()?.role !== 'client') fail('Solo il cliente può decidere.');
      if (post.stage !== 'in_revisione') fail('Il post non è più in revisione.');
      const v = latest(postId);
      const text = String(comment ?? '').trim();
      if (decision === 'approve') {
        Object.assign(post, { stage: 'approvato', changes_requested: false, updated_at: now() });
        event(post, 'approved', { from_stage: 'in_revisione', to_stage: 'approvato', version_id: v?.id });
        if (text) db.comments.push({ id: uid(), post_id: postId, version_id: v?.id, author_id: db.session, body: text, created_at: now() });
      } else if (decision === 'changes') {
        if (!text) fail('Il commento è obbligatorio.');
        Object.assign(post, { stage: 'in_lavorazione', changes_requested: true, updated_at: now() });
        db.comments.push({ id: uid(), post_id: postId, version_id: v?.id, author_id: db.session, body: text, created_at: now() });
        event(post, 'changes_requested', { from_stage: 'in_revisione', to_stage: 'in_lavorazione', version_id: v?.id, note: text });
      } else fail('Decisione non valida.');
      save(); emit('posts', post);
      return { ...post };
    },
    async setStage(postId, stage) {
      requireStaff();
      if (stage === 'approvato') fail('Solo il cliente può approvare un post.');
      if (!staffCanMoveTo(stage)) fail('Fase non valida.');
      const post = getVisible(postId);
      if (post.stage === stage) return { ...post };
      const from = post.stage;
      Object.assign(post, { stage, changes_requested: stage === 'in_revisione' ? false : post.changes_requested, updated_at: now() });
      event(post, 'stage_change', { from_stage: from, to_stage: stage });
      save(); emit('posts', post);
      return { ...post };
    },
    async createPost({ clientId, title, channel, format, dueDate }) {
      requireStaff();
      if (!String(title ?? '').trim()) fail('Dai un titolo al post.');
      if (!db.clients.some((c) => c.id === clientId)) fail('Scegli un cliente.');
      const p = { id: uid(), client_id: clientId, title: title.trim(), channel, format, due_date: dueDate || null, stage: 'brief', changes_requested: false, created_at: now(), updated_at: now() };
      db.posts.push(p); save(); emit('posts', p);
      return p;
    },
    async uploadMedia(clientId, postId, file) {
      requireStaff();
      const ok = validateFile(file);
      if (!ok.ok) fail(ok.error);
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
      return { path: dataUrl, type: file.type };
    },
    async addVersion(postId, caption, media) {
      requireStaff();
      const post = getVisible(postId);
      const v = { id: uid(), post_id: postId, number: (latest(postId)?.number ?? 0) + 1, caption: caption ?? '', media: media ?? [], author_id: db.session, created_at: now() };
      db.versions.push(v);
      event(post, 'new_version', { version_id: v.id });
      if (post.stage !== 'in_revisione') event(post, 'stage_change', { from_stage: post.stage, to_stage: 'in_revisione', version_id: v.id });
      Object.assign(post, { stage: 'in_revisione', changes_requested: false, updated_at: now() });
      save(); emit('posts', post);
      return v;
    },
    async signedUrl(path) { return path; },
    async listClients() { requireStaff(); return db.clients.map((c) => ({ ...c, users: db.profiles.filter((p) => p.client_id === c.id) })); },
    async createClient(name) {
      requireStaff();
      if (!String(name ?? '').trim()) fail('Scrivi il nome del cliente.');
      const c = { id: uid(), name: name.trim(), created_at: now() };
      db.clients.push(c); save();
      return c;
    },
    async inviteUser({ email, fullName, clientId }) {
      requireStaff();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? '').trim())) fail('Email non valida.');
      db.profiles.push({ id: uid(), email: email.trim().toLowerCase(), full_name: fullName ?? '', role: 'client', client_id: clientId });
      save();
      return { ok: true };
    },
    subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
  };
}
