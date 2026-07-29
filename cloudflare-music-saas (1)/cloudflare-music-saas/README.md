# Sonora — AI music SaaS (Cloudflare stack, dashboard-only setup)

Describe a song → get a finished track. Runs entirely on Cloudflare:
Workers (backend), D1 (database), better-auth (accounts). This version is
set up to deploy using only the Cloudflare and GitHub **websites** — no
command line required.

## Architecture

```
Cloudflare Worker (Hono)
  ├── /api/auth/*        → better-auth (signup, login, sessions)
  ├── /api/generate       → calls MusicAPI.ai, tracks credits in D1
  ├── /api/checkout       → creates a Lemon Squeezy checkout link
  ├── /api/webhooks/*     → MusicAPI + Lemon Squeezy notify us here
  └── everything else     → served as static files from /public
D1 (SQLite)                → accounts + generations, set up via the D1 web console
```

## The setup path (all done in browsers, no terminal)

### 1. Put the code on GitHub
- Create a free account at github.com if you don't have one.
- Create a new repository (any name, e.g. `sonora`).
- On the repo page, click **Add file → Upload files**, then drag the
  entire `cloudflare-music-saas` folder (all of it) into the browser window.
  Commit the upload.

### 2. Create the D1 database
- In the Cloudflare dashboard: **Workers & Pages → D1 → Create database**.
  Name it `sonora-db`.
- Once created, open it and go to its **Console** tab — this is a text box
  where you can run SQL directly in the browser.
- Open `migrations/schema.sql` from your GitHub repo, copy its entire
  contents, paste into the D1 console, and run it. This creates every table
  the app needs in one go.
- On the database's Settings page, copy its **Database ID** — you'll need
  it next.

### 3. Point the code at your database
- Back in your GitHub repo, open `wrangler.jsonc`, click the pencil/edit
  icon, and replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with the Database ID
  you just copied. Commit the change directly on the `main` branch.

### 4. Connect Cloudflare to that GitHub repo
- Cloudflare dashboard: **Workers & Pages → Create → Import a repository**
  (sometimes labeled "Connect to Git").
- Authorize Cloudflare to access your GitHub account, then pick the repo
  you created in step 1.
- Cloudflare reads `wrangler.jsonc` automatically and knows this is a
  Worker with a D1 binding and static assets — accept the defaults it
  suggests and deploy.
- Every time you (or I) push a change to this GitHub repo afterward,
  Cloudflare rebuilds and redeploys automatically.

### 5. Add your secrets
- On your Worker's page in the Cloudflare dashboard: **Settings →
  Variables and Secrets → Add**.
- Add each of these as a **Secret** (not a plain variable, so it's
  encrypted): `BETTER_AUTH_SECRET` (any random 32+ character string you make
  up), `MUSICAPI_KEY`, `MUSICAPI_WEBHOOK_SECRET` (another random string you
  make up), `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`,
  `LEMONSQUEEZY_WEBHOOK_SECRET`, `LEMONSQUEEZY_VARIANT_CREATOR`,
  `LEMONSQUEEZY_VARIANT_PRO`.
- Redeploy after adding secrets (the dashboard will prompt you, or push any
  small change to GitHub to trigger a rebuild).

### 6. Set your real site URL
- Cloudflare gives you a URL like `sonora.yourname.workers.dev` once
  deployed — find it on the Worker's overview page.
- Edit `wrangler.jsonc` on GitHub again, change `SITE_URL` under `"vars"`
  to that real URL, commit — this triggers an automatic redeploy.
- Add that same URL (plus `/api/webhooks/lemonsqueezy`) as the webhook
  endpoint in your Lemon Squeezy dashboard.

## What's built

- **Auth** — email/password signup & login via better-auth, session cookies
- **Generation flow** — dashboard form → `/api/generate` → MusicAPI →
  webhook → song appears once ready (dashboard polls every 6s)
- **Credits** — stored directly on the user record, decremented per
  generation
- **Subscriptions** — pricing page → Lemon Squeezy hosted checkout →
  webhook updates the user's tier and credits automatically

## Honest gaps / next steps

- **No monthly credit reset job.** A Cloudflare Cron Trigger (set up from
  the dashboard, Workers → Triggers → Cron) is the natural fit for
  resetting everyone's credits on their billing date.
- **Password reset / email verification** aren't wired up yet.
- **No admin/usage dashboard** to track signups, revenue, or MusicAPI
  spend vs. Lemon Squeezy revenue.
- **Terms of Service / Privacy Policy / Refund Policy pages** aren't
  written — needed for Lemon Squeezy's approval before live payments.
- **Content moderation** for generation prompts isn't handled.
- **Realtime updates** — dashboard polls every 6 seconds rather than
  pushing updates instantly.

## If you ever want the command-line path instead

Everything here also works with `wrangler` locally (`npm install`, then
`wrangler dev` / `wrangler deploy`), which is faster once you're comfortable
with a terminal — the dashboard path above just avoids needing one at all
for now.
