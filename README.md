# ium

Frontend HTML/CSS/TypeScript con **Vite**, backend **Express** in TypeScript.

## Struttura

```
client/            # frontend (root di Vite)
  index.html
  src/main.ts
  src/api.ts
  src/style.css
server/            # backend Express
  index.ts
  routes.ts
vite.config.ts     # proxy /api -> http://localhost:3000 in sviluppo
tsconfig.json          # TS per il client
tsconfig.server.json   # TS per il server (output in dist/server)
```

## Comandi

```bash
npm install
npm run dev        # Vite su :5173 + Express su :3000 (watch)
npm run build      # build client (dist/client) + server (dist/server)
npm start          # avvia Express in produzione, serve anche il frontend
npm run typecheck
```
