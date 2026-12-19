# Hosting getdom.studio on db3 Cloud

The website runs as a db3 Cloud app described by `db3.app.json` at the top of
this repository. Cloud builds it, runs it, gives it a MariaDB database and keeps
that database backed up.

## What `db3.app.json` says

- **Build:** Cloud writes the Dockerfile itself: `npm ci`, then `npm run build`
	(the `build.script`) with `NODE_ENV=production`, then starts the `web`
	process.
- **web process:** `node server.js` on port 3333, checked at `/api/health`.
	Cloud sets `PORT` and `HOST`, which Now reads before `now.config.js`.
- **Database:** MariaDB 12.3. Cloud sets `DB_HOST`, `DB_PORT`, `DB_DATABASE`,
	`DB_USER` and `DB_PASSWORD`; `knexfile.js` reads them. Each release runs
	`npm run db:migrate` before the new version takes traffic.

The site keeps no uploaded files on disk, so it declares no storage disk.

## Secrets

Set these in the environment's **Variables** tab in Cloud, with the values the
current production server uses (see `.env.example` for every name):

- `AUTH_SECRET`, `AUTH_ACCESS_CODE`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, the `STRIPE_*_PAYMENT_LINK_ID`
	values and `STRIPE_LEGACY_PAYMENT_LINK_IDS`, `BILLING_PRICING_PHASE`
- `BILLING_PUBLIC_URL=https://getdom.studio`
- `RESEND_API_KEY`, `LICENCE_EMAIL_FROM`
- `OPENAI_API_KEY`, `THEME_AI_ALLOWED_ORIGINS`, `THEME_AI_PUBLIC_TOKEN`
- `OUTRANK_WEBHOOK_ACCESS_TOKEN`
- `RELEASES_GITHUB_TOKEN` (optional)

`VITE_*` values are read at build time, so they must also be set before the
first build.

## Moving from the old droplet

1. Create the app in Cloud from this repository on a new db3 server and add the
	variables above.
2. Copy the data: `mysqldump --single-transaction getdom_studio` on the old
	droplet, then import the dump into the environment's database from Cloud.
3. Check the site on its db3 address: sign in, a licence checkout in Stripe
	test mode, the theme AI endpoint and the blog.
4. Add `getdom.studio` as the environment's domain in Cloud, then point the
	Stripe and Outrank webhooks at it if their addresses change.
5. Once the site has served from db3 for a few days, delete the old droplet and
	retire the deployment workflow in the previous repository.
