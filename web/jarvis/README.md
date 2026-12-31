# VYDRALIS JARVIS — Mobile PWA

Installable mobile-first assistant interface served by the existing VYDRALIS Cloudflare Worker.

## Open
- Production path: `https://vydralis.yatimovumar516-cc1.workers.dev/jarvis/`
- Source: `web/jarvis/`

## Features
- Supabase email/password sign-up and sign-in using the existing VYDRALIS project configuration.
- User-owned conversations and message history through the existing RLS-protected Supabase tables.
- Private assistant requests through `POST /api/brain/chat`; the app does not silently switch to an external AI provider.
- Voice dictation and speech playback through browser speech APIs where supported.
- Installable PWA manifest, app icon, safe-area-aware mobile layout and offline static-shell cache.

## Install on Android
Open the production path in Chrome, open the ⋮ menu, then choose **Install app** or **Add to Home screen**.

## Requirements and honest limitations
- The Cloudflare Worker must be deployed with the existing Supabase variables.
- The private VYDRALIS inference runtime must be configured and pass `GET /api/brain/status`. Until then, authentication and chat history may work, but generated AI replies are unavailable by design.
- Voice recognition and synthesis depend on browser/device support and may require an internet connection.
- Offline mode caches only the application shell. Authentication, database access and inference require network access.

No service-role key, private token or database secret belongs in this directory.
