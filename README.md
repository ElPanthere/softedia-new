# Softedia — Template Full‑Stack (Express + SQLite + React/Vite)

Back‑end **sécurisé** (login côté serveur, cookies HttpOnly) + front React minimal **branché sur l’API**.  
Pensé pour remplacer ton front actuel **sans exposer le mot de passe** dans le code client.

## TL;DR (local)

```bash
git clone <TON_REPO>.git softedia
cd softedia
npm i
cp server/.env.example server/.env
# édite server/.env (SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, CORS_ORIGIN)
npm run dev
```
- API: `http://localhost:8080`
- Front: `http://localhost:5173`

> Au premier démarrage, l’API créé un **compte admin** depuis `server/.env` si la base est vide.

## Déploiement rapide (Render)

1. Push ce repo sur GitHub.
2. Sur https://render.com → “New” → “Web Service” → sélectionner ce repo.
3. Root: `server/` — Build: `npm i` — Start: `node src/index.js` — Node 18+.
4. Variables d’env (Render) : `SESSION_SECRET`, `DB_FILE=./data.sqlite`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN=https://ton-front`.

## Secret Admin (front)
- **Raccourci** : `Ctrl/Cmd + Alt + S` → ouvre la modale de connexion (côté serveur).
- **Logo** : 5 clics rapides sur le logo (≤3s) → idem.
- Après connexion réussie, les actions Admin (Ajouter/Modifier/Supprimer, Import/Export) apparaissent.
- **Aucun mot de passe** dans le code client.

## Import/Export .xlsx
En mode admin (front), tu peux **Exporter** toutes les données (`/api/export.xlsx`) ou **Importer** un fichier conforme (`Pages`, `Categories`, `Resources`).

---

### Structure
```
softedia/
├─ server/              # API Express sécurisée (SQLite)
│  ├─ src/
│  │  ├─ index.js       # boot + routes
│  │  ├─ db.js          # SQLite & migrations
│  │  ├─ auth.js        # sessions, rate-limit, guards
│  │  ├─ xlsx.js        # import/export .xlsx
│  │  └─ validate.js    # schémas Zod
│  ├─ package.json
│  ├─ .env.example
│  └─ README.md
└─ client/              # Démo React/Vite branchée sur l’API
   ├─ src/
   │  ├─ App.jsx
   │  ├─ api.js
   │  ├─ main.jsx
   │  └─ styles.css
   ├─ index.html
   ├─ package.json
   ├─ vite.config.js
   └─ .env.development
```

### Notes
- Cookies **HttpOnly**, SameSite=Lax, **Secure en prod**.
- Routes admin protégées par session serveur (`requireAdmin`).
- CORS verrouillé avec `CORS_ORIGIN` (mets l’URL de ton front).
- SQLite **WAL** + **foreign keys** activées (cascade).
