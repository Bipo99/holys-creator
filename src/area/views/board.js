import { STAGES, groupByStage, awaitingApproval, canClientDecide } from '../stages.js';
import { esc, channelLabel, shortDate, plural } from '../format.js';
import { renderCalendar, todayIso } from './calendar.js';

function card(p, role) {
  const tags = [
    canClientDecide(p) ? `<span class="tag tag-ok">${role === 'client' ? 'Da approvare' : 'In attesa del cliente'}</span>` : '',
    p.changes_requested ? '<span class="tag tag-mod">Modifiche richieste</span>' : '',
    p.comment_count ? `<span class="tag">${plural(p.comment_count, 'commento', 'commenti')}</span>` : '',
  ].join('');
  return `<button type="button" class="card" data-id="${esc(p.id)}">
    ${role === 'staff' && p.client ? `<span class="card-client">${esc(p.client.name)}</span>` : ''}
    <strong>${esc(p.title)}</strong>
    <span class="meta">${esc(channelLabel(p.channel))} · ${esc(p.format)}${p.due_date ? ` · ${shortDate(p.due_date)}` : ''}</span>
    ${tags ? `<span class="tags">${tags}</span>` : ''}
  </button>`;
}

/** Pure render of the stage board from data. */
export function renderBoard(root, { posts, role, onOpen, emptyText }) {
  const wait = role === 'client' ? awaitingApproval(posts) : 0;
  const groups = groupByStage(posts);
  const head = wait
    ? `<p class="alert">${wait === 1 ? '1 post aspetta il tuo ok' : `${wait} post aspettano il tuo ok`}</p>`
    : '';
  const empty = posts.length
    ? ''
    : `<p class="empty">${esc(emptyText ?? (role === 'client' ? 'Non ci sono ancora post. Quando inizieremo a lavorarci li vedrai qui.' : 'Nessun post per questo filtro.'))}</p>`;
  root.innerHTML = `${head}${empty}<div class="board">${STAGES.map((s) => `
    <section class="col" aria-label="${esc(s.label)}">
      <h2>${esc(s.label)} <span class="count">${groups[s.id].length}</span></h2>
      ${groups[s.id].map((p) => card(p, role)).join('')}
    </section>`).join('')}</div>`;
  root.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => onOpen(b.dataset.id)));
}

/** Loads posts, keeps them live (realtime + reload when the tab comes back). Returns a cleanup. */
export function mountBoard(root, { api, session, navigate }) {
  const role = session.profile.role;
  let clientFilter = sessionStorage.getItem('hc-area-filter') || '';
  let view = sessionStorage.getItem('hc-area-view') === 'board' ? 'board' : 'cal';
  const now = todayIso();
  let ym = { year: Number(now.slice(0, 4)), month: Number(now.slice(5, 7)) };
  let lastPosts = [];
  let alive = true;
  const shell = document.createElement('div');
  root.replaceChildren(shell);

  async function load() {
    try {
      const [posts, clients] = await Promise.all([
        api.listPosts(clientFilter ? { clientId: clientFilter } : {}),
        role === 'staff' ? api.listClients() : Promise.resolve([]),
      ]);
      if (!alive) return;
      const bar = role === 'staff' ? `<div class="toolbar">
        <label class="sr" for="cf">Cliente</label>
        <select id="cf" class="select"><option value="">Tutti i clienti</option>${clients.map((c) => `<option value="${esc(c.id)}"${c.id === clientFilter ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <a class="btn btn-solid" href="#/nuovo">Nuovo post</a>
      </div>` : '';
      lastPosts = posts;
      const toggle = `<div class="view-toggle" role="group" aria-label="Vista">
        <button type="button" data-view="board" aria-pressed="${view === 'board'}">Bacheca</button>
        <button type="button" data-view="cal" aria-pressed="${view === 'cal'}">Calendario</button>
      </div>`;
      const area = document.createElement('div');
      const emptyText = role === 'staff' && !clients.length ? 'Nessun cliente ancora. Crea il primo da Clienti.' : undefined;
      const draw = () => {
        if (view === 'cal') {
          renderCalendar(area, { posts: lastPosts, role, ...ym, onOpen: (id) => navigate(`#/post/${id}`), onMonth: (next) => { ym = next; draw(); } });
        } else {
          renderBoard(area, { posts: lastPosts, role, onOpen: (id) => navigate(`#/post/${id}`), emptyText });
        }
      };
      draw();
      shell.innerHTML = `<header class="page-head"><h1>${role === 'staff' ? 'Tutti i post' : 'I tuoi contenuti'}</h1><div class="head-tools">${toggle}${bar}</div></header>`;
      shell.append(area);
      shell.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
        view = b.dataset.view;
        sessionStorage.setItem('hc-area-view', view);
        shell.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.view === view)));
        draw();
      }));
      shell.querySelector('#cf')?.addEventListener('change', (e) => {
        clientFilter = e.target.value;
        sessionStorage.setItem('hc-area-filter', clientFilter);
        load();
      });
    } catch (e) {
      if (alive) shell.innerHTML = `<p class="error-box">${esc(e.message)} <button class="linkbtn" id="retry">Riprova</button></p>`;
      shell.querySelector('#retry')?.addEventListener('click', load);
    }
  }
  let t;
  const soon = () => { clearTimeout(t); t = setTimeout(load, 150); };
  const off = api.subscribe(soon);
  const onVis = () => { if (document.visibilityState === 'visible') load(); };
  document.addEventListener('visibilitychange', onVis);
  load();
  return () => { alive = false; off(); document.removeEventListener('visibilitychange', onVis); clearTimeout(t); };
}
