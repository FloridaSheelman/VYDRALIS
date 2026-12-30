# VYDRALIS — Web frontend

The static HTML/CSS/JavaScript frontend is in this directory and is served by the Cloudflare Worker through the Assets binding.

## Deployment

- Repository: `FloridaSheelman/VYDRALIS`
- Production branch: `main`
- Cloudflare project: `vydralis`
- Deploy command: `npx wrangler deploy`
- Assets directory: `web`
- Live URL: `https://vydralis.yatimovumar516-cc1.workers.dev`

A push to `main` triggers the connected Cloudflare deployment workflow.

## Supabase

Project: `vydralis-data` (`ewqtftvegiaqpytxsceo`, region `us-west-2`).

The database contains private profile, conversation and message tables protected by RLS. Browser configuration in `config.js` contains only the public publishable key. Never put a Supabase service-role or secret key in browser code.

Configure the Supabase Auth Site URL and redirect allowlist to the live Worker origin. Email confirmation may be required before sign-in. Google OAuth is not enabled until its provider credentials are configured in Supabase Auth.

## Implemented

- Responsive landing page with English, Russian and Tajik interface strings.
- Email/password registration and sign-in.
- Authenticated workspace, profile and preferred-language setting.
- Private conversation and user-message persistence.
- Database policies prevent users from reading or writing another user's data. Browser clients can only insert user-role messages into their own conversations.
- Basic static-site security headers and brand favicon.

## Not implemented

VYDRALIS Brain/model inference, generated assistant replies, voice, vision, agent execution and model training are not connected. The interface does not simulate AI output.
