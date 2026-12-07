# Area clienti Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Area riservata `/area/` dove ogni cliente segue la creazione dei propri post, commenta, approva o chiede modifiche, e lo staff gestisce clienti, post, versioni e fasi; con due notifiche email.

**Architecture:** Seconda pagina Vite (`area/index.html`) nello stesso progetto, vanilla JS a moduli come il sito. Supabase fornisce Auth, Postgres con RLS, Realtime e Storage; le azioni sensibili passano da funzioni Postgres `security definer`. Due Vercel Functions: `/api/invite` (service key, crea utenti) e `/api/notify` (webhook DB → Resend).

**Tech Stack:** Vite (già presente), `@supabase/supabase-js` v2, Vitest, Vercel Functions (Node), Resend REST API, SQL migrations in `supabase/migrations/`.

**Spec:** `docs/superpowers/specs/2026-12-07-area-clienti-design.md`

## Global Constraints

- Testi UI ed email in italiano; aspetto da DESIGN.md (palette ice/glacier/frost, Archivo, hairline, pill), niente scena 3D nell'area.
- Fasi, in ordine, con questi id: `brief, in_lavorazione, bozza_pronta, in_revisione, approvato, programmato, pubblicato`.
- Etichette: Brief · In lavorazione · Bozza pronta · In revisione · Approvato · Programmato · Pubblicato.
- Solo il cliente porta un post in `approvato`, e solo da `in_revisione`. "Chiedi modifiche" richiede commento non vuoto → `in_lavorazione` + `changes_requested = true`.
- Un client non legge né scrive dati di un altro `client_id` (RLS su ogni tabella e su Storage). Nessun update diretto dei client su `posts`.
- Upload: max 50 MB per file; tipi `image/jpeg, image/png, image/webp, video/mp4, video/quicktime`.
- Canali: `instagram, facebook, linkedin, tiktok, youtube, altro`. Formati: `post, carosello, reel, storia, video`.
- Env frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Server only: `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `NOTIFY_FROM`, `NOTIFY_SECRET`, `SITE_URL`. La service key non entra mai nel bundle.
- Nessuna registrazione pubblica. Il sito pubblico non importa Supabase.
- `/area/` noindex (header già globale in vercel.json; aggiungere anche `<meta name="robots" content="noindex">`).

## Review Focus

1. Pagina vecchia: il cliente clicca "Approvo" dopo che lo staff ha già spostato il post → l'azione viene rifiutata con messaggio chiaro e la vista si riallinea (test in Task 3 e Task 6).
2. Client che chiama `update posts` direttamente dalla console → rifiutato dalla RLS (test in Task 3).
3. File di 60 MB o `.gif` → bloccato prima dell'upload con messaggio, e bloccato comunque dalla policy Storage (test in Task 5 e Task 3).
4. Telefono che torna dal background con la connessione realtime caduta → al `visibilitychange` la vista ricarica i dati (test in Task 6).
5. Cliente senza post / staff senza clienti → stato vuoto esplicativo, non una pagina bianca (test in Task 6 e Task 7).

---

## File Structure

```
area/index.html                 entry pagina area (Vite multi-page)
src/area/main.js                bootstrap: sessione → router → vista
src/area/supabase.js            createClient con env
src/area/stages.js              fasi, etichette, regole pure (testate)
src/area/upload-rules.js        validazione file (testata)
src/area/api.js                 accesso dati + realtime
src/area/router.js              hash router (#/, #/post/:id, #/clienti)
src/area/views/login.js         accesso + reset password
src/area/views/board.js         colonne per fase (cliente e staff)
src/area/views/post.js          dettaglio: anteprima, versioni, decisione, commenti, cronologia
src/area/views/staff-clients.js aziende + inviti
src/area/views/staff-post-form.js crea post / nuova versione
src/area/area.css               stile area
api/invite.js                   Vercel Function: invito utente (solo staff)
api/notify.js                   Vercel Function: webhook → email
api/_email.js                   destinatari + testo email (puro, testato)
supabase/migrations/0001_area.sql  schema, RLS, funzioni, storage
supabase/seed-test.mjs          crea 2 clienti + utenti test (service key)
tests/*.test.js                 unit; tests/integration/*.test.js con Supabase reale
.env.example
```

---

### Task 1: Tooling e pagina vuota `/area/`

**Files:**
- Create: `vite.config.js`, `area/index.html`, `src/area/main.js`, `src/area/area.css`, `.env.example`, `tests/smoke.test.js`
- Modify: `package.json` (scripts `test`, `test:int`; deps), `.gitignore` (`.env.local`, `.env.test`)

**Interfaces:**
- Produces: build multi-page (`index.html`, `area/index.html`); `npm test` (unit, esclude `tests/integration`), `npm run test:int` (solo integration).

- [ ] **Step 1:** `npm i @supabase/supabase-js` e `npm i -D vitest`.
- [ ] **Step 2:** Scrivi `tests/smoke.test.js`: `expect(1).toBe(1)`; esegui `npm test` → PASS.
- [ ] **Step 3:** `vite.config.js` con `build.rollupOptions.input = { main: 'index.html', area: 'area/index.html' }`, server port 5195. `area/index.html`: lang it, title "Area clienti · Holys Creator", meta robots noindex, font Archivo come il sito, `<div id="app">`, script `src/area/main.js` che per ora scrive "Area clienti".
- [ ] **Step 4:** `npm run build` → `dist/area/index.html` esiste; `npm run dev` e apri `http://localhost:5195/area/` → testo visibile.
- [ ] **Step 5:** Commit `feat(area): pagina area e tooling test`.

### Task 2: Regole pure su fasi e upload

**Files:**
- Create: `src/area/stages.js`, `src/area/upload-rules.js`, `tests/stages.test.js`, `tests/upload-rules.test.js`

**Interfaces:**
- Produces:
  - `STAGES: {id, label}[]` (ordine Global Constraints)
  - `stageLabel(id: string): string`
  - `canClientDecide(post: {stage}): boolean` → true solo se `in_revisione`
  - `staffCanMoveTo(to: string): boolean` → false per `approvato`, true per le altre fasi valide
  - `groupByStage(posts: Post[]): Record<stageId, Post[]>` (tutte le chiavi presenti, anche vuote; ordinate per `due_date` asc, null in fondo)
  - `awaitingApproval(posts): number`
  - `validateFile(file: {size, type}): {ok: true} | {ok: false, error: string}` — `MAX_BYTES = 50*1024*1024`, `ALLOWED_TYPES` come Global Constraints

- [ ] **Step 1: Test**
```js
expect(STAGES.map(s=>s.id)).toEqual(['brief','in_lavorazione','bozza_pronta','in_revisione','approvato','programmato','pubblicato']);
expect(stageLabel('in_revisione')).toBe('In revisione');
expect(canClientDecide({stage:'in_revisione'})).toBe(true);
expect(canClientDecide({stage:'bozza_pronta'})).toBe(false);
expect(staffCanMoveTo('approvato')).toBe(false);
expect(staffCanMoveTo('programmato')).toBe(true);
expect(Object.keys(groupByStage([]))).toHaveLength(7);
expect(groupByStage([{stage:'brief',due_date:null},{stage:'brief',due_date:'2026-12-10'}]).brief[0].due_date).toBe('2026-12-10');
expect(awaitingApproval([{stage:'in_revisione'},{stage:'brief'}])).toBe(1);
expect(validateFile({size:60*1024*1024,type:'video/mp4'})).toEqual({ok:false,error:'Il file supera i 50 MB.'});
expect(validateFile({size:1000,type:'image/gif'})).toEqual({ok:false,error:'Formato non supportato: usa JPG, PNG, WEBP, MP4 o MOV.'});
expect(validateFile({size:1000,type:'image/png'})).toEqual({ok:true});
```
- [ ] **Step 2:** `npm test` → FAIL (moduli mancanti).
- [ ] **Step 3:** Implementa i due moduli.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(area): regole fasi e upload`.

### Task 3: Database, RLS, funzioni, Storage

**Prerequisito umano:** progetto Supabase creato; URL, anon key e service key in `.env.test` (non committato). Senza, i test integration vengono saltati (`describe.skipIf(!process.env.SUPABASE_URL)`).

**Files:**
- Create: `supabase/migrations/0001_area.sql`, `supabase/seed-test.mjs`, `tests/integration/rls.test.js`

**Interfaces:**
- Produces (tabelle): `clients(id uuid, name text, created_at)`, `profiles(id uuid → auth.users, full_name, role text check in ('staff','client'), client_id uuid null, email text)`, `posts(id, client_id, title, channel, format, due_date date, stage text default 'brief', changes_requested bool default false, created_at, updated_at)`, `post_versions(id, post_id, number int, caption text, media jsonb /* [{path,type}] */, author_id, created_at, unique(post_id,number))`, `comments(id, post_id, version_id null, author_id, body text check length>0, created_at)`, `post_events(id, post_id, client_id, actor_id, kind text check in ('stage_change','approved','changes_requested','new_version'), from_stage, to_stage, version_id, created_at)`.
- Produces (RPC): `client_decide(p_post uuid, p_decision text /* 'approve'|'changes' */, p_comment text) returns posts`; `staff_set_stage(p_post uuid, p_stage text) returns posts`; `staff_add_version(p_post uuid, p_caption text, p_media jsonb) returns post_versions` (number = max+1, stage → `in_revisione`, `changes_requested=false`, evento `new_version` + `stage_change`). Helper `is_staff()`, `my_client_id()`.
- Produces (Storage): bucket privato `post-media`, path `{client_id}/{post_id}/{uuid}.{ext}`, `file_size_limit` 52428800, `allowed_mime_types` come Global Constraints.
- Produces (Realtime): publication `supabase_realtime` su `posts, comments, post_events`.
- Produces (seed): `seed-test.mjs` crea clienti "Alfa" e "Beta", utenti `staff@test.local`, `alfa@test.local`, `beta@test.local` (password da `TEST_PASSWORD`), un post Alfa in `in_revisione`; idempotente.

- [ ] **Step 1: Test** (`rls.test.js`, login come ciascun utente con anon key)
  - `beta` seleziona posts → nessun post di Alfa.
  - `alfa` `update posts set stage='approvato'` → errore/0 righe.
  - `alfa` `client_decide(post,'changes','')` → errore "Il commento è obbligatorio".
  - `alfa` `client_decide(post,'approve',null)` → stage `approvato`, evento `approved` presente.
  - seconda `client_decide` sullo stesso post → errore "Il post non è più in revisione".
  - `staff` `staff_set_stage(post,'approvato')` → errore; `staff_set_stage(post,'programmato')` → ok.
  - `beta` upload in `post-media/{alfaClientId}/...` → errore; `beta` download di un file Alfa → errore.
  - `alfa` insert comment su post Beta → errore.
- [ ] **Step 2:** Applica la migration (SQL editor o `supabase db push`), esegui seed, `npm run test:int` → FAIL dove manca logica.
- [ ] **Step 3:** Completa la migration: RLS select per client = `client_id = my_client_id()`, staff tutto; insert comments solo se post visibile e `author_id = auth.uid()`; nessuna policy update/insert su posts per client; RPC con `security definer`, `set search_path = public`, controlli di ruolo/appartenenza/fase, eventi scritti nella stessa transazione; profilo creato via trigger su `auth.users` leggendo `raw_user_meta_data` (`role`, `client_id`, `full_name`).
- [ ] **Step 4:** `npm run test:int` → PASS.
- [ ] **Step 5:** Commit `feat(area): schema Supabase, RLS e funzioni`.

### Task 4: Accesso

**Files:**
- Create: `src/area/supabase.js`, `src/area/router.js`, `src/area/views/login.js`
- Modify: `src/area/main.js`, `src/area/area.css`

**Interfaces:**
- Consumes: Task 3 `profiles`.
- Produces: `supabase` (client); `getSession(): Promise<{user, profile} | null>`; `navigate(hash)`, `onRoute(cb)`; `renderLogin(root)`. `main.js`: senza sessione → login; con sessione → board; `onAuthStateChange` `SIGNED_OUT` → login; link reset (`PASSWORD_RECOVERY`) → form nuova password.

- [ ] **Step 1:** Implementa login email+password, errori in italiano ("Email o password non corretti."), "Password dimenticata?" → `resetPasswordForEmail(email, {redirectTo: SITE_URL + '/area/'})`.
- [ ] **Step 2:** Verifica in browser con `alfa@test.local`: login → vista placeholder col nome cliente; password errata → messaggio; Esci → torna al login; refresh mantiene la sessione.
- [ ] **Step 3:** Commit `feat(area): accesso e sessione`.

### Task 5: Modulo dati e realtime

**Files:**
- Create: `src/area/api.js`, `tests/integration/api.test.js`

**Interfaces:**
- Consumes: Task 2 `validateFile`; Task 3 RPC e tabelle.
- Produces: `listPosts({clientId?}): Promise<Post[]>` (con `client:clients(name)` e conteggio commenti); `getPost(id): Promise<{post, versions, comments, events}>`; `addComment(postId, body, versionId?)`; `decide(postId, 'approve'|'changes', comment?)`; `setStage(postId, stage)`; `createPost({clientId,title,channel,format,dueDate})`; `uploadMedia(clientId, postId, file): Promise<{path,type}>` (chiama `validateFile` prima, lancia `Error(msg)`); `addVersion(postId, caption, media)`; `signedUrl(path): Promise<string>` (scadenza 3600 s); `listClients()`, `createClient(name)`; `subscribe(onChange): () => void` (un canale su posts/comments/post_events, callback con `{table, row}`). Errori Supabase tradotti in `Error` con messaggio italiano.

- [ ] **Step 1: Test** (integration, come `alfa`): `listPosts()` restituisce solo post Alfa; `decide` su post non in revisione → rejects con "Il post non è più in revisione"; `uploadMedia` con `{size: 60MB}` finto → rejects "Il file supera i 50 MB." senza chiamare Storage; `subscribe` riceve l'evento quando lo staff fa `setStage` (timeout 5 s).
- [ ] **Step 2:** `npm run test:int` → FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:int` → PASS.
- [ ] **Step 5:** Commit `feat(area): modulo dati e realtime`.

### Task 6: Viste cliente — panoramica e dettaglio post

**Files:**
- Create: `src/area/views/board.js`, `src/area/views/post.js`, `tests/board.test.js` (vitest + `environment: 'jsdom'`, `npm i -D jsdom`)
- Modify: `src/area/main.js`, `src/area/area.css`

**Interfaces:**
- Consumes: Task 2 tutto; Task 5 tutto.
- Produces: `renderBoard(root, {posts, role, onOpen})` (puro su dati, testabile); `mountBoard(root, ctx)` (carica, sottoscrive, ricarica su `visibilitychange` → visible); `mountPost(root, ctx, id)`.

- [ ] **Step 1: Test** (`board.test.js` su `renderBoard`): 7 colonne con le etichette esatte; card mostra titolo, canale, data in formato `gg mmm`, badge "Da approvare" solo in `in_revisione`, badge "Modifiche richieste" se `changes_requested`; con `posts: []` mostra "Non ci sono ancora post. Quando inizieremo a lavorarci li vedrai qui."; intestazione "N post aspettano il tuo ok" (N=1 → "1 post aspetta il tuo ok"), assente se 0.
- [ ] **Step 2:** `npm test` → FAIL; implementa `renderBoard`; → PASS.
- [ ] **Step 3:** `mountPost`: anteprima ultima versione (immagini in carosello scorrevole, video `<video controls playsinline>`, caption con a-capo), selettore versioni "v1, v2…", stato senza bozza ("La bozza non è ancora pronta."), pulsanti **Approvo** / **Chiedi modifiche** solo se `canClientDecide` e ruolo client; "Chiedi modifiche" apre textarea obbligatoria; errori RPC mostrati inline e dati ricaricati; thread commenti con invio; cronologia eventi in italiano ("Approvato da Mario · 7 dic, 15:20"). Su mobile (<700px) la board diventa lista raggruppata per fase.
- [ ] **Step 4:** Verifica in browser con due finestre (alfa + staff): staff cambia fase → la card si sposta nella finestra di alfa senza refresh; alfa approva → stato aggiornato; approvare da una scheda vecchia dopo che lo staff ha spostato il post → messaggio "Il post non è più in revisione" e vista aggiornata.
- [ ] **Step 5:** Commit `feat(area): viste cliente`.

### Task 7: Viste staff e invito utenti

**Files:**
- Create: `src/area/views/staff-clients.js`, `src/area/views/staff-post-form.js`, `api/invite.js`, `tests/invite.test.js`
- Modify: `src/area/views/board.js` (filtro cliente per staff), `src/area/views/post.js` (controlli staff), `src/area/router.js` (`#/clienti`, `#/nuovo`)

**Interfaces:**
- Consumes: Task 5.
- Produces: `POST /api/invite` body `{email, fullName, clientId}` header `Authorization: Bearer <access_token>` → verifica token con service client, richiede `profiles.role='staff'`, poi `auth.admin.inviteUserByEmail(email, {data:{role:'client', client_id, full_name}, redirectTo: SITE_URL+'/area/'})`; risposte 401 (no token), 403 (non staff), 400 (campi mancanti/email non valida), 200 `{ok:true}`. Logica in `handleInvite(req, deps)` esportata per test con `deps` finti.

- [ ] **Step 1: Test** `handleInvite`: senza header → 401; utente client → 403; email "abc" → 400; staff valido → 200 e `inviteUserByEmail` chiamato con `data.role === 'client'`.
- [ ] **Step 2:** `npm test` → FAIL; implementa; → PASS.
- [ ] **Step 3:** UI staff: board con select cliente ("Tutti i clienti"), pulsante "Nuovo post"; nel dettaglio: select fase (senza `approvato`, via `staffCanMoveTo`), "Carica nuova versione" (file multipli + caption, validazione, progress testuale), risposta ai commenti; pagina Clienti: elenco, "Nuovo cliente", "Invita utente" per cliente. Stato vuoto staff: "Nessun cliente ancora. Crea il primo da Clienti."
- [ ] **Step 4:** Verifica in browser (`vercel dev` per le functions): crea cliente, invita un indirizzo reale tuo, crea post, carica v1 → il cliente vede "Da approvare"; chiede modifiche → staff vede "Modifiche richieste"; carica v2 → torna in revisione, v1 consultabile.
- [ ] **Step 5:** Commit `feat(area): strumenti staff e inviti`.

### Task 8: Notifiche email

**Files:**
- Create: `api/_email.js`, `api/notify.js`, `tests/email.test.js`

**Interfaces:**
- Consumes: Task 3 `post_events` (payload webhook Supabase `{type:'INSERT', table:'post_events', record}`).
- Produces: `buildNotification(event, ctx: {post, clientUsers: {email}[], staffUsers: {email}[], actorName, siteUrl}): {to: string[], subject, html, text} | null`; `api/notify.js` verifica header `x-notify-secret === NOTIFY_SECRET` (altrimenti 401), carica il contesto con service key, invia via `POST https://api.resend.com/emails`; senza `RESEND_API_KEY` logga e risponde 200 `{skipped:true}`.

- [ ] **Step 1: Test** `buildNotification`:
  - `stage_change` → `to_stage 'in_revisione'`: destinatari = utenti cliente; subject `Da approvare: «<titolo>»`; link `${siteUrl}/area/#/post/<id>`.
  - `approved`: destinatari = staff; subject `Approvato: «<titolo>» (<cliente>)`.
  - `changes_requested`: destinatari = staff; subject `Modifiche richieste: «<titolo>» (<cliente>)`; corpo include il commento.
  - `stage_change` verso altre fasi, `new_version` → `null`.
  - lista destinatari vuota → `null`.
- [ ] **Step 2:** `npm test` → FAIL; implementa (HTML semplice inline-styled coi colori del brand, versione testo); → PASS.
- [ ] **Step 3:** In Supabase: Database Webhook su INSERT `post_events` → `${SITE_URL}/api/notify` con header `x-notify-secret`. Verifica con il flusso del Task 7: arrivano le due email (o il log `skipped` senza chiave Resend).
- [ ] **Step 4:** Commit `feat(area): notifiche email`.

### Task 9: Collegamento al sito, rifinitura e deploy

**Files:**
- Modify: `index.html` (link "Area clienti" in nav e footer), `src/style.css` (stile link), `README.md` (setup Supabase/Resend/env), `src/area/area.css`

- [ ] **Step 1:** Aggiungi i link; verifica che il bundle del sito pubblico non contenga `supabase` (`grep -l supabase dist/assets/main-*.js` → nessun risultato dopo `npm run build`).
- [ ] **Step 2:** Rifinitura visiva contro DESIGN.md a 1440 e 390 px (screenshot login, board, dettaglio, staff); focus visibile e pulsanti raggiungibili da tastiera.
- [ ] **Step 3:** `npm test` e `npm run test:int` → tutto PASS.
- [ ] **Step 4:** Env su Vercel (le 7 variabili), `npx vercel deploy --prod --yes` solo dopo ok dell'utente; in Supabase Auth imposta Site URL e redirect `https://holys-creator.vercel.app/area/`.
- [ ] **Step 5:** Commit `feat(area): link dal sito e documentazione`.
