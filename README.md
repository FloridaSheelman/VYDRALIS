# VYDRALIS

Global multilingual AI platform foundation.

## Repository layout
- `web/` — responsive landing page and Supabase Auth starter.
- `src/index.ts` — Cloudflare Worker API foundation.
- `supabase/schema.sql` — initial PostgreSQL schema and row-level security.
- `CLOUDFLARE_DEPLOY.md` — deployment and configuration instructions.

## Current status
The website foundation and account UI are implemented. Authentication becomes active after configuring `web/config.js` with a Supabase project URL and publishable/anon key, then applying `supabase/schema.sql`.

AI modules are roadmap items and are not yet connected to a model runtime. No generated assistant responses are simulated.

## Preview deployment
Connect this repository to Cloudflare Pages:
- Production branch: `main`
- Framework preset: `None`
- Build command: `exit 0`
- Build output directory: `web`

See [CLOUDFLARE_DEPLOY.md](./CLOUDFLARE_DEPLOY.md) for the full setup.
