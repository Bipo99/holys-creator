import { STAGES, groupByStage, awaitingApproval, canClientDecide } from '../stages.js';
import { esc, channelLabel, shortDate, plural } from '../format.js';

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
