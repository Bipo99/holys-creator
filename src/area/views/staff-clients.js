import { esc } from '../format.js';

export function mountClients(root, { api }) {
  let alive = true;
  async function load(notice = '') {
    let clients;
    try { clients = await api.listClients(); } catch (e) { root.innerHTML = `<p class="error-box">${esc(e.message)}</p>`; return; }
    if (!alive) return;
    root.innerHTML = `<header class="page-head"><h1>Clienti</h1></header>
      ${notice ? `<p class="notice" role="status">${esc(notice)}</p>` : ''}
      <form class="form inline-form" id="new-client" novalidate>
        <label>Nuovo cliente<input name="name" placeholder="Nome dell'azienda" /></label>
        <button class="btn btn-solid" type="submit">Crea cliente</button>
        <p class="error" role="alert" hidden></p>
      </form>
      ${clients.length ? '' : '<p class="empty">Nessun cliente ancora. Crea il primo qui sopra.</p>'}
      <div class="client-list">${clients.map((c) => `<section class="client-card">
        <h2>${esc(c.name)}</h2>
        <ul class="users">${(c.users ?? []).map((u) => `<li>${esc(u.full_name || u.email)} <small>${esc(u.email)}</small></li>`).join('') || '<li class="muted">Nessun accesso ancora.</li>'}</ul>
        <form class="form invite" data-client="${esc(c.id)}" novalidate>
          <div class="row2"><label>Nome<input name="fullName" autocomplete="off" /></label><label>Email<input name="email" type="email" autocomplete="off" /></label></div>
          <p class="error" role="alert" hidden></p>
          <button class="btn" type="submit">Invia invito</button>
        </form>
      </section>`).join('')}</div>`;

    const err = (form, m) => { const el = form.querySelector('.error'); el.hidden = !m; el.textContent = m; };
    root.querySelector('#new-client').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { const c = await api.createClient(new FormData(e.target).get('name')); load(`Cliente «${c.name}» creato. Ora invita chi deve accedere.`); } catch (ex) { err(e.target, ex.message); }
    });
    root.querySelectorAll('form.invite').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      const btn = f.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        await api.inviteUser({ email: String(fd.get('email')), fullName: String(fd.get('fullName')), clientId: f.dataset.client });
        load(api.demo ? `Accesso aggiunto per ${fd.get('email')} (in demo non parte nessuna email).` : `Invito inviato a ${fd.get('email')}.`);
      } catch (ex) { err(f, ex.message); btn.disabled = false; }
    }));
  }
  load();
  return () => { alive = false; };
}
