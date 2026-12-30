# VYDRALIS — Cloudflare Worker deployment

The API and static frontend are deployed together as a Cloudflare Worker with Static Assets. Configuration lives in `wrangler.toml`:

- Worker entry point: `src/index.ts`
- Static assets directory: `web/`
- Worker name: `vydralis`
- Public Supabase URL and publishable key are defined as non-secret Worker vars.
- `web/config.js` points the browser to the deployed Worker URL.

## Manual GitHub Actions deployment

The repository includes `.github/workflows/deploy-cloudflare.yml`. It is intentionally manual so ordinary code commits do not deploy unreviewed changes.

1. In GitHub, open **Settings → Secrets and variables → Actions** for this repository.
2. Add:
   - `CLOUDFLARE_API_TOKEN`: an API token with permission to edit Workers Scripts for the target account.
   - `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.
3. Open **Actions → Deploy Cloudflare Worker → Run workflow**.
4. The workflow runs TypeScript, frontend, Brain gateway, database-schema and Python runtime tests before deployment. Wait for it to complete, then open the deployed `workers.dev` URL and check `/api/brain/status`.

## Worker secrets

Set these server-side secrets in the Cloudflare Worker settings. Never add them to GitHub source files or `web/config.js`.

- `SUPABASE_SERVICE_ROLE_KEY`: needed for server-side assistant history and pending memory-suggestion persistence.
- `BRAIN_RUNTIME_URL`: HTTPS URL of the private inference runtime, normally exposed through an authenticated Cloudflare Tunnel.
- `BRAIN_RUNTIME_TOKEN`: the shared random token protecting the private runtime.

The public `SUPABASE_URL`, `SUPABASE_ANON_KEY` and exact `PUBLIC_SITE_URL` are already configured as Worker vars in `wrangler.toml`. The browser may use the publishable key; it must never receive the service-role key.

## Private inference runtime

Follow `runtime/README.md` and, if needed, `runtime/DEPLOY_OCI.md` to host the local llama.cpp model runtime. Cloudflare Workers and Supabase do not host the model weights. Until the runtime is deployed and a real model generation passes verification, VYDRALIS must not claim that AI responses are available.

## Database

For a fresh project, apply `supabase/schema.sql` in the Supabase SQL Editor. For an existing project, apply only unapplied files in `supabase/migrations/` in timestamp order. Do not blindly replay already-applied migrations.

## Deployment status

A GitHub commit or successful CI run is not proof of a production deployment. Confirm the manual deployment workflow succeeds and check the live Worker before treating the latest source as published.
