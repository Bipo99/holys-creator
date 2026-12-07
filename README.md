# Holys Creator — sito vetrina

Sito one-page per l'agenzia di marketing Holys Creator. Vite + three.js, JavaScript vanilla.

## Avvio

```bash
npm install
npm run dev      # http://localhost:5195
npm run build    # output in dist/
```

## Struttura

- `index.html` — markup e contenuti (italiano)
- `src/style.css` — stile, token colore e tipografia
- `src/main.js` — interazioni: scelta giorno call, manifesto, capitoli servizi, tab "Per chi", copertine demo, modulo contatti
- `src/scene.js` — scena WebGL: H di vetro (transmission + dispersion), scritta 3D, compagni per capitolo
- `DESIGN.md` / `.impeccable/design.json` — sistema visivo documentato
- `PRODUCT.md` — contesto prodotto

## Da fare

- Collegare il modulo contatti a un servizio di invio (vedi commento in `src/main.js`, form `#contact-form`)
- Sostituire contenuti dimostrativi: case study (sezione Lavori), email, telefono, città, social
- Copertine Lavori in stile vetro/ghiaccio
- Deploy (es. Vercel)
