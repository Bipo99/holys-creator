// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import { monthGrid, shiftMonth, renderCalendar } from '../src/area/views/calendar.js';

const posts = [
  { id: 'a', title: 'Lancio inverno', channel: 'instagram', format: 'carosello', due_date: '2026-12-12', stage: 'in_revisione', changes_requested: false },
  { id: 'b', title: 'Offerta <Natale>', channel: 'facebook', format: 'post', due_date: '2026-12-12', stage: 'in_lavorazione', changes_requested: true },
  { id: 'c', title: 'Black Friday', channel: 'instagram', format: 'reel', due_date: '2026-11-28', stage: 'pubblicato', changes_requested: false },
  { id: 'd', title: 'Senza data', channel: 'linkedin', format: 'post', due_date: null, stage: 'brief', changes_requested: false },
];
const mount = (opts) => {
  const root = document.createElement('div');
  renderCalendar(root, { posts, role: 'client', year: 2026, month: 12, today: '2026-12-08', onOpen: () => {}, onMonth: () => {}, ...opts });
  return root;
};

test('griglia del mese: settimane da lunedì, giorni completi', () => {
  const g = monthGrid(2026, 12); // 1 dic 2026 è martedì
  expect(g.length % 7).toBe(0);
  expect(g[0]).toEqual({ iso: '2026-11-30', inMonth: false });
  expect(g[1]).toEqual({ iso: '2026-12-01', inMonth: true });
  expect(g.filter((d) => d.inMonth).length).toBe(31);
  expect(g.at(-1).iso).toBe('2027-01-03');
});
test('febbraio che inizia di lunedì', () => {
  const g = monthGrid(2027, 2); // 1 feb 2027 è lunedì
  expect(g[0]).toEqual({ iso: '2027-02-01', inMonth: true });
  expect(g.length).toBe(28);
});
test('cambio mese a cavallo d anno', () => {
  expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
});
test('titolo del mese e post nel giorno giusto', () => {
  const root = mount();
  expect(root.querySelector('.cal-title').textContent).toBe('Dicembre 2026');
  const day = root.querySelector('[data-day="2026-12-12"]');
  expect(day.querySelectorAll('.cal-post').length).toBe(2);
  expect(day.innerHTML).toContain('Offerta &lt;Natale&gt;');
  expect(root.querySelector('[data-day="2026-12-08"]').classList.contains('is-today')).toBe(true);
});
test('i post di altri mesi visibili nei giorni di bordo, quelli senza data a parte', () => {
  const root = mount();
  expect(root.querySelector('[data-day="2026-11-30"]')).not.toBeNull();
  expect(root.querySelector('[data-day="2026-11-28"]')).toBeNull();
  expect(root.querySelector('.cal-nodate').textContent).toContain('Senza data');
});
test('click su un post e frecce del mese', () => {
  const onOpen = vi.fn();
  const onMonth = vi.fn();
  const root = mount({ onOpen, onMonth });
  root.querySelector('[data-id="a"]').click();
  expect(onOpen).toHaveBeenCalledWith('a');
  root.querySelector('[data-step="1"]').click();
  expect(onMonth).toHaveBeenCalledWith({ year: 2027, month: 1 });
  root.querySelector('[data-step="-1"]').click();
  expect(onMonth).toHaveBeenCalledWith({ year: 2026, month: 11 });
});
test('il cliente vede evidenziati i post da approvare', () => {
  const root = mount();
  expect(root.querySelector('[data-id="a"]').classList.contains('needs-ok')).toBe(true);
  expect(root.querySelector('[data-id="b"]').classList.contains('needs-ok')).toBe(false);
});
test('legenda con le sette fasi e colore della fase su ogni post', () => {
  const root = mount();
  const items = [...root.querySelectorAll('.cal-legend li')];
  expect(items.map((li) => li.textContent.trim())).toEqual(['Brief', 'In lavorazione', 'Bozza pronta', 'In revisione', 'Approvato', 'Programmato', 'Pubblicato']);
  expect(items[0].querySelector('.st-brief')).not.toBeNull();
  expect(root.querySelector('[data-id="b"]').classList.contains('st-in_lavorazione')).toBe(true);
});
test('i post con modifiche richieste hanno il segnale', () => {
  const root = mount();
  expect(root.querySelector('[data-id="b"]').classList.contains('has-changes')).toBe(true);
  expect(root.querySelector('[data-id="b"]').getAttribute('aria-label')).toContain('modifiche richieste');
});
