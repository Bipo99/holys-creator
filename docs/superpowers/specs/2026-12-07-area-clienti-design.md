# Area clienti Holys Creator — design

Data: 2026-12-07 · Progetto: `C:\Users\Rika\agenzia-marketing` (Vite + three.js, Vercel)

## Perché

Holys Creator crea post social per i clienti. Oggi il cliente non ha un posto dove vedere a che punto è la
creazione dei suoi contenuti né dove approvarli. L'area riservata gli permette di seguire **la creazione** di
ogni post (non le metriche dopo la pubblicazione), vedere le bozze, commentarle e **approvarle o chiedere
modifiche**. Per l'agenzia significa approvazioni tracciate ("non l'avevo approvato" non è più possibile) e
meno avanti e indietro su WhatsApp/email.

## Obiettivi

- Il cliente accede con le proprie credenziali e vede **solo** i post della propria azienda.
- Ogni post mostra la fase di creazione; quando l'agenzia la cambia il cliente la vede **in tempo reale**,
  senza ricaricare.
- Il cliente vede l'anteprima (immagini/video + testo del post), commenta, e in fase *In revisione*
  sceglie **Approvo** o **Chiedi modifiche**. Il post non va avanti senza il suo ok.
- L'agenzia ha un suo spazio nella stessa area per gestire clienti, post, bozze, fasi e risposte.
- **Due notifiche email** (decise con l'utente): al cliente quando un post entra in `in_revisione`; allo staff
  quando il cliente approva o chiede modifiche.

## Non-obiettivi (v1)

- Metriche/insights dei social, collegamento agli account social, pubblicazione automatica.
- Notifiche push e notifiche email diverse dalle due previste sotto.
- Registrazione pubblica: gli account li crea solo l'agenzia.
- Pagamenti, fatture, contratti.

## Anti-obiettivi (fallimento anche se "funziona")

- Un cliente che riesce a vedere post, file o commenti di un altro cliente (anche manomettendo la pagina).
- Un post che risulta approvato senza un'azione esplicita del cliente.
- Un'area che sembra un gestionale generico staccato dal sito: deve usare l'identità vetro/ghiaccio
  esistente (DESIGN.md), in italiano, usabile da telefono.

## Approcci considerati

1. **Supabase** (scelto dall'utente) — Auth, Postgres con Row Level Security, Realtime e Storage in un solo
   servizio; il frontend resta nello stesso progetto Vite su Vercel, nessun server da mantenere. L'isolamento
   tra clienti è garantito dal database (RLS), non dalla pagina.
2. Firebase — stesse capacità, ma regole di accesso più scomode per agenzia→clienti→post→commenti e dati
   relazionali (cronologia approvazioni) meno comodi da interrogare.
3. Server proprio + database (stile Biboost su Railway) — login, realtime e upload da scrivere da zero, un
   server sempre acceso da pagare e mantenere. Sproporzionato.

Scartata come area vera (utile solo come anteprima): demo solo-browser con dati in localStorage.

## Decisioni prese con l'utente

- "Andamento dei post" = **avanzamento della creazione**, non metriche.
- Il cliente può **commentare**, **approvare** e **chiedere modifiche**; l'approvazione è esplicita e blocca
  l'avanzamento.
- Backend: **Supabase**.
- Notifiche email in v1: solo le due elencate negli obiettivi.

## Design (proposte mie, marcate come tali)

### Ruoli
- **staff** (agenzia): vede e gestisce tutto.
- **client**: appartiene a un'azienda cliente (`client`); un'azienda può avere più utenti. *Mia scelta:* così
  titolare e social manager del cliente entrano entrambi.

### Fasi del post (mia proposta)
`brief → in_lavorazione → bozza_pronta → in_revisione → approvato → programmato → pubblicato`

- Lo staff sposta liberamente le fasi, **tranne** che verso `approvato`: quella la può causare solo il cliente.
  *(Mia scelta: lo staff può comunque riportare indietro un post approvato, ad es. se il cliente lo chiede a
  voce; resta in cronologia.)*
- Il cliente agisce solo in `in_revisione`:
  - **Approvo** → `approvato`.
  - **Chiedi modifiche** → commento obbligatorio, il post torna a `in_lavorazione` con un'etichetta
    "Modifiche richieste" finché lo staff non lo rimanda in revisione.
- Ogni cambio di fase e ogni decisione è registrata in una cronologia (chi, cosa, quando) visibile a entrambi.
- Le fasi `brief` e `in_lavorazione` sono visibili al cliente (vede che il lavoro esiste) ma senza anteprima
  finché non c'è una bozza.

### Versioni delle bozze (mia scelta)
Quando lo staff carica una nuova bozza dopo "Chiedi modifiche", si crea una **nuova versione** (v1, v2…): il
cliente vede l'ultima ma può consultare le precedenti, e ogni approvazione/richiesta è legata alla versione.

### Dati (Supabase / Postgres)
- `clients` — azienda cliente (nome, logo opzionale).
- `profiles` — utente (id = auth.users.id, nome, ruolo `staff|client`, `client_id` se client).
- `posts` — `client_id`, titolo, canale (instagram, facebook, linkedin, tiktok, youtube, altro), formato
  (post, carosello, reel, storia, video), data prevista di pubblicazione, fase, flag `changes_requested`.
- `post_versions` — `post_id`, numero, testo/caption, elenco file (percorsi Storage), autore, data.
- `comments` — `post_id`, `version_id` opzionale, autore, testo, data.
- `post_events` — cronologia: `post_id`, attore, tipo (`stage_change|approved|changes_requested|new_version`),
  da/a, data.
- **RLS su tutte le tabelle**: un client legge/scrive solo righe del proprio `client_id`; i client possono
  inserire commenti e le sole azioni approva/chiedi modifiche, eseguite tramite una funzione Postgres
  (`security definer`) che verifica fase = `in_revisione` e appartenenza, aggiorna la fase e scrive l'evento in
  modo atomico. Il client non può fare update diretti su `posts`.
- **Storage**: bucket privato `post-media`, percorsi `client_id/post_id/version/…`; policy speculari alla RLS;
  il frontend usa URL firmati.
- **Realtime**: sottoscrizione a `posts`, `comments`, `post_events` (filtrate dalla RLS).

### Schermate
Raggiungibili su `/area/` (pagina Vite separata, multi-page build; il sito pubblico non carica Supabase).
Link discreto "Area clienti" nel footer e nel menu.

- **Accesso** — email + password, "password dimenticata" (email di reset Supabase). Niente registrazione.
- **Cliente — Panoramica**: colonne per fase (su mobile: lista raggruppata per fase), card con titolo, canale,
  formato, data prevista, badge "Da approvare" e numero commenti. In cima un riepilogo "N post aspettano il
  tuo ok".
- **Cliente — Dettaglio post**: anteprima (immagini/carosello/video + caption) dell'ultima versione, selettore
  versioni, pulsanti **Approvo** / **Chiedi modifiche** (solo in revisione), thread commenti, cronologia.
- **Staff — Clienti**: elenco aziende, crea azienda, invita utente (crea account e invia email di invito).
- **Staff — Post**: stessa vista a colonne ma filtrabile per cliente; crea post; nel dettaglio: carica nuova
  versione (file + caption), cambia fase, rispondi ai commenti, vede "Modifiche richieste".

```
 Rossi Srl · 2 post aspettano il tuo ok                     [Esci]
 ┌ Brief ┬ In lavoraz. ┬ Bozza ┬ In revisione ┬ Approvato ┬ Programmato ┬ Pubbl. ┐
 │ Post4 │ Post3 ⟲     │       │ Post2 💬2 ●  │           │             │ Post1  │
 └───────┴─────────────┴───────┴──────────────┴───────────┴─────────────┴────────┘
```

### Aspetto
Stesso sistema di DESIGN.md (palette ghiaccio, Archivo, hairline, pulsanti pill), senza la scena 3D pesante:
l'area è uno strumento di lavoro, deve essere veloce. Un piccolo monogramma H statico nell'header.
Testi tutti in italiano.

### Configurazione
- Variabili `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (locale `.env.local`, Vercel env); la service key
  non va mai nel frontend.
- Schema, RLS, funzioni e policy Storage in file SQL versionati nel repo (`supabase/migrations/`).
- L'invito utenti dallo staff richiede la service key: una Vercel Function (`/api/invite`) che verifica che il
  chiamante sia staff e poi chiama l'Admin API di Supabase. *(Mia scelta, alternativa: lo staff invita dalla
  dashboard Supabase, zero codice server.)*
- Primo account staff creato a mano dalla dashboard Supabase.
- **Notifiche** (*mia scelta tecnica*): Database Webhook di Supabase su inserimento in `post_events`
  (tipi `stage_change` verso `in_revisione`, `approved`, `changes_requested`) → Vercel Function `/api/notify`
  (verifica un segreto condiviso) → invio con **Resend** (piano gratuito 3.000 email/mese). Email in italiano,
  stile del brand, con link diretto al post. Destinatari: tutti gli utenti del cliente / tutti gli staff.
  Serve un account Resend e la verifica di un dominio mittente; finché manca, la funzione registra l'invio
  nei log senza fallire.

## Vincoli
- Account Resend + dominio mittente verificato per le email.
- Account Supabase da creare (o accesso a uno esistente) prima che l'area funzioni davvero.
- Piano gratuito Supabase: 1 GB storage, 50k utenti attivi; i video pesano → limite upload per file
  (*mia scelta:* 50 MB, formati jpg/png/webp/mp4/mov).
- Il sito resta noindex finché è anteprima; l'area è comunque esclusa dall'indicizzazione.

## Lasciato al builder
- Libreria UI: nessun framework richiesto; vanilla JS + moduli come il resto del progetto è accettabile, o un
  framework leggero se semplifica molto. Coerenza col progetto preferita.
- Dettagli di layout e micro-interazioni entro DESIGN.md.
- Strategia di test (almeno test delle policy RLS: un client non legge dati di un altro).

## Lasciato aperto (v2)
- Altre notifiche (nuovo commento, riepiloghi), preferenze di notifica per utente.
- Scadenza per l'approvazione / promemoria.
