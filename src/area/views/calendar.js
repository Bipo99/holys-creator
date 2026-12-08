import { STAGES, stageLabel, canClientDecide } from '../stages.js';
import { esc, channelLabel } from '../format.js';

const MONTHS = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Days shown for a month (1-12): whole weeks, Monday first. UTC math, so no timezone drift. */
export function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0));
  const start = new Date(first);
  start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
  const end = new Date(last);
  end.setUTCDate(last.getUTCDate() + (6 - ((last.getUTCDay() + 6) % 7)));
  const days = [];
  for (const d = start; d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    days.push({ iso: isoOf(d), inMonth: d.getUTCMonth() === month - 1 });
  }
  return days;
}

export function shiftMonth(year, month, step) {
  const i = year * 12 + (month - 1) + step;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

function chip(p, role) {
  const ok = canClientDecide(p);
  const label = `${p.title}, ${channelLabel(p.channel)}, ${stageLabel(p.stage)}${ok ? (role === 'client' ? ', da approvare' : ', in attesa del cliente') : ''}${p.changes_requested ? ', modifiche richieste' : ''}`;
  return `<button type="button" class="cal-post st-${esc(p.stage)}${ok ? ' needs-ok' : ''}${p.changes_requested ? ' has-changes' : ''}" data-id="${esc(p.id)}" aria-label="${esc(label)}" title="${esc(label)}">
    ${role === 'staff' && p.client ? `<span class="cal-client">${esc(p.client.name)}</span>` : ''}
    <span class="cal-post-t">${esc(p.title)}</span>
    <span class="cal-post-s">${esc(stageLabel(p.stage))}</span>
  </button>`;
}

/** Pure render of a month calendar of posts placed on their due_date. */
export function renderCalendar(root, { posts, role, year, month, today = todayIso(), onOpen, onMonth }) {
  const byDay = new Map();
  const noDate = [];
  for (const p of posts) {
    if (!p.due_date) { noDate.push(p); continue; }
    if (!byDay.has(p.due_date)) byDay.set(p.due_date, []);
    byDay.get(p.due_date).push(p);
  }
  const days = monthGrid(year, month);
  const cells = days.map(({ iso, inMonth }, i) => {
    const list = byDay.get(iso) ?? [];
    const n = Number(iso.slice(8));
    return `<div class="cal-day${inMonth ? '' : ' is-out'}${iso === today ? ' is-today' : ''}${list.length ? ' has-posts' : ''}" data-day="${iso}" role="listitem">
      <span class="cal-num"><span class="cal-wd">${WEEKDAYS[i % 7]}</span> ${n}</span>
      ${list.map((p) => chip(p, role)).join('')}
    </div>`;
  }).join('');
  const inView = days.some((d) => d.inMonth && byDay.has(d.iso));
  root.innerHTML = `<div class="cal">
    <div class="cal-head">
      <button type="button" class="icon-btn cal-nav" data-step="-1" aria-label="Mese precedente">‹</button>
      <h2 class="cal-title">${MONTHS[month - 1]} ${year}</h2>
      <button type="button" class="icon-btn cal-nav" data-step="1" aria-label="Mese successivo">›</button>
      <ul class="cal-legend" aria-label="Colori delle fasi">${STAGES.map((s) => `<li><i class="st-${s.id}" aria-hidden="true"></i>${esc(s.label)}</li>`).join('')}</ul>
    </div>
    <div class="cal-grid" role="list">
      ${WEEKDAYS.map((w) => `<span class="cal-wh" aria-hidden="true">${w}</span>`).join('')}
      ${cells}
    </div>
    ${inView ? '' : '<p class="empty cal-empty">Nessun post in questo mese.</p>'}
    ${noDate.length ? `<div class="cal-nodate"><h3>Senza data</h3><div class="cal-nodate-list">${noDate.map((p) => chip(p, role)).join('')}</div></div>` : ''}
  </div>`;
  root.querySelectorAll('.cal-post').forEach((b) => b.addEventListener('click', () => onOpen(b.dataset.id)));
  root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => onMonth(shiftMonth(year, month, Number(b.dataset.step)))));
}
