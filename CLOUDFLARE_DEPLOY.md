# VYDRALIS — Cloudflare Pages preview

The static frontend lives in `web/`. Deploy it with Cloudflare Pages using the GitHub repository `FloridaSheelman/VYDRALIS`.

## Pages settings
- Production branch: `main`
- Framework preset: `None`
- Build command: leave empty
- Build output directory: `web`
- Root directory: leave empty

## Supabase browser configuration
Before enabling registration, edit `web/config.js`:
- `SUPABASE_URL`: your Supabase project URL
- `SUPABASE_ANON_KEY`: the project's publishable key (or legacy anon key)
- `API_URL`: the deployed VYDRALIS Worker URL

Only the publishable/anon key belongs in browser code. Never expose the service_role/secret key.

## Database
Apply `supabase/schema.sql` in the Supabase SQL Editor. It creates user profiles, conversations and messages with row-level security.

## Current scope
This release is a landing page and account-registration/sign-in foundation. The AI modules are roadmap items, not active model services. No assistant replies are simulated.
