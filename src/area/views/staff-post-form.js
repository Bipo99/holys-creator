import { esc, channelLabel, CHANNEL_IDS, FORMAT_IDS } from '../format.js';

export function mountNewPost(root, { api, navigate }) {
  let alive = true;
  (async () => {
    let clients;
    try { clients = await api.listClients(); } catch (e) { root.innerHTML = `<p class="error-box">${esc(e.message)}</p>`; return; }
    if (!alive) return;
    if (!clients.length) { root.innerHTML = '<header class="page-head"><h1>Nuovo post</h1></header><p class="empty">Prima crea un cliente da <a href="#/clienti">Clienti</a>.</p>'; return; }
    const last = sessionStorage.getItem('hc-area-filter') || '';
    root.innerHTML = `<a class="back" href="#/">← Tutti i post</a><header class="page-head"><h1>Nuovo post</h1></header>
      <form class="form narrow" id="post-form" novalidate>
        <label>Cliente<select class="select" name="clientId">${clients.map((c) => `<option value="${esc(c.id)}"${c.id === last ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label>Titolo<input name="title" placeholder="Es. Lancio collezione inverno" /></label>
        <div class="row2">
          <label>Canale<select class="select" name="channel">${CHANNEL_IDS.map((c) => `<option value="${c}">${channelLabel(c)}</option>`).join('')}</select></label>
          <label>Formato<select class="select" name="format">${FORMAT_IDS.map((f) => `<option value="${f}">${f[0].toUpperCase() + f.slice(1)}</option>`).join('')}</select></label>
        </div>
        <label>Uscita prevista<input name="dueDate" type="date" /></label>
        <p class="error" role="alert" hidden></p>
        <button class="btn btn-solid" type="submit">Crea post</button>
        <p class="muted">Il post parte in fase «Brief». Il cliente lo vede subito; l'anteprima arriva quando carichi la prima versione.</p>
      </form>`;
    const form = root.querySelector('#post-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      try { const p = await api.createPost(fd); navigate(`#/post/${p.id}`); } catch (ex) { const el = form.querySelector('.error'); el.hidden = false; el.textContent = ex.message; }
    });
  })();
  return () => { alive = false; };
}
