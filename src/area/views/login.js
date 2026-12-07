
const MONO = '<svg class="mono" viewBox="-0.9 -1.1 1.8 2.2" aria-hidden="true"><polygon points="-0.8,1 -0.3,1 -0.3,0.22 0.3,0.06 0.3,1 0.8,1 0.8,-1 0.3,-1 0.3,-0.3 -0.3,-0.14 -0.3,-1 -0.8,-1" /></svg>';

export function renderLogin(root, { api, onSignedIn, recovery = false }) {
  const demo = api.demo;
  root.innerHTML = `<main class="login">
    <a class="login-brand" href="/" aria-label="Torna al sito Holys Creator">${MONO}<span>Holys <b>Creator</b></span></a>
    <section class="login-card">
      <h1>${recovery ? 'Scegli una nuova password' : 'Area clienti'}</h1>
      <p class="sub">${recovery ? 'Almeno 8 caratteri.' : 'Segui la creazione dei tuoi contenuti, guarda le bozze e approvale.'}</p>
      ${demo && !recovery ? `<div class="demo-box">
        <p><b>Modalità demo.</b> Dati di esempio salvati solo in questo browser. Entra come:</p>
        <div class="row"><button class="btn btn-solid" data-demo="client">Cliente (Rossi Srl)</button><button class="btn" data-demo="staff">Staff Holys Creator</button></div>
      </div>` : ''}
      <form class="form" id="login-form" novalidate ${demo && !recovery ? 'hidden' : ''}>
        ${recovery ? '' : '<label>Email<input name="email" type="email" autocomplete="email" required /></label>'}
        <label>${recovery ? 'Nuova password' : 'Password'}<input name="password" type="password" autocomplete="${recovery ? 'new-password' : 'current-password'}" required minlength="${recovery ? 8 : 1}" /></label>
        <p class="error" role="alert" hidden></p>
        <button class="btn btn-solid" type="submit">${recovery ? 'Salva password' : 'Accedi'}</button>
        ${recovery ? '' : '<button class="linkbtn" type="button" id="forgot">Password dimenticata?</button>'}
      </form>
    </section>
  </main>`;

  root.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', async () => {
    await api.signInDemo(b.dataset.demo);
    onSignedIn();
  }));

  const form = root.querySelector('#login-form');
  const err = form.querySelector('.error');
  const show = (m, ok = false) => { err.hidden = !m; err.textContent = m; err.classList.toggle('ok', ok); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    show('');
    try {
      if (recovery) {
        const pw = String(fd.get('password'));
        if (pw.length < 8) throw new Error('La password deve avere almeno 8 caratteri.');
        await api.updatePassword(pw);
      } else {
        if (!fd.get('email') || !fd.get('password')) throw new Error('Inserisci email e password.');
        await api.signIn(String(fd.get('email')), String(fd.get('password')));
      }
      onSignedIn();
    } catch (ex) {
      show(ex.message);
    } finally {
      btn.disabled = false;
    }
  });
  form.querySelector('#forgot')?.addEventListener('click', async () => {
    const email = String(new FormData(form).get('email') || '').trim();
    if (!email) return show('Scrivi la tua email, poi premi di nuovo «Password dimenticata?».');
    try {
      await api.resetPassword(email);
      show(`Se ${email} ha un account, ti abbiamo inviato un link per reimpostare la password.`, true); // textContent: no markup
    } catch (ex) { show(ex.message); }
  });
}

export { MONO };
