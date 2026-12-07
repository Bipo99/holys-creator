export const STAGES = [
  { id: 'brief', label: 'Brief' },
  { id: 'in_lavorazione', label: 'In lavorazione' },
  { id: 'bozza_pronta', label: 'Bozza pronta' },
  { id: 'in_revisione', label: 'In revisione' },
  { id: 'approvato', label: 'Approvato' },
  { id: 'programmato', label: 'Programmato' },
  { id: 'pubblicato', label: 'Pubblicato' },
];

const byId = new Map(STAGES.map((s) => [s.id, s]));

export const stageLabel = (id) => byId.get(id)?.label ?? id;

export const canClientDecide = (post) => post?.stage === 'in_revisione';

/** The approved stage is reachable only through the client's decision. */
export const staffCanMoveTo = (to) => byId.has(to) && to !== 'approvato';

export function groupByStage(posts) {
  const groups = Object.fromEntries(STAGES.map((s) => [s.id, []]));
  for (const p of posts) groups[p.stage]?.push(p);
  const key = (p) => p.due_date ?? '\uffff';
  for (const list of Object.values(groups)) list.sort((a, b) => key(a).localeCompare(key(b)));
  return groups;
}

export const awaitingApproval = (posts) => posts.filter(canClientDecide).length;
