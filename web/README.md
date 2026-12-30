# VYDRALIS — Foundation

## Cloudflare Pages deployment

This is a static HTML/CSS/JavaScript site in `web/`.

- Repository: `FloridaSheelman/VYDRALIS`
- Production branch: `main`
- Root directory: `/` (repository root)
- Build command: leave empty (or use `exit 0`)
- Build output directory: `web`
- Framework preset: `None`

Connect the repository in Cloudflare Pages. The first successful deployment creates a `*.pages.dev` address; subsequent pushes to `main` deploy automatically.

## Supabase

Project: `vydralis-data` (`ewqtftvegiaqpytxsceo`, region `us-west-2`).

The deployed database has private profile, conversation and message tables protected by RLS. Browser configuration in `config.js` contains only the public publishable key. Never put a Supabase service-role or secret key in browser code.

After Pages deployment, set the Supabase Auth Site URL and redirect allowlist to the actual Pages domain. Email confirmation may be required before sign-in. Google OAuth is not enabled until its provider credentials are configured in Supabase Auth.

## Current implemented scope

- Responsive landing page with English, Russian and Tajik interface strings.
- Email/password registration and sign-in.
- Authenticated workspace, profile and preferred-language setting.
- Private conversation and user-message persistence.
- Database policies prevent users from reading or writing another user's data. Browser clients can only insert user-role messages into their own conversations.
- Basic static-site security headers and brand favicon.

## Not implemented yet

VYDRALIS Brain/model inference, generated assistant replies, voice, vision, agent execution and model training are not connected. The interface does not fake AI output. The Cloudflare Worker API is separate and has not been deployed.
