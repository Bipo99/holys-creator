// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import { renderBoard } from '../src/area/views/board.js';

const posts = [
  { id: 'a', title: 'Lancio inverno', channel: 'instagram', format: 'carosello', due_date: '2026-12-12', stage: 'in_revisione', changes_requested: false, comment_count: 2 },
  { id: 'b', title: 'Offerta <Natale>', channel: 'facebook', format: 'post', due_date: null, stage: 'in_lavorazione', changes_requested: true, comment_count: 0 },
];
const mount = (opts) => { const root = document.createElement('div'); renderBoard(root, { role: 'client', onOpen: () => {}, ...opts }); return root; };

test('sette colonne con le etichette', () => {
  const root = mount({ posts });
  expect([...root.querySelectorAll('.col h2')].map((h) => h.firstChild.textContent.trim())).toEqual(['Brief', 'In lavorazione', 'Bozza pronta', 'In revisione', 'Approvato', 'Programmato', 'Pubblicato']);
});
test('card con titolo, canale, data e badge', () => {
  const root = mount({ posts });
  const a = root.querySelector('[data-id="a"]');
  expect(a.textContent).toContain('Lancio inverno');
  expect(a.textContent).toContain('Instagram · carosello');
  expect(a.textContent).toContain('12 dic');
  expect(a.textContent).toContain('Da approvare');
  expect(a.textContent).toContain('2 commenti');
  const b = root.querySelector('[data-id="b"]');
  expect(b.textContent).toContain('Modifiche richieste');
  expect(b.textContent).not.toContain('Da approvare');
  expect(b.innerHTML).toContain('Offerta &lt;Natale&gt;');
});
test('un commento al singolare', () => {
  const root = mount({ posts: [{ ...posts[0], comment_count: 1 }] });
  expect(root.textContent).toContain('1 commento');
  expect(root.textContent).not.toContain('1 commenti');
});
test('intestazione da approvare singolare/plurale/assente', () => {
  expect(mount({ posts }).textContent).toContain('1 post aspetta il tuo ok');
  expect(mount({ posts: [posts[0], { ...posts[0], id: 'c' }] }).textContent).toContain('2 post aspettano il tuo ok');
  expect(mount({ posts: [posts[1]] }).textContent).not.toContain('il tuo ok');
});
test('stato vuoto cliente', () => {
  expect(mount({ posts: [] }).textContent).toContain('Non ci sono ancora post. Quando inizieremo a lavorarci li vedrai qui.');
});
test('clic su una card apre il post', () => {
  const onOpen = vi.fn();
  const root = mount({ posts, onOpen });
  root.querySelector('[data-id="a"]').click();
  expect(onOpen).toHaveBeenCalledWith('a');
});
test('staff: nome cliente sulla card, niente invito ad approvare', () => {
  const root = mount({ posts: [{ ...posts[0], client: { name: 'Rossi Srl' } }], role: 'staff' });
  expect(root.textContent).toContain('Rossi Srl');
  expect(root.textContent).not.toContain('il tuo ok');
});
