import './style.css';
import { createScene } from './scene.js';

document.documentElement.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- call picker: next five working days ---------- */
const DAYS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const DAYS_LONG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
{
  const wrap = $('#day-chips');
  const d = new Date();
  let added = 0;
  while (added < 5) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd === 0 || wd === 6) continue;
    const label = `${DAYS_LONG[wd]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    wrap.insertAdjacentHTML(
      'beforeend',
      `<label class="chip"><input type="radio" name="day" value="${label}" ${added === 0 ? 'checked' : ''} aria-label="${label}" /><span><small>${DAYS[wd]}</small>${d.getDate()}</span></label>`,
    );
    added++;
  }
}

$('#picker').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  $('#pref').value = `${f.get('day')}, ${String(f.get('slot')).toLowerCase()}`;
  $('#contatto').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(() => $('#contact-form [name=nome]').focus({ preventScroll: true }), reduced ? 0 : 900);
});

/* ---------- manifesto: split words ---------- */
const manifesto = $('[data-words]');
manifesto.innerHTML = manifesto.textContent
  .trim()
  .split(/\s+/)
  .map((w) => `<span class="w">${w}</span> `)
  .join('');
const words = $$('.w', manifesto);

/* ---------- audience switch ---------- */
const AUD = {
  pmi: {
    lead: "Hai un'attività che funziona. Ora deve farsi trovare.",
    body: 'Ti diamo un\'immagine coerente, un profilo social che lavora per te e campagne locali con un budget sotto controllo. Un solo referente, zero fornitori da coordinare.',
    focus: ['Identità e materiali', 'Social gestiti', 'Campagne locali', 'Sito veloce'],
  },
  premium: {
    lead: 'Il tuo prodotto è curato. La comunicazione deve esserlo di più.',
    body: 'Direzione artistica, shooting, contenuti e siti con dettagli all\'altezza del prezzo. Esperienze 3D che fanno toccare il prodotto prima di averlo in mano.',
    focus: ['Direzione artistica', 'Shooting e video', 'Esperienze 3D', 'Campagne di posizionamento'],
  },
  startup: {
    lead: 'Hai un lancio davanti. Serve trazione, non un manuale di stile.',
    body: 'Brand essenziale in poche settimane, landing che convertono, campagne con test rapidi e numeri chiari da portare agli investitori.',
    focus: ['Brand di lancio', 'Landing e funnel', 'Ads con test A/B', 'Report per round'],
  },
};
{
  const tabs = $$('.seg [role=tab]');
  const panel = $('#aud-panel');
  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    if (focus) tab.focus();
    panel.setAttribute('aria-labelledby', tab.id);
    const a = AUD[tab.dataset.aud];
    const swap = () => {
      $('[data-aud-lead]', panel).textContent = a.lead;
      $('[data-aud-body]', panel).textContent = a.body;
      $('[data-aud-focus]', panel).innerHTML = a.focus.map((x) => `<li>${x}</li>`).join('');
    };
    if (reduced) return swap();
    panel.classList.add('is-swapping');
    setTimeout(() => { swap(); panel.classList.remove('is-swapping'); }, 260);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (dir) { e.preventDefault(); select(tabs[(i + dir + tabs.length) % tabs.length], true); }
    });
  });
}

/* ---------- demo work covers (generated, labelled demo) ---------- */
function drawCover(cv, k) {
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  // monochrome frost still: flat ice ground, one cold key light, fine frost lines
  g.fillStyle = '#0a0a0a';
  g.fillRect(0, 0, W, H);
  const lx = [W * 0.7, W * 0.3, W * 0.5][k], ly = [H * 0.3, H * 0.25, H * 0.35][k];
  const rg = g.createRadialGradient(lx, ly, 0, lx, ly, W * 0.75);
  rg.addColorStop(0, 'rgba(184, 184, 176,0.28)');
  rg.addColorStop(1, 'rgba(184, 184, 176,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(245, 245, 240,0.035)';
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(245, 245, 240,0.5)';
  g.lineWidth = 2;
  g.fillStyle = 'rgba(245, 245, 240,0.92)';
  if (k === 0) {
    // menu card + monogram construction
    g.beginPath(); g.arc(W / 2, H * 0.42, 190, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(W / 2, H * 0.42, 120, 0, Math.PI * 2); g.stroke();
    g.font = '800 150px "Archivo Variable"';
    g.textAlign = 'center';
    g.fillText('Ø', W / 2, H * 0.42 + 52);
    g.font = '600 34px "Archivo Variable"';
    g.fillText('OSTERIA DEL GHIACCIO', W / 2, H * 0.78);
    g.font = '400 22px "JetBrains Mono"';
    g.fillStyle = 'rgba(184, 184, 176,0.9)';
    g.fillText('MENU · STAGIONE INVERNALE', W / 2, H * 0.83);
  } else if (k === 1) {
    // product bottle silhouette + ad frames
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `rgba(245, 245, 240,${0.25 + i * 0.2})`;
      g.beginPath(); g.roundRect(120 + i * 70, 160 + i * 60, 420, 560, 28); g.stroke();
    }
    g.fillStyle = 'rgba(245, 245, 240,0.9)';
    g.beginPath(); g.roundRect(370, 330, 120, 340, 40); g.fill();
    g.fillRect(405, 270, 50, 70);
    g.font = '800 64px "Archivo Variable"';
    g.textAlign = 'left';
    g.fillText('Nuovo.', 80, H - 120);
    g.font = '400 22px "JetBrains Mono"';
    g.fillStyle = 'rgba(184, 184, 176,0.9)';
    g.fillText('CAMPAGNA 9:16 · 1:1 · 4:5', 80, H - 76);
  } else {
    // 3D configurator wireframe cube
    const cx = W / 2, cy = H * 0.44, s = 170;
    const P = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => {
      const ry = 0.6, rx = 0.45;
      const x1 = x * Math.cos(ry) + z * Math.sin(ry), z1 = -x * Math.sin(ry) + z * Math.cos(ry);
      const y1 = y * Math.cos(rx) - z1 * Math.sin(rx);
      return [cx + x1 * s, cy + y1 * s];
    });
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => {
      g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke();
    });
    [1, 0.7, 0.45, 0.2].forEach((a, i) => {
      g.fillStyle = `rgba(245, 245, 240,${a})`; g.beginPath(); g.arc(W / 2 - 120 + i * 80, H * 0.8, 22, 0, Math.PI * 2); g.fill();
    });
    g.font = '400 22px "JetBrains Mono"';
    g.fillStyle = 'rgba(184, 184, 176,0.9)';
    g.textAlign = 'center';
    g.fillText('SCEGLI LA FINITURA', W / 2, H * 0.89);
  }
}

/* ---------- contact form ---------- */
{
  const form = $('#contact-form');
  const err = $('.form-error', form);
  const done = $('.form-done', form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = form.nome, email = form.email, privacy = form.privacy;
    const problems = [];
    [nome, email].forEach((el) => el.removeAttribute('aria-invalid'));
    if (!nome.value.trim()) { problems.push('il nome'); nome.setAttribute('aria-invalid', 'true'); }
    if (!email.validity.valid || !email.value) { problems.push("un'email valida"); email.setAttribute('aria-invalid', 'true'); }
    if (!privacy.checked) problems.push('il consenso privacy');
    if (problems.length) {
      err.textContent = `Manca ${problems.join(', ')}. Completa e riprova.`;
      err.hidden = false;
      form.querySelector('[aria-invalid=true]')?.focus();
      return;
    }
    err.hidden = true;
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.firstChild.textContent = 'Invio in corso… ';
    // No backend yet: replace with the real endpoint (Formspree, Supabase, API) before going live.
    setTimeout(() => {
      btn.hidden = true;
      done.textContent = `Grazie, ${nome.value.trim().split(' ')[0]}. La tua richiesta è pronta.`;
      const note = document.createElement('small');
      note.textContent = "Modulo dimostrativo: l'invio va collegato a un servizio prima della pubblicazione.";
      done.append(note);
      done.hidden = false;
    }, 900);
  });
}

/* ---------- scroll state ---------- */
const nav = $('.nav');
const hud = $('.hud');
const services = $('#servizi');
const contact = $('#contatto');
const chapters = $$('.chapter');
const railLinks = $$('[data-rail]');
const ro = Object.fromEntries($$('[data-ro]').map((el) => [el.dataset.ro, el]));
const solids = $$('.solid');

railLinks.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const k = +a.dataset.rail;
  const span = services.offsetHeight - innerHeight;
  scrollTo({ top: services.offsetTop + span * ((k + 0.5) / 4), behavior: reduced ? 'auto' : 'smooth' });
}));

let scene = null;
let pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
}, { passive: true });

let activeChapter = -1;
function onScroll() {
  const y = scrollY, vh = innerHeight;
  nav.classList.toggle('is-scrolled', y > 40);

  const hero = clamp(y / vh);

  // manifesto words
  const mr = manifesto.parentElement.getBoundingClientRect();
  const mp = clamp((vh * 0.75 - mr.top) / (mr.height - vh * 0.6));
  const lit = Math.round(mp * words.length * 1.08);
  words.forEach((w, i) => w.classList.toggle('on', i < lit));

  // services
  const span = services.offsetHeight - vh;
  const local = (y - services.offsetTop) / span;
  const svc = clamp(local);
  const svcIn = clamp((y - services.offsetTop + vh * 0.6) / (vh * 0.6)) * (1 - clamp((y - services.offsetTop - span) / (vh * 0.5)));
  const ch = local < 0 || local > 1 ? -1 : Math.min(3, Math.floor(svc * 4));
  if (ch !== activeChapter) {
    activeChapter = ch;
    chapters.forEach((c, i) => c.classList.toggle('is-active', i === ch));
    railLinks.forEach((a, i) => a.classList.toggle('is-active', i === ch));
  }
  railLinks.forEach((a, i) => a.querySelector('i').style.setProperty('--p', clamp(svc * 4 - i).toFixed(3)));

  // contact
  const cr = contact.getBoundingClientRect();
  const contactW = clamp(1 - cr.top / vh);

  // HUD visible only over the 3D stage
  const overSolid = solids.some((s) => { const r = s.getBoundingClientRect(); return r.top < vh * 0.5 && r.bottom > vh * 0.5; });
  hud.classList.toggle('is-hidden', overSolid);
  if (ro.scroll) ro.scroll.textContent = String(Math.round((y / (document.documentElement.scrollHeight - vh)) * 100)).padStart(3, '0');

  // pause WebGL when solid sections cover the whole viewport
  if (scene) {
    const covered = solids.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });
    covered ? scene.pause() : scene.resume();
    scene.set({ hero, svc, svcIn, contact: contactW });
  }
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

/* ---------- boot ---------- */
async function boot() {
  try {
    await Promise.all([
      document.fonts.load('900 200px "Archivo Variable"'),
      document.fonts.load('800 60px "Archivo Variable"'),
      document.fonts.load('400 20px "JetBrains Mono"'),
    ]);
  } catch { /* fonts optional for canvas */ }

  $$('[data-cover]').forEach((cv) => drawCover(cv, +cv.dataset.cover));

  try {
    scene = createScene($('#stage'), { reduced });
  } catch (e) {
    console.warn('WebGL non disponibile', e);
    document.documentElement.classList.add('no-webgl');
  }
  onScroll();
  requestAnimationFrame(() => document.documentElement.classList.add('ready'));

  const tick = () => {
    if (scene) {
      scene.set({ pointer: reduced ? { x: 0, y: 0 } : pointer });
      const r = scene.readout();
      if (ro.rot) ro.rot.textContent = String(Math.round(r.rot)).padStart(3, '0');
    }
    requestAnimationFrame(tick);
  };
  tick();
}
boot();
