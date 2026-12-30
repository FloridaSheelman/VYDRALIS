# VYDRALIS Foundation

The static website is in `web/`. Connect this repository to Cloudflare Pages, branch `main`, set the build output directory to `web`, and leave the build command empty. Cloudflare will provide the public Pages URL.

Supabase project: `vydralis-data` (`ewqtftvegiaqpytxsceo`, region `us-west-2`). The foundation database schema has been applied and verified. Browser config uses the publishable key, intended for public clients. Never place a service-role or secret key in browser code.

After Pages deploys, set the Supabase Auth Site URL and redirect allowlist to the Pages domain. Email confirmation may be required before sign-in. Google OAuth requires enabling and configuring the Google provider in Supabase Auth first.

Current platform status: landing page and email/password authentication are configured. Private profile, conversations and messages tables are created with row-level security. The Brain/model runtime is not connected; no AI response is simulated. Cloudflare Worker API is a separate deployment and is not live yet.
