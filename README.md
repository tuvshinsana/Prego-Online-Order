# Prego Ordering

Simple Express + SQLite app for placing and managing Prego orders.

## Quick start (local)
- Install deps: `npm install`
- Run dev with hot reload: `npm run dev`
- Run prod mode: `NODE_ENV=production SESSION_SECRET=change-me npm start`
- Default app runs on `http://0.0.0.0:3000`

## Environment variables
- `PORT` (default: 3000) – port to listen on.
- `HOST` (default: 0.0.0.0) – bind address.
- `SESSION_SECRET` (default: prego-session-secret) – change in production.
- `CORS_ORIGIN` (optional) – allow only this origin (leave empty for same-origin/default).
- `UNPAID_EXPIRY_MINUTES` (default: 10) – pending order expiration.
- `UNPAID_EXPIRY_HOURS` (optional legacy fallback) – converted to minutes if `UNPAID_EXPIRY_MINUTES` is not set.
- `SQLITE_PATH` or `SQLITE_FILENAME` (defaults to `db/prego.sqlite`) – where to store the SQLite DB.
- `NODE_ENV=production` – enables secure cookies and proxy trust.

## Deployment notes
- Run `npm ci` on the server, then `npm start` (or use a process manager like pm2/systemd).
- Ensure the SQLite path is on persistent storage; the app auto-creates schema and seeds defaults if empty.
- Set a strong `SESSION_SECRET` and your `CORS_ORIGIN` if you serve the UI from a different domain.
- If behind a reverse proxy/HTTPS terminator, keep `NODE_ENV=production` so session cookies use `secure` and `trust proxy` is enabled.
- Serve `public/` statics directly via the app or offload to your proxy/CDN as needed.
