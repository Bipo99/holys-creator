import { STAGES, stageLabel, canClientDecide, staffCanMoveTo } from '../stages.js';
import { esc, channelLabel, shortDate, dateTime } from '../format.js';
import { validateFile } from '../upload-rules.js';

const EVENT_TEXT = {
  approved: () => 'Approvato',
  changes_requested: () => 'Modifiche richieste',
  new_version: () => 'Nuova versione caricata',
  stage_change: (e) => `Passato a «${stageLabel(e.to_stage)}»`,
};
const who = (p) => (p ? `${p.full_name || 'Utente'}${p.role === 'staff' ? ' (Holys Creator)' : ''}` : 'Utente');

async function mediaHtml(api, version) {
  if (!version?.media?.length) return '<div class="preview-empty">Questa versione non ha file allegati.</div>';
  const items = await Promise.all(version.media.map(async (m, i) => {
    const src = esc(await api.signedUrl(m.path));
    const label = `File ${i + 1} di ${version.media.length}`;
    return m.type.startsWith('video/')
      ? `<figure class="slide"><video src="${src}" controls playsinline preload="metadata" aria-label="${label}"></video></figure>`
      : `<figure class="slide"><img src="${src}" alt="${label}" loading="lazy" /></figure>`;
  }));
  const nav = items.length > 1 ? `<div class="slider-nav"><button class="icon-btn" data-dir="-1" aria-label="Precedente">‹</button><span class="slider-count">1 / ${items.length}</span><button class="icon-btn" data-dir="1" aria-label="Successivo">›</button></div>` : '';
  return `<div class="slider" tabindex="0" aria-label="Anteprima">${items.join('')}</div>${nav}`;
}

export function mountPost(root, { api, session, navigate, id }) {
  const role = session.profile.role;
  let alive = true;
  let state = { versionIdx: null, asking: false, notice: '', draft: '' };

  async function load() {
    let data;
    try { data = await api.getPost(id); } catch (e) {
      if (!alive) return;
      root.innerHTML = `<p class="error-box">${esc(e.message)} <a href="#/">Torna ai contenuti</a></p>`;
      return;
    }
    if (!alive) return;
    const { post, versions, comments, events } = data;
    const idx = state.versionIdx ?? versions.length - 1;
    const version = versions[idx];
    const noDraft = !versions.length;
    const canDecide = role === 'client' && canClientDecide(post);
    const keepDraft = root.querySelector('#comment')?.value ?? state.draft;
    const keepAsk = root.querySelector('#changes-text')?.value ?? '';

    let decision = '';
    if (canDecide && !state.asking) {
      decision = `<div class="decide"><p>Questa bozza aspetta il tuo ok.</p><div class="row">
        <button class="btn btn-solid" data-act="approve">Approvo</button>
        <button class="btn" data-act="ask">Chiedi modifiche</button></div></div>`;
    } else if (canDecide && state.asking) {
      decision = `<form class="decide form" id="changes-form" novalidate>
        <label>Cosa vuoi cambiare?<textarea id="changes-text" rows="4" required placeholder="Scrivi le modifiche, anche più di una."></textarea></label>
        <p class="error" role="alert" hidden></p>
        <div class="row"><button class="btn btn-solid" type="submit">Invia richiesta</button><button class="btn" type="button" data-act="cancel">Annulla</button></div>
      </form>`;
    }
    const staffTools = role === 'staff' ? `<div class="staff-tools">
      <label>Fase<select class="select" id="stage-select">${STAGES.map((s) => `<option value="${s.id}"${s.id === post.stage ? ' selected' : ''}${!staffCanMoveTo(s.id) && s.id !== post.stage ? ' disabled' : ''}>${esc(s.label)}${s.id === 'approvato' ? ' (solo il cliente)' : ''}</option>`).join('')}</select></label>
      <details class="upload"><summary class="btn">Carica nuova versione</summary>
        <form class="form" id="version-form" novalidate>
          <label>File (JPG, PNG, WEBP, MP4, MOV · max 50 MB)<input type="file" id="files" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime" /></label>
          <label>Testo del post<textarea id="caption" rows="4">${esc(version?.caption ?? '')}</textarea></label>
          <p class="error" role="alert" hidden></p>
          <button class="btn btn-solid" type="submit">Carica e manda in revisione</button>
        </form>
      </details>
    </div>` : '';

    root.innerHTML = `<article class="post-view">
      <a class="back" href="#/">← ${role === 'staff' ? 'Tutti i post' : 'I tuoi contenuti'}</a>
      <div class="post-grid">
        <div class="post-media">
          ${noDraft ? '<div class="preview-empty"><p>La bozza non è ancora pronta.</p><small>La vedrai qui appena la carichiamo.</small></div>' : await mediaHtml(api, version)}
          ${versions.length > 1 ? `<div class="versions" role="group" aria-label="Versioni">${versions.map((v, i) => `<button class="chip${i === idx ? ' on' : ''}" data-ver="${i}" aria-pressed="${i === idx}">v${v.number}${i === versions.length - 1 ? ' · attuale' : ''}</button>`).join('')}</div>` : ''}
        </div>
        <div class="post-side">
          ${role === 'staff' ? `<p class="kicker">${esc(post.client?.name ?? '')}</p>` : ''}
          <h1>${esc(post.title)}</h1>
          <p class="meta">${esc(channelLabel(post.channel))} · ${esc(post.format)}${post.due_date ? ` · uscita prevista ${shortDate(post.due_date)}` : ''}</p>
          <p class="stage-line"><span class="stage-pill st-${esc(post.stage)}">${esc(stageLabel(post.stage))}</span>${post.changes_requested ? '<span class="tag tag-mod">Modifiche richieste</span>' : ''}</p>
          ${state.notice ? `<p class="notice" role="status">${esc(state.notice)}</p>` : ''}
          ${version?.caption ? `<p class="caption">${esc(version.caption)}</p>` : ''}
          ${decision}
          ${staffTools}
          <section class="thread" aria-label="Commenti">
            <h2>Commenti</h2>
            ${comments.length ? comments.map((c) => `<div class="msg"><p class="msg-head"><b>${esc(who(c.author))}</b> <small>${dateTime(c.created_at)}</small></p><p>${esc(c.body)}</p></div>`).join('') : '<p class="muted">Nessun commento ancora.</p>'}
            <form class="form comment-form" id="comment-form" novalidate>
              <label class="sr" for="comment">Scrivi un commento</label>
              <textarea id="comment" rows="2" placeholder="Scrivi un commento…"></textarea>
              <p class="error" role="alert" hidden></p>
              <button class="btn" type="submit">Invia</button>
            </form>
          </section>
          ${events.length ? `<details class="history"><summary>Cronologia</summary><ul>${events.map((e) => `<li>${esc((EVENT_TEXT[e.kind] ?? (() => e.kind))(e))} · ${esc(who(e.actor))} · ${dateTime(e.created_at)}</li>`).join('')}</ul></details>` : ''}
        </div>
      </div>
    </article>`;

    root.querySelector('#comment').value = keepDraft;
    if (state.asking) root.querySelector('#changes-text').value = keepAsk;

    const errOf = (form) => form.querySelector('.error');
    const showErr = (form, m) => { const el = errOf(form); el.hidden = !m; el.textContent = m; };

    root.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => { state.versionIdx = +b.dataset.ver; load(); }));
    const slider = root.querySelector('.slider');
    if (slider) {
      const count = root.querySelector('.slider-count');
      const go = (dir) => slider.scrollBy({ left: dir * slider.clientWidth, behavior: 'smooth' });
      root.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.dir)));
      slider.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
      slider.addEventListener('scroll', () => { if (count) count.textContent = `${Math.round(slider.scrollLeft / slider.clientWidth) + 1} / ${slider.children.length}`; }, { passive: true });
    }

    root.querySelector('[data-act="approve"]')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      try { await api.decide(post.id, 'approve'); state.notice = 'Grazie! Il post è approvato: ci pensiamo noi a programmarlo.'; } catch (ex) { state.notice = ex.message; }
      load();
    });
    root.querySelector('[data-act="ask"]')?.addEventListener('click', () => { state.asking = true; load(); });
    root.querySelector('[data-act="cancel"]')?.addEventListener('click', () => { state.asking = false; load(); });
    root.querySelector('#changes-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const text = form.querySelector('#changes-text').value;
      if (!text.trim()) return showErr(form, 'Scrivi cosa vuoi cambiare.');
      form.querySelector('[type=submit]').disabled = true;
      try {
        await api.decide(post.id, 'changes', text);
        state.asking = false;
        state.notice = 'Richiesta inviata: rimettiamo mano al post e ti avvisiamo con la nuova versione.';
      } catch (ex) { state.asking = false; state.notice = ex.message; }
      load();
    });
    root.querySelector('#comment-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const ta = form.querySelector('#comment');
      if (!ta.value.trim()) return showErr(form, 'Scrivi un commento.');
      form.querySelector('[type=submit]').disabled = true;
      try { await api.addComment(post.id, ta.value, version?.id ?? null); ta.value = ''; state.draft = ''; } catch (ex) { showErr(form, ex.message); form.querySelector('[type=submit]').disabled = false; return; }
      load();
    });
    root.querySelector('#stage-select')?.addEventListener('change', async (e) => {
      try { await api.setStage(post.id, e.target.value); state.notice = `Fase aggiornata: ${stageLabel(e.target.value)}.`; } catch (ex) { state.notice = ex.message; }
      load();
    });
    root.querySelector('#version-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const files = [...form.querySelector('#files').files];
      for (const f of files) { const ok = validateFile(f); if (!ok.ok) return showErr(form, `${f.name}: ${ok.error}`); }
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        const media = [];
        for (const [i, f] of files.entries()) {
          btn.textContent = `Caricamento ${i + 1} di ${files.length}…`;
          media.push(await api.uploadMedia(post.client_id, post.id, f));
        }
        await api.addVersion(post.id, form.querySelector('#caption').value, media);
        state.versionIdx = null;
        state.notice = 'Nuova versione caricata: il cliente la vede ora in revisione.';
      } catch (ex) { showErr(form, ex.message); btn.disabled = false; btn.textContent = 'Carica e manda in revisione'; return; }
      load();
    });
  }

  let t;
  const off = api.subscribe(() => {
    // don't wipe a half-typed form: refresh only when nothing is being edited
    const typing = root.contains(document.activeElement) && /TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName);
    if (typing || root.querySelector('details.upload[open]')) return;
    clearTimeout(t);
    t = setTimeout(load, 150);
  });
  const onVis = () => { if (document.visibilityState === 'visible') load(); };
  document.addEventListener('visibilitychange', onVis);
  load();
  return () => { alive = false; off(); clearTimeout(t); document.removeEventListener('visibilitychange', onVis); };
}
