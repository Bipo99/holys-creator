// Supabase Database Webhook (INSERT on post_events) → email via Resend.
import { createClient } from '@supabase/supabase-js';
import { buildNotification } from './_email.js';

const NOTIFY_KINDS = new Set(['stage_change', 'approved', 'changes_requested']);

export async function handleNotify(req, deps) {
  if (!deps.secret || req.headers['x-notify-secret'] !== deps.secret) return { status: 401, body: { error: 'unauthorized' } };
  const event = req.body?.record;
  if (req.body?.type !== 'INSERT' || !event || !NOTIFY_KINDS.has(event.kind)) return { status: 200, body: { ignored: true } };
  if (event.kind === 'stage_change' && event.to_stage !== 'in_revisione') return { status: 200, body: { ignored: true } };
  if (!deps.resendKey) {
    console.log('[notify] RESEND_API_KEY mancante: email non inviata', event.kind, event.post_id);
    return { status: 200, body: { skipped: true } };
  }
  const ctx = await deps.loadContext(event);
  const mail = buildNotification(event, { ...ctx, siteUrl: deps.siteUrl });
  if (!mail) return { status: 200, body: { ignored: true } };
  await deps.send({ from: deps.from, ...mail });
  return { status: 200, body: { sent: mail.to.length } };
}

function liveDeps() {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return {
    secret: process.env.NOTIFY_SECRET,
    resendKey: process.env.RESEND_API_KEY,
    from: process.env.NOTIFY_FROM,
    siteUrl: process.env.SITE_URL,
    async loadContext(event) {
      const [{ data: post }, { data: client }, { data: people }] = await Promise.all([
        db.from('posts').select('id, title').eq('id', event.post_id).single(),
        db.from('clients').select('name').eq('id', event.client_id).single(),
        db.from('profiles').select('id, email, full_name, role, client_id').or(`role.eq.staff,client_id.eq.${event.client_id}`),
      ]);
      const actor = people?.find((p) => p.id === event.actor_id);
      return {
        post,
        clientName: client?.name ?? '',
        clientUsers: people?.filter((p) => p.role === 'client') ?? [],
        staffUsers: people?.filter((p) => p.role === 'staff') ?? [],
        actorName: actor?.full_name || actor?.email || '',
      };
    },
    async send(mail) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(mail),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const r = await handleNotify(req, liveDeps());
    res.status(r.status).json(r.body);
  } catch (e) {
    console.error('[notify]', e);
    res.status(500).json({ error: 'notify failed' });
  }
}
