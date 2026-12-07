import { test, expect } from 'vitest';
import { STAGES, stageLabel, canClientDecide, staffCanMoveTo, groupByStage, awaitingApproval } from '../src/area/stages.js';

test('fasi nell ordine dello spec', () => {
  expect(STAGES.map((s) => s.id)).toEqual(['brief', 'in_lavorazione', 'bozza_pronta', 'in_revisione', 'approvato', 'programmato', 'pubblicato']);
  expect(STAGES.map((s) => s.label)).toEqual(['Brief', 'In lavorazione', 'Bozza pronta', 'In revisione', 'Approvato', 'Programmato', 'Pubblicato']);
});
test('etichetta di una fase', () => {
  expect(stageLabel('in_revisione')).toBe('In revisione');
});
test('il cliente decide solo in revisione', () => {
  expect(canClientDecide({ stage: 'in_revisione' })).toBe(true);
  expect(canClientDecide({ stage: 'bozza_pronta' })).toBe(false);
  expect(canClientDecide({ stage: 'approvato' })).toBe(false);
});
test('lo staff non porta in approvato', () => {
  expect(staffCanMoveTo('approvato')).toBe(false);
  expect(staffCanMoveTo('programmato')).toBe(true);
  expect(staffCanMoveTo('inventata')).toBe(false);
});
test('raggruppa per fase con tutte le chiavi, ordinate per data', () => {
  expect(Object.keys(groupByStage([]))).toHaveLength(7);
  const g = groupByStage([{ stage: 'brief', due_date: null }, { stage: 'brief', due_date: '2026-12-10' }, { stage: 'brief', due_date: '2026-12-03' }]);
  expect(g.brief.map((p) => p.due_date)).toEqual(['2026-12-03', '2026-12-10', null]);
});
test('conta i post da approvare', () => {
  expect(awaitingApproval([{ stage: 'in_revisione' }, { stage: 'brief' }])).toBe(1);
});
