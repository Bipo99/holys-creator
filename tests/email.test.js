import { test, expect } from 'vitest';
import { buildNotification } from '../api/_email.js';

const ctx = {
  post: { id: 'p1', title: 'Lancio inverno' },
  clientName: 'Rossi Srl',
  clientUsers: [{ email: 'giulia@rossi.it' }, { email: 'mario@rossi.it' }],
  staffUsers: [{ email: 'team@holys.it' }],
  actorName: 'Giulia',
  siteUrl: 'https://holys-creator.vercel.app',
};
const link = 'https://holys-creator.vercel.app/area/#/post/p1';

test('in revisione: email ai clienti', () => {
  const n = buildNotification({ kind: 'stage_change', to_stage: 'in_revisione' }, ctx);
  expect(n.to).toEqual(['giulia@rossi.it', 'mario@rossi.it']);
  expect(n.subject).toBe('Da approvare: «Lancio inverno»');
  expect(n.html).toContain(link);
  expect(n.text).toContain(link);
});
test('approvato: email allo staff', () => {
  const n = buildNotification({ kind: 'approved' }, ctx);
  expect(n.to).toEqual(['team@holys.it']);
  expect(n.subject).toBe('Approvato: «Lancio inverno» (Rossi Srl)');
});
test('modifiche richieste: email allo staff con il commento', () => {
  const n = buildNotification({ kind: 'changes_requested', note: 'Cambiare <titolo>' }, ctx);
  expect(n.to).toEqual(['team@holys.it']);
  expect(n.subject).toBe('Modifiche richieste: «Lancio inverno» (Rossi Srl)');
  expect(n.text).toContain('Cambiare <titolo>');
  expect(n.html).toContain('Cambiare &lt;titolo&gt;');
});
test('altri eventi: nessuna email', () => {
  expect(buildNotification({ kind: 'stage_change', to_stage: 'programmato' }, ctx)).toBeNull();
  expect(buildNotification({ kind: 'new_version' }, ctx)).toBeNull();
});
test('nessun destinatario: nessuna email', () => {
  expect(buildNotification({ kind: 'approved' }, { ...ctx, staffUsers: [] })).toBeNull();
});
