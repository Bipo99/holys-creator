import './area.css';
import { api } from './api.js';
import { parseRoute, navigate, onRoute } from './router.js';
import { renderLogin, MONO } from './views/login.js';
import { mountBoard } from './views/board.js';
import { mountPost } from './views/post.js';
import { mountClients } from './views/staff-clients.js';
import { mountNewPost } from './views/staff-post-form.js';
import { esc } from './format.js';

const app = document.getElementById('app');
let cleanup = () => {};
let session = null;
let recovery = false;

function shell() {
  const staff = session.profile.role === 'staff';
  const name = staff ? `${session.profile.full_name || session.user.email} · Staff` : (session.profile.client?.name ?? session.profile.full_name);
  app.innerHTML = `${api.demo ? `<div class="demo-bar">Modalità demo: dati di esempio salvati in questo browser. <button class="linkbtn" id="demo-reset">Ripristina dati</button></div>` : ''}
    <header class="topbar">
      <a class="brand" href="#/" aria-label="Area clienti, panoramica">${MONO}<span>Holys <b>Creator</b></span><em>Area clienti</em></a>
      ${staff ? '<nav class="topnav" aria-label="Sezioni"><a href="#/" data-nav="board">Post</a><a href="#/clienti" data-nav="clients">Clienti</a></nav>' : ''}
      <div class="who"><span>${esc(name)}</span><button class="btn btn-sm" id="logout">Esci</button></div>
    </header>
    <main class="page" id="page"></main>`;
  app.querySelector('#logout').addEventListener('click', async () => { await api.signOut(); session = null; start(); });
  app.querySelector('#demo-reset')?.addEventListener('click', () => api.resetDemo());
}

function route() {
  cleanup();
  const page = document.getElementById('page');
  const r = parseRoute();
  const staff = session.profile.role === 'staff';
  app.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (r.name === 'clients' ? 'clients' : 'board')));
  const ctx = { api, session, navigate };
  if (r.name === 'post') cleanup = mountPost(page, { ...ctx, id: r.id });
  else if (r.name === 'clients' && staff) cleanup = mountClients(page, ctx);
  else if (r.name === 'new' && staff) cleanup = mountNewPost(page, ctx);
  else cleanup = mountBoard(page, ctx);
  scrollTo(0, 0);
}

async function start() {
  cleanup();
  cleanup = () => {};
  try { session = await api.getSession(); } catch { session = null; }
  if (!session || recovery) {
    renderLogin(app, { api, recovery, onSignedIn: () => { recovery = false; start(); } });
    return;
  }
  shell();
  route();
}

onRoute(() => { if (session) route(); });
api.onAuthChange((ev) => {
  if (ev === 'PASSWORD_RECOVERY') { recovery = true; start(); }
  if (ev === 'SIGNED_OUT' && session) { session = null; start(); }
});
start();
