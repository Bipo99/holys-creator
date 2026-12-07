// Staff-only: invites a client user. The service key stays on the server.
import { createClient } from '@supabase/supabase-js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function handleInvite(req, deps) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return { status: 401, body: { error: 'Accesso richiesto.' } };
  const user = await deps.getUserFromToken(token);
  if (!user) return { status: 401, body: { error: 'Sessione scaduta: accedi di nuovo.' } };
  if ((await deps.getRole(user.id)) !== 'staff') return { status: 403, body: { error: 'Operazione riservata allo staff.' } };

  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.fullName || '').trim();
  const clientId = String(req.body?.clientId || '');
  if (!EMAIL_RE.test(email)) return { status: 400, body: { error: 'Email non valida.' } };
  if (!clientId || !(await deps.clientExists(clientId))) return { status: 400, body: { error: 'Cliente non trovato.' } };

  const { error } = await deps.inviteUserByEmail(email, {
    data: { role: 'client', client_id: clientId, full_name: fullName },
    redirectTo: `${deps.siteUrl}/area/`,
  });
  if (error) {
    const exists = /already|registered|exists/i.test(error.message || '');
    return { status: 400, body: { error: exists ? 'Questa email ha già un account.' : 'Invito non riuscito, riprova.' } };
  }
  return { status: 200, body: { ok: true } };
}

function liveDeps() {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return {
    siteUrl: process.env.SITE_URL,
    getUserFromToken: async (t) => (await db.auth.getUser(t)).data?.user ?? null,
    getRole: async (id) => (await db.from('profiles').select('role').eq('id', id).maybeSingle()).data?.role ?? null,
    clientExists: async (id) => Boolean((await db.from('clients').select('id').eq('id', id).maybeSingle()).data),
    inviteUserByEmail: (email, opts) => db.auth.admin.inviteUserByEmail(email, opts),
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const r = await handleInvite(req, liveDeps());
    res.status(r.status).json(r.body);
  } catch (e) {
    console.error('[invite]', e);
    res.status(500).json({ error: 'Invito non riuscito, riprova.' });
  }
}
