# VYDRALIS LANGUAGE

## Stage 4 — multilingual foundation

The first implementation establishes a deterministic locale runtime for the web client.

### Enabled UI locales
- English (`en`)
- Russian (`ru`)
- Tajik (`tg`)
- Spanish (`es`)
- French (`fr`)
- German (`de`)
- Brazilian Portuguese (`pt`)
- Simplified Chinese (`zh`)
- Turkish (`tr`)
- Indonesian (`id`)
- Japanese (`ja`)
- Korean (`ko`)
- Hindi (`hi`)
- Italian (`it`)
- Dutch (`nl`)
- Arabic (`ar`, right-to-left)
- Hebrew (`he`, right-to-left)

These are the only locales currently backed by complete landing-page and workspace dictionaries. The runtime does not label an untranslated locale as supported.

### Runtime behavior
- Detects the first supported locale in the browser's `navigator.languages` preference list.
- Uses a saved user choice before browser detection.
- Normalizes regional tags such as `ru-RU` and `tg-TJ` to their base locale.
- Falls back to English for unsupported or malformed locale tags.
- Sets both `<html lang>` and `<html dir>`.
- Persists explicit selection in `localStorage` and the authenticated user profile.
- Passes the saved profile locale to the private Brain runtime as a response-language hint.
- Emits `vydralis:language-change` with the resolved locale and direction.
- Exposes `Intl`-based date, number, currency, and relative-time formatters. Formatting accepts any valid BCP 47 locale supported by the browser runtime (for example `es-ES`, `ar-EG`, `zh-CN`, and `hi-IN`), even when the UI translation pack is not enabled.

### Current limits
- The landing page, authentication modal, workspace navigation, module descriptions, memory form and archive actions, profile form, memory states and Brain availability notices now have complete English, Russian, Tajik, Spanish, French, German, Portuguese, Simplified Chinese, Turkish, Indonesian, Japanese, Korean, Hindi, Italian and Dutch UI dictionaries. Common Brain quota, runtime availability, timeout, session, memory-consent and database errors are localized; some less common detailed API errors and generated conversation labels remain English.
- Arabic and Hebrew have right-to-left dictionaries and layout rules. Other RTL locales remain unavailable until their dictionaries and layout checks exist.
- No automatic machine translation is used; this avoids silently displaying unreliable translations.
- The UI translation target of 100+ languages is a roadmap goal, not a current capability. Locale-aware number/date formatting is broader because it delegates to the browser Intl implementation.

### Next implementation work
1. Move all user-visible strings into locale dictionaries.
2. Translate workspace, authentication, profile, memory and error states.
3. Add plural rules and integrate locale-aware date, number, currency and relative-time formatters throughout all workspace screens.
4. Add reviewed translations for additional languages, including RTL layout tests.
5. Add synchronization and conflict handling for locale changes across multiple signed-in devices.
