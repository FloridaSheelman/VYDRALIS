# VYDRALIS

A multilingual AI platform foundation, developed in stages.

## Repository layout

- `web/` — static mobile-first web experience for Cloudflare Pages.
- `src/index.ts` — Cloudflare Worker API foundation.
- `supabase/schema.sql` — PostgreSQL schema and row-level security policies.

## Current foundation

- Supabase Auth email/password integration.
- Per-user profile and conversation storage.
- Row-level security for private user data.
- Cloudflare Worker health and authenticated profile endpoints.
- Responsive English/Russian/Tajik landing page.

The Brain/model runtime is not connected. The product does not fabricate AI responses.

## Deploy the website

See [web/README.md](web/README.md). Cloudflare Pages settings: production branch `main`, build output directory `web`, no build command required.

## Deploy the Worker API

The Worker is configured in `wrangler.toml`. Configure these values in Cloudflare Worker settings; do not commit secrets:

- `SUPABASE_URL` — Supabase project URL.
- `SUPABASE_ANON_KEY` — Supabase publishable/anon key.
- `PUBLIC_SITE_URL` — exact deployed Pages origin, e.g. `https://<project>.pages.dev`.

The API currently exposes `GET /health` and authenticated `GET /api/me`. Its CORS policy only allows the exact configured site origin.

## Security

Never commit service-role keys, database passwords, JWT secrets, or other server secrets. Browser code may contain only the Supabase publishable key; database RLS is the access-control boundary.
