# ChefAI

Prototipo mobile-first: inserisci gli ingredienti che hai, ricevi ricette compatibili,
valuti cosa manca e segui la preparazione passo-passo.

Flusso: **Ingredienti → Ricette → Dettaglio → Modalità cucina → Fatto**

- Foto: scatti il frigo/la dispensa oppure lo scontrino della spesa; l'AI riconosce gli ingredienti
  (anche le righe abbreviate degli scontrini italiani) e tu confermi quali aggiungere alla dispensa
- Ingredienti: ricerca con suggerimenti (anche sinonimi: "spaghetti" → Pasta), aggiunta rapida, preferenze (dieta, tempo, dispensa base)
- Ricette: ordinate per fattibilità, con gli ingredienti che mancano; scheda "Pronte" e filtri attivi sempre visibili
- Dettaglio: ingredienti spuntati/mancanti (tocca per correggere), porzioni scalabili, passi
- Cucina: un passo per schermata, swipe, timer integrato con suono/vibrazione (visibile da ogni passo), schermo sempre acceso,
  ripresa dal passo lasciato
- Aiuto e recupero: pannello "Come funziona", "Annulla" dopo ogni cancellazione, conferma prima di fermare un timer

Frontend HTML/CSS/TypeScript con **Vite**, backend **Express** in TypeScript.
Catalogo di ingredienti e ricette in `server/data.ts`, matching in `server/routes.ts`.

## Struttura

```
client/            # frontend (root di Vite)
  index.html
  src/main.ts
  src/api.ts
  src/style.css
server/            # backend Express
  index.ts
  routes.ts        # API: /api/ingredients, /api/recipes/:id, POST /api/recipes/match
  data.ts          # catalogo ingredienti e ricette
  scan.ts          # riconoscimento ingredienti da foto/scontrino (OpenRouter)
vite.config.ts     # proxy /api -> http://localhost:3000 in sviluppo
tsconfig.json          # TS per il client
tsconfig.server.json   # TS per il server (output in dist/server)
```

## Riconoscimento foto (OpenRouter)

`POST /api/scan` (`server/scan.ts`) invia la foto a un modello con visione tramite OpenRouter
(default `anthropic/claude-opus-5.5`, cambiabile con `OPENROUTER_MODEL`) e riceve JSON validato con zod.
Crea un file `.env` nella cartella del progetto con la riga `OPENROUTER_API_KEY=la-tua-chiave` (il file è ignorato da git).
Senza chiave l'app funziona lo stesso, ma la scansione mostra un messaggio di errore.

## Consegna d'esame

`Consegna ChefAI/` contiene relazione, raccolta dei requisiti, prototipi e materiale per i test di usabilità.
Si parte da `Consegna ChefAI/LEGGIMI - Cosa completare.md`.

## Comandi

```bash
npm install
npm run dev        # Vite su :5173 + Express su :3000 (watch)
npm run build      # build client (dist/client) + server (dist/server)
npm start          # avvia Express in produzione, serve anche il frontend
npm run typecheck
```
