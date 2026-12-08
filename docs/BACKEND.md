# Holys Creator — Brief backend

**Per:** sviluppatore backend · **Da:** project management Holys Creator · **Aggiornato:** 8 dicembre 2026
**Repository:** https://github.com/Bipo99/holys-creator (branch `main`) · **Anteprima frontend:** https://holys-creator.vercel.app

Questo documento spiega cosa deve fare il backend, cosa esiste già nel repository e cosa resta da costruire.
Il frontend è completo e funziona in **modalità demo** (dati finti salvati nel browser). Il lavoro richiesto è
collegarlo a un backend reale, chiudere le lacune elencate al punto 11 e metterlo in produzione.

---

## 1. Il prodotto in breve

Holys Creator è un'agenzia di marketing. Il progetto ha due parti:

| Parte | URL | Cosa fa | Backend necessario |
|---|---|---|---|
| **Sito vetrina** | `/` | Presenta l'agenzia, raccoglie richieste di contatto e di call | Ricezione del modulo contatti (oggi **non collegato**) |
| **Area clienti** | `/area/` | Il cliente segue la creazione dei suoi post social, vede le bozze, commenta, **approva o chiede modifiche**. L'agenzia gestisce clienti, post, bozze e fasi. Vista **calendario** con i post sul giorno di uscita, colorati per fase | Autenticazione, database, file, aggiornamenti in tempo reale, email |

**Perché esiste l'area clienti:** oggi le approvazioni passano da WhatsApp e email e si perdono. Con l'area
ogni approvazione è esplicita, tracciata e legata a una versione precisa della bozza: la frase
"non l'avevo approvato" non deve più poter capitare.

### Cose che non devono mai succedere (criteri di fallimento)

1. Un cliente vede post, file, commenti o nomi di **un altro cliente**, anche manomettendo la pagina o
   chiamando le API a mano.
2. Un post risulta **approvato senza un'azione esplicita del cliente**. Neanche lo staff può approvare al posto suo.
3. La chiave di servizio (service role) finisce nel codice del browser.

---

## 2. Architettura scelta

La scelta è già stata fatta e approvata: **Supabase** come backend gestito più alcune **Vercel Functions** per
le operazioni che richiedono la chiave di servizio. Nessun server da mantenere acceso.

```
                    ┌──────────────────────────────────────────────┐
  Browser           │ Vercel (hosting statico + Functions)         │
  ─────────         │                                              │
  sito  /  ────────▶│ dist/index.html                              │
  area  /area/ ────▶│ dist/area/index.html                         │
                    │ /api/invite  (staff invita un utente)        │
                    │ /api/notify  (webhook → email)               │
                    │ /api/contact (DA FARE: modulo contatti)      │
                    └───────┬───────────────────────┬──────────────┘
                            │ service role (solo    │ HTTPS
                            │ lato server)          ▼
  ┌─────────────────────────▼──────────┐   ┌────────────────┐
  │ Supabase                           │   │ Resend (email) │
  │  Auth (email+password, inviti)     │   └────────────────┘
  │  Postgres + Row Level Security     │
  │  RPC security definer (azioni)     │──── Database Webhook su post_events ──▶ /api/notify
  │  Storage: bucket privato post-media│
  │  Realtime: posts, comments, events │
  └────────────────────────────────────┘
         ▲
         │ anon key + JWT dell'utente (RLS decide cosa vede)
      Browser (area clienti)
```

**Principio guida:** la sicurezza sta **nel database** (RLS e funzioni), non nella pagina. Il browser
parla direttamente con Supabase usando la chiave pubblica (anon) e il token dell'utente. Ogni riga che
riceve è già filtrata da Postgres.

### Stack

| Componente | Tecnologia | Note |
|---|---|---|
| Frontend | Vite 8, JavaScript vanilla a moduli, three.js | Build multi-pagina: `index.html` e `area/index.html` |
| Database e Auth | Supabase (Postgres 15+) | Client `@supabase/supabase-js` v2 |
| Funzioni server | Vercel Functions (Node, ESM) | Cartella `api/` |
| Email | Resend (API HTTP) | Piano gratuito: 3.000 email al mese |
| Test | Vitest (unit, con jsdom) e test di integrazione su Supabase reale | `npm test` e `npm run test:int` |

---

## 3. Cosa esiste già nel repository

Non si parte da zero. Prima di scrivere codice conviene leggere questi file:

| File | Contenuto | Stato |
|---|---|---|
| `supabase/migrations/0001_area.sql` | Tabelle, RLS, funzioni azione, trigger, bucket Storage, realtime | **Scritto, mai applicato** a un progetto reale |
| `src/area/api.js` | Sceglie il backend: Supabase se ci sono le variabili d'ambiente, altrimenti la demo | Pronto |
| `src/area/api-supabase.js` | Implementazione reale del contratto dati (vedi punto 7) | Scritto, **da verificare** su Supabase reale |
| `src/area/api-demo.js` | Stesso contratto, dati in `localStorage`: è il riferimento del comportamento atteso | Funzionante |
| `api/invite.js` | Function: lo staff invita un utente cliente | Scritto, con test unit |
| `api/notify.js`, `api/_email.js` | Function: webhook, poi email via Resend (due modelli in italiano) | Scritto, con test unit |
| `supabase/seed-test.mjs` | Crea i dati di test (staff, cliente Alfa, cliente Beta) | Scritto |
| `tests/integration/rls.test.js` | 12 test su isolamento tra clienti, fasi, Storage | Scritto, **mai eseguito** (manca il progetto Supabase) |
| `tests/*.test.js` | 44 test unit (fasi, upload, board, calendario, email, invito, notify) | Passano |
| `docs/superpowers/specs/2026-12-07-area-clienti-design.md` | Specifica funzionale completa dell'area | Riferimento |
| `.env.example` | Elenco variabili d'ambiente | Pronto |

**In sintesi:** lo schema e le funzioni sono progettati e il frontend li chiama già. Mancano il progetto Supabase
reale, la verifica end-to-end, le lacune del punto 11 e la messa in produzione.

---

## 4. Modello dati

```
clients 1───* profiles (role = client)
   │
   1
   │
   *
posts 1───* post_versions
   │  1───* comments ───? post_versions (versione commentata, opzionale)
   │  1───* post_events (cronologia, solo scrittura tramite funzioni)
```

| Tabella | Campi principali | Note |
|---|---|---|
| `clients` | `id`, `name`, `created_at` | Azienda cliente. Un'azienda può avere più utenti |
| `profiles` | `id` (= `auth.users.id`), `email`, `full_name`, `role` (`staff` \| `client`), `client_id` | Vincolo: `client_id` valorizzato **se e solo se** `role = 'client'`. Creato da trigger su `auth.users` leggendo `raw_user_meta_data` |
| `posts` | `client_id`, `title`, `channel`, `format`, `due_date` (date), `stage`, `changes_requested`, `created_at`, `updated_at` | `due_date` è la **data di uscita prevista** e alimenta il calendario. `updated_at` è gestito da trigger |
| `post_versions` | `post_id`, `number` (1, 2, 3…), `caption`, `media` (jsonb: elenco percorsi Storage), `author_id` | Ogni nuova bozza è una nuova versione. Le precedenti restano consultabili |
| `comments` | `post_id`, `version_id` (opzionale), `author_id` (default `auth.uid()`), `body` | |
| `post_events` | `post_id`, `client_id`, `actor_id`, `kind`, `from_stage`, `to_stage`, `version_id`, `note` | Cronologia immutabile. `kind`: `stage_change`, `approved`, `changes_requested`, `new_version` |

**Valori ammessi:**
- `channel`: `instagram`, `facebook`, `linkedin`, `tiktok`, `youtube`, `altro`
- `format`: `post`, `carosello`, `reel`, `storia`, `video`
- `stage`: vedi punto 5

---

## 5. Ciclo di vita del post (regola di business centrale)

```
brief → in_lavorazione → bozza_pronta → in_revisione ──Approvo──▶ approvato → programmato → pubblicato
                ▲                            │
                └──── Chiedi modifiche ──────┘  (commento obbligatorio, changes_requested = true)
```

| Chi | Cosa può fare | Dove è garantito |
|---|---|---|
| **Staff** | Spostare un post in **qualsiasi** fase **tranne** `approvato`. Può riportare indietro un post approvato (resta in cronologia) | RPC `staff_set_stage` |
| **Staff** | Caricare una nuova versione: il post passa automaticamente a `in_revisione` e `changes_requested` torna `false` | RPC `staff_add_version` |
| **Cliente** | Solo se il post è `in_revisione`: **Approvo** (porta a `approvato`) oppure **Chiedi modifiche** con commento obbligatorio (porta a `in_lavorazione` con `changes_requested = true`) | RPC `client_decide` |
| **Cliente** | Commentare i post della propria azienda | Policy `comments_insert` |
| Nessuno | Aggiornare `posts` direttamente con un `UPDATE` | Nessuna policy di update su `posts` |

Ogni cambio di fase scrive un `post_events` **nella stessa transazione**. Le funzioni bloccano la riga
(`select … for update`), quindi due decisioni contemporanee non possono passare entrambe: la seconda riceve
"Il post non è più in revisione.".

**Colori del calendario e delle etichette** (solo frontend, per riferimento): brief grigio-azzurro,
in lavorazione arancio, bozza pronta azzurro, in revisione giallo acido, approvato verde, programmato viola,
pubblicato bianco.

---

## 6. Permessi (Row Level Security)

RLS è attiva su **tutte** le tabelle. Due funzioni di supporto `security definer`: `is_staff()` e `my_client_id()`.

| Risorsa | Staff | Cliente |
|---|---|---|
| `clients` | Legge e scrive tutto | Legge solo la propria azienda |
| `profiles` | Legge tutto, aggiorna | Legge se stesso, i colleghi della stessa azienda e lo staff (per i nomi nei commenti) |
| `posts` | Legge, crea, cancella | Legge solo quelli della propria azienda |
| `post_versions` | Legge (scrive tramite RPC) | Legge quelle dei propri post |
| `comments` | Legge e scrive su tutti | Legge e scrive solo sui propri post, come se stesso |
| `post_events` | Legge | Legge quelli della propria azienda |
| Storage `post-media` | Legge, carica, cancella | Legge solo la cartella `{client_id}/…` |

Le RPC `client_decide`, `staff_set_stage` e `staff_add_version` sono revocate a `anon` e concesse solo ad `authenticated`.
Ruolo e appartenenza vengono verificati **dentro** la funzione.

---

## 7. Contratto dati tra frontend e backend

Il frontend usa **un solo oggetto `api`** con questi metodi. `api-demo.js` e `api-supabase.js` li
implementano entrambi. Qualsiasi modifica al backend deve mantenere questa interfaccia, oppure va
concordata e aggiornata in tutti e due i file.

| Metodo | Chi | Cosa fa | Implementazione Supabase |
|---|---|---|---|
| `getSession()` | tutti | Utente corrente e profilo (con `client`) | `auth.getUser` + `profiles` |
| `signIn(email, password)` | tutti | Login | `auth.signInWithPassword` |
| `signOut()` | tutti | Logout | `auth.signOut` |
| `resetPassword(email)` | tutti | Email di reset, redirect a `/area/` | `auth.resetPasswordForEmail` |
| `updatePassword(password)` | tutti | Nuova password (dopo invito o reset) | `auth.updateUser` |
| `onAuthChange(cb)` | tutti | Ascolta i cambi di sessione | `auth.onAuthStateChange` |
| `listPosts({ clientId? })` | tutti | Elenco post con nome cliente e numero commenti, ordinati per `due_date` | `select` su `posts` |
| `getPost(id)` | tutti | Post, versioni, commenti (con autore), eventi (con attore) | 4 `select` in parallelo |
| `addComment(postId, body, versionId?)` | tutti | Nuovo commento | `insert` su `comments` |
| `decide(postId, 'approve' \| 'changes', comment?)` | cliente | Approva o chiede modifiche | RPC `client_decide` |
| `setStage(postId, stage)` | staff | Cambia fase | RPC `staff_set_stage` |
| `createPost({ clientId, title, channel, format, dueDate })` | staff | Nuovo post | `insert` su `posts` |
| `uploadMedia(clientId, postId, file)` | staff | Carica un file, restituisce il percorso | Storage `post-media` |
| `addVersion(postId, caption, media[])` | staff | Nuova versione | RPC `staff_add_version` |
| `signedUrl(path)` | tutti | URL firmato (1 ora) per mostrare un file | `createSignedUrl` |
| `listClients()` | staff | Aziende con i loro utenti | `select` su `clients` |
| `createClient(name)` | staff | Nuova azienda | `insert` su `clients` |
| `inviteUser({ email, fullName, clientId })` | staff | Invita un utente cliente | `POST /api/invite` con il JWT dello staff |
| `subscribe(cb)` | tutti | Aggiornamenti in tempo reale (restituisce la funzione per annullarli) | Realtime su `posts`, `comments`, `post_events` |

**Errori:** i messaggi mostrati all'utente sono in **italiano** e arrivano dal backend (eccezioni Postgres con
messaggio leggibile, per esempio `'Il post non è più in revisione.'`). Mantenere questa convenzione.

---

## 8. File (Storage)

- Bucket **privato** `post-media`, limite **50 MB** per file, formati ammessi: JPG, PNG, WEBP, MP4, MOV.
  Il frontend fa lo stesso controllo prima dell'upload (`src/area/upload-rules.js`).
- Percorso: `{client_id}/{post_id}/{nome-file}`. La prima cartella decide chi può leggere.
- I file si mostrano solo con **URL firmati** che durano un'ora. Nessun URL pubblico.
- **Attenzione:** il piano gratuito ha 1 GB di spazio e i video lo esauriscono in fretta. Vedi le decisioni
  aperte al punto 13.

---

## 9. Tempo reale

Le tabelle `posts`, `comments` e `post_events` sono pubblicate su `supabase_realtime`. Il frontend si
iscrive a un canale e ricarica i dati dopo ogni evento (con una pausa di 150 ms per raggruppare eventi
ravvicinati), e anche quando la scheda torna in primo piano. La RLS filtra anche gli eventi realtime.
**Va verificato** che un cliente non riceva eventi di altri clienti.

---

## 10. Notifiche email (v1: solo queste due)

| Evento | Destinatari | Oggetto |
|---|---|---|
| Un post entra in `in_revisione` | Tutti gli utenti dell'azienda cliente | `Da approvare: «Titolo»` |
| Il cliente approva o chiede modifiche | Tutti gli utenti staff | `Approvato: «Titolo» (Cliente)` oppure `Modifiche richieste: …` (con il commento citato) |

**Flusso:** Database Webhook di Supabase su `INSERT` in `post_events`, poi `POST /api/notify` con l'header
`x-notify-secret`, poi invio via Resend. Se `RESEND_API_KEY` manca, la funzione registra l'evento nei log
e non fallisce. I modelli HTML sono in `api/_email.js`.

**Da fare:** il pulsante nelle email usa ancora il colore ghiaccio `#eaf4f8`. Va portato al giallo acido
`#d4ff00` con testo scuro, come i pulsanti del sito.

---

## 11. Lavoro da fare

### P0 — necessario per andare online

1. **Creare il progetto Supabase** in **regione UE** (Francoforte o Irlanda: dati di clienti italiani, GDPR).
2. **Applicare** `supabase/migrations/0001_area.sql`, eseguire `supabase/seed-test.mjs` su un progetto o
   branch di test e far passare `npm run test:int` (tutti i 12 test di `tests/integration/rls.test.js`).
3. **Modificare e cancellare un post.** Oggi manca: dopo la creazione non si possono cambiare titolo, canale,
   formato o **data di uscita**. Per il calendario è indispensabile, perché una data cambia spesso. Proposta:
   - RPC `staff_update_post(p_post, p_title, p_channel, p_format, p_due_date)` riservata allo staff, che
     scrive un evento in cronologia (nuovo `kind`, per esempio `details_change`, da aggiungere al vincolo).
   - Metodi `updatePost` e `deletePost` nel contratto (punto 7), sia in `api-supabase.js` sia in
     `api-demo.js`. Interfaccia da concordare con il frontend.
   - Cancellare un post deve eliminare anche i file in Storage (oggi la cancellazione a cascata tocca
     solo il database).
4. **Calendario:** aggiungere un indice su `posts (client_id, due_date)`. Oggi il frontend scarica tutti i
   post e li filtra lui. Con molti post serve un filtro per intervallo di date: `listPosts({ from, to })`.
   Da concordare con il frontend.
5. **Primo utente staff:** crearlo dalla dashboard Supabase con `raw_user_meta_data = {"role":"staff","full_name":"…"}`.
6. **Configurare Auth:**
   - Site URL e Redirect URL: dominio di produzione + `/area/`, più `http://localhost:5195/area/` per lo sviluppo.
   - Registrazione pubblica **disattivata**: gli account li crea solo l'agenzia.
   - Modelli email di invito e reset in italiano.
   - SMTP personalizzato (Resend) al posto di quello di default di Supabase, che ha limiti molto bassi.
7. **Variabili d'ambiente su Vercel** (punto 12) e **Database Webhook** verso `/api/notify` con il segreto.
8. **Collaudo end-to-end** con due browser, uno staff e uno cliente: invito, primo accesso, nuova versione,
   approvazione, richiesta modifiche, email ricevute, aggiornamenti in tempo reale, calendario.

### P1 — subito dopo

9. **Modulo contatti del sito** (`#contact-form` in `index.html`). Oggi simula l'invio
   (`src/main.js`, sezione "contact form"). Proposta:
   - Tabella `leads`: `nome`, `azienda`, `email`, `telefono`, `servizi` (text[]), `preferenza`,
     `messaggio`, `privacy_accepted_at`, `source`, `created_at`. RLS: nessun accesso pubblico in
     lettura, legge solo lo staff.
   - Function `POST /api/contact`: validazione lato server, campo esca nascosto (honeypot) e limite di
     richieste per IP contro lo spam, salvataggio con la service key, email allo staff via Resend.
   - Facoltativo: elenco "Richieste" nell'area staff.
10. **Gestione utenti:** disattivare o rimuovere un utente cliente, reinviare un invito, rinominare un'azienda.
11. **Pulizia dei file orfani:** file caricati ma mai associati a una versione (upload interrotto).

### P2 — evoluzioni (non in v1, non implementare senza conferma)

- Notifiche per i nuovi commenti, riepilogo giornaliero, preferenze di notifica per utente.
- Scadenza per l'approvazione e promemoria automatici.
- Orario di pubblicazione (`publish_at timestamptz` al posto della sola data) e fuso orario.
- Pubblicazione automatica sui social e metriche: **esplicitamente fuori perimetro** per ora.

---

## 12. Ambienti e configurazione

| Variabile | Dove | Uso |
|---|---|---|
| `VITE_SUPABASE_URL` | Vercel (build) e `.env.local` | URL del progetto, finisce nel frontend |
| `VITE_SUPABASE_ANON_KEY` | Vercel (build) e `.env.local` | Chiave pubblica, finisce nel frontend |
| `SUPABASE_URL` | Vercel Functions e test | URL del progetto, lato server |
| `SUPABASE_ANON_KEY` | Solo test di integrazione | |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo** Vercel Functions e test | **Mai** nel frontend né nel repository |
| `RESEND_API_KEY` | Vercel Functions | Invio email |
| `NOTIFY_FROM` | Vercel Functions | Mittente, per esempio `Holys Creator <notifiche@dominio.it>` (dominio verificato su Resend) |
| `NOTIFY_SECRET` | Vercel Functions e webhook Supabase | Segreto condiviso del webhook |
| `SITE_URL` | Vercel Functions | Base dei link nelle email e redirect degli inviti |
| `TEST_PASSWORD` | Solo test di integrazione | Password degli utenti di test |

**Ambienti consigliati:** un progetto Supabase di **test** (per `npm run test:int` e le anteprime Vercel) e
uno di **produzione**. Le migrazioni restano versionate in `supabase/migrations/` e si applicano con la CLI
(`supabase db push`), mai a mano in produzione.

**Senza variabili Supabase il frontend passa da solo alla modalità demo.** È voluto: l'anteprima pubblica
funziona anche senza backend.

### Avvio in locale

```bash
npm install
cp .env.example .env.local     # compilare con le chiavi del progetto di TEST
npm run dev                    # http://localhost:5195  e  http://localhost:5195/area/
npm test                       # test unit
node supabase/seed-test.mjs    # dati di test sul progetto di test
npm run test:int               # test RLS, Storage e funzioni sul progetto di test
```

Il sito è in `noindex` (`vercel.json`) finché è un'anteprima. Prima del lancio va rimosso per il sito, ma mantenuto su `/area/`.

---

## 13. Decisioni aperte (da chiudere con il committente)

| # | Domanda | Proposta |
|---|---|---|
| 1 | Chi crea e paga il progetto Supabase e l'account Resend? Intestati all'agenzia? | Account aziendali dell'agenzia, il programmatore come membro |
| 2 | Dominio per le email (`NOTIFY_FROM`) e dominio definitivo del sito | Da comunicare: serve verificare il dominio su Resend |
| 3 | Piano Supabase: il gratuito ha 1 GB di file e sospende i progetti inattivi | Piano Pro (circa 25 $ al mese) al lancio, oppure gratuito in collaudo |
| 4 | Per quanto tempo si conservano i file delle bozze dopo la pubblicazione? | Da decidere: per esempio 12 mesi, poi archiviazione o cancellazione |
| 5 | Backup | Backup giornalieri inclusi nel piano Pro. Con il gratuito, export periodico |
| 6 | Privacy e GDPR: informativa per i clienti dell'area e per il modulo contatti, nomina a responsabile del trattamento (DPA) di Supabase e Resend | Il committente fornisce l'informativa, il programmatore conserva data e ora del consenso |
| 7 | I post vanno salvati nel calendario anche **senza** data? | Sì: oggi appaiono in "Senza data" sotto il calendario |

---

## 14. Criteri di accettazione (definizione di "fatto")

- [ ] `npm test` e `npm run test:int` passano. I test RLS girano su un progetto di test reale.
- [ ] Con due account di aziende diverse, nessun dato dell'una è visibile all'altra: elenchi, dettaglio,
      file (anche indovinando il percorso), commenti, nomi, eventi in tempo reale.
- [ ] Lo staff non può portare un post in `approvato` (né dalla pagina né chiamando la RPC a mano).
- [ ] Due approvazioni contemporanee: ne passa una sola, l'altra riceve un messaggio chiaro.
- [ ] Invito: l'email arriva, il link porta a `/area/` per impostare la password, il profilo nasce con
      ruolo e azienda corretti.
- [ ] Le due email di notifica arrivano ai destinatari giusti, con il link diretto al post.
- [ ] Lo staff modifica la data di un post e il cliente lo vede spostarsi nel calendario senza ricaricare la pagina.
- [ ] La service key non compare nel bundle (`dist/`) né nel repository.
- [ ] Il modulo contatti salva la richiesta, invia l'email allo staff e respinge gli invii automatici.
- [ ] Le migrazioni sono nel repository e il database di produzione si ricrea da zero solo con quelle.

---

## 15. Contatti e modo di lavorare

- Il lavoro va su **branch dedicati** con pull request verso `main`. Non fare push diretti su `main`.
- Ogni modifica allo schema è una **nuova migrazione** numerata (`0002_…sql`). Non modificare la `0001`
  dopo che è stata applicata in produzione.
- Le modifiche al contratto dati (punto 7) vanno concordate prima, perché toccano il frontend.
- Domande di prodotto (fasi, permessi, testi, email): al project manager. Domande sul frontend: vedere
  `DESIGN.md` e la specifica in `docs/superpowers/specs/`.
