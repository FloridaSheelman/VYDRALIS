import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
const studio = await readFile(new URL("../web/studio.js", import.meta.url), "utf8");
const html = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const styles = await readFile(new URL("../web/styles.css", import.meta.url), "utf8");
const config = await readFile(new URL("../web/config.js", import.meta.url), "utf8");
const worker = await readFile(new URL("../src/index.ts", import.meta.url), "utf8");
const jarvis = await readFile(new URL("../web/jarvis/app.js", import.meta.url), "utf8");
const jarvisHtml = await readFile(new URL("../web/jarvis/index.html", import.meta.url), "utf8");
const jarvisManifest = JSON.parse(await readFile(new URL("../web/jarvis/manifest.webmanifest", import.meta.url), "utf8"));
const jarvisWorker = await readFile(new URL("../web/jarvis/sw.js", import.meta.url), "utf8");
new vm.Script(jarvis);
new vm.Script(jarvisWorker);
assert.ok(jarvisHtml.includes("../config.js"), "JARVIS must use the existing public VYDRALIS config");
assert.ok(jarvisHtml.includes("./manifest.webmanifest"), "JARVIS must load its installable PWA manifest");
assert.equal(jarvisManifest.start_url, "/jarvis/", "JARVIS PWA must open at its own route");
assert.equal(jarvisManifest.display, "standalone", "JARVIS PWA must install as a standalone app");
assert.match(jarvis, /\/api\/brain\/chat/, "JARVIS must use the private VYDRALIS Brain gateway");
assert.match(jarvis, /\/rest\/v1\/conversations/, "JARVIS must use account-owned conversation storage");
assert.match(jarvis, /SpeechRecognition/, "JARVIS must include browser speech input");
assert.match(jarvis, /speechSynthesis/, "JARVIS must include speech playback");

const helper = app.split("\n", 1)[0];
assert.ok(helper.startsWith("window.escapeHtml"), "Global escapeHtml helper must be the first frontend statement");
assert.ok(helper.includes("function(value)"), "Global escapeHtml helper must be a function");

const sandbox = { window: {} };
vm.runInNewContext(helper, sandbox);
const escapeHtml = sandbox.window.escapeHtml;

assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
assert.equal(escapeHtml("Tom & Jerry"), "Tom &amp; Jerry");
assert.equal(escapeHtml("'quoted'"), "&#39;quoted&#39;");
assert.equal(escapeHtml(null), "");

const configTag = html.indexOf('<script src="./config.js"></script>');
const appTag = html.indexOf('<script defer src="./app.js');
assert.ok(configTag >= 0 && appTag > configTag, "Runtime config must load before app.js");
assert.ok(html.includes("./studio.js"), "Creator studios must load after the main workspace script");
assert.ok(html.indexOf("./studio.js") > appTag, "Creator studios must initialize after the workspace script");
new vm.Script(studio);
assert.match(studio, /captureStream/, "Video studio must render a browser video stream");
assert.match(studio, /MediaRecorder/, "Video studio must export a recorded video");
assert.match(studio, /siteDownload/, "Website studio must provide an HTML download");
assert.match(studio, /sandbox=\"\"/, "Website preview must run in a sandboxed iframe");
assert.match(studio, /VYDRALIS CREATOR/i, "Creator studio source must be present");
const executableConfig = config.replace(/^\s*\/\/.*$/gm, "");
assert.ok(
  !/^\s*(?:SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|SUPABASE_DB_PASSWORD|JWT_SECRET)\s*:/im.test(executableConfig),
  "Private Supabase credentials must never be assigned in browser config"
);
assert.match(executableConfig, /SUPABASE_ANON_KEY:\s*["']sb_publishable_/,
  "Browser config must use a Supabase publishable key");

assert.match(app, /wsMemoryShowInactive/, "Memory workspace must expose archived-memory visibility");
assert.match(app, /user_memory_settings/, "Memory suggestion consent must persist per user");
assert.match(worker, /search_user_memories/, "Brain gateway must use RLS-scoped memory retrieval");
assert.match(worker, /existingMemoryKeys/, "Brain must avoid suggesting memories already saved or archived");
assert.match(worker, /pendingMemoryKeys/, "Brain must avoid duplicate pending suggestions");
assert.match(app, /wsMemorySuggestions/, "Memory workspace must expose the opt-in control");
assert.match(app, /auto_suggestions_enabled/, "Memory suggestion consent must be explicitly stored");
assert.match(app, /user_memory_suggestions/, "Workspace must load user memory suggestions");
assert.match(app, /approve_user_memory_suggestion/, "Memory approval must use the atomic database RPC");
assert.match(app, /memorySuggestionsPending/, "Assistant replies must notify users of pending memory suggestions");
assert.match(app, /data-suggestion-dismiss/, "User must be able to dismiss memory suggestions");
assert.match(app, /data-memory-toggle/, "Memory workspace must support archive and restore actions");
assert.match(app, /Show archived/, "Archived-memory filter must be present in the workspace markup");

const workspaceI18n = await readFile(new URL("../web/workspace-i18n.js", import.meta.url), "utf8");
assert.ok(html.includes("./workspace-i18n.js"), "Workspace localization must load before app.js");
assert.match(app, /VYDRALIS_WORKSPACE_I18N/, "App must call the workspace localization runtime");
assert.match(app, /get\(signup\?"authSignupTitle":"authLoginTitle",language\?\.value\)/, "Authentication mode titles and subtitles must use the active locale");
assert.match(app, /get\(name,language\.value\)/, "Workspace pane titles must use the active locale");
assert.match(app, /formatDate\(m\.created_at/, "Conversation timestamps must use the locale formatter");
assert.ok(["<option value=\"es\">Español</option>","<option value=\"fr\">Français</option>","<option value=\"de\">Deutsch</option>","<option value=\"pt\">Português (Brasil)</option>","<option value=\"zh\">简体中文</option>","<option value=\"tr\">Türkçe</option>","<option value=\"id\">Bahasa Indonesia</option>","<option value=\"ja\">日本語</option>","<option value=\"ko\">한국어</option>","<option value=\"hi\">हिन्दी</option>","<option value=\"it\">Italiano</option>","<option value=\"nl\">Nederlands</option>","<option value=\"ar\">العربية</option>","<option value=\"he\">עברית</option>"].every(option => app.includes(option)) && !app.includes('<option value="xx">'), "Profile must offer only translated locales");
for (const locale of ["en", "ru", "tg"]) assert.match(workspaceI18n, new RegExp(locale + ":\\{"), `Workspace translations must include ${locale}`);
assert.ok(["es", "fr", "de", "pt", "zh", "tr", "id", "ja", "ko", "hi", "it", "nl", "ar", "he"].every(locale => workspaceI18n.includes('"' + locale + '":{')), "All added workspace locale dictionaries must be present");
assert.match(workspaceI18n, /memoryTitle/, "Workspace memory controls must be localized");
assert.match(workspaceI18n, /memorySuggestionPending/, "Pending suggestion notice must be localized");
assert.match(workspaceI18n, /memorySuggestionsNote/, "Memory consent explanation must be localized");
assert.match(workspaceI18n, /suggestionApproved/, "Memory suggestion review states must be localized");
assert.match(workspaceI18n, /translateError/, "Common API errors must pass through the locale translator");
const i18nSandbox = { window: {} };
vm.runInNewContext(workspaceI18n, i18nSandbox);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "ru"), /Лимит запросов к Brain/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Could not verify memory suggestion consent", "tg"), /Розигӣ барои хотира/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "es"), /Se alcanzó el límite/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "fr"), /limite de requêtes/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "de"), /Anfrage-Limit/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "pt"), /limite de solicitações/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "zh"), /请求次数已达上限/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "tr"), /istek sınırına/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "id"), /Batas permintaan/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "ja"), /Brainのリクエスト上限/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "ko"), /Brain 요청 한도/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "hi"), /Brain अनुरोध सीमा/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "it"), /limite di richieste Brain/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "nl"), /aanvraaglimiet van Brain/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "ar"), /حد طلبات Brain/);
assert.match(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.translateError("Brain request limit reached. Try again in one minute.", "he"), /מגבלת הבקשות של Brain/);
for (const locale of ["ru", "tg", "es", "fr", "de", "pt", "zh", "tr", "id", "ja", "ko", "hi", "it", "nl", "ar", "he"]) {
  const missingKeys = Object.keys(i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.messages.en)
    .filter(key => typeof i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.messages[locale][key] !== "string"
      || !i18nSandbox.window.VYDRALIS_WORKSPACE_I18N.messages[locale][key].trim());
  assert.deepEqual(missingKeys, [], `Workspace locale ${locale} must not have missing translation keys`);
}
assert.match(workspaceI18n, /composerPlaceholder/, "Workspace composer must be localized");
assert.match(workspaceI18n, /authSignupTitle/, "Authentication modal titles must be localized");
assert.match(workspaceI18n, /memoryArchived/, "Memory state messages must be localized");
assert.match(workspaceI18n, /brainUnhealthy/, "Unhealthy Brain state must be localized");
assert.match(app, /status\.runtimeHealthy/, "Brain notice must distinguish configured from healthy runtime");
assert.match(app, /preferred_language/, "Brain gateway must forward the saved user locale");
const landingStart = app.indexOf("const dict = ");
const landingEnd = app.indexOf(";\n  let mode", landingStart);
assert.ok(landingStart >= 0 && landingEnd > landingStart, "Landing locale dictionary must be present");
const landingDict = vm.runInNewContext("(" + app.slice(landingStart + "const dict = ".length, landingEnd) + ")");
for (const locale of ["ru", "tg", "es", "fr", "de", "pt", "zh", "tr", "id", "ja", "ko", "hi", "it", "nl", "ar", "he"]) {
  const missingLandingKeys = Object.keys(landingDict.en).filter(key => !landingDict[locale]?.[key]);
  assert.deepEqual(missingLandingKeys, [], `Landing locale ${locale} must not have missing translation keys`);
}
assert.match(workspaceI18n, /restore:/, "Memory archive actions must be localized");

const languageRuntime = await readFile(new URL("../web/language-runtime.js", import.meta.url), "utf8");
assert.ok(html.includes("./language-runtime.js"), "Language runtime must load before the app");
assert.match(app, /VYDRALIS_LANGUAGE/, "App must use the shared language runtime");
assert.match(languageRuntime, /navigator\.languages/, "Language runtime must detect browser language preferences");
assert.match(languageRuntime, /documentElement\.dir/, "Language runtime must set document text direction");
assert.match(styles, /html\[dir="rtl"\] \.workspace-layer/, "Workspace must provide RTL layout rules");
assert.match(styles, /html\[dir="rtl"\] \.topbar/, "Landing page must provide RTL layout rules");
assert.match(languageRuntime, /localStorage\.setItem\("vydralis_lang"/, "Language choice must persist");
assert.match(languageRuntime, /en:.*ru:.*tg:/s, "Initial supported locales must include English, Russian and Tajik");
assert.match(languageRuntime, /formatDate/, "Locale runtime must expose date formatting");
assert.match(languageRuntime, /formatNumber/, "Locale runtime must expose number formatting");
assert.match(languageRuntime, /formatCurrency/, "Locale runtime must expose currency formatting");
assert.match(languageRuntime, /formatRelativeTime/, "Locale runtime must expose relative-time formatting");
const localeSandbox = {
  window: { dispatchEvent() {} },
  document: { documentElement: { lang: "en", dir: "ltr" } },
  localStorage: { getItem: () => "ru", setItem() {} },
  navigator: { languages: ["ru-RU"], language: "ru-RU" },
  CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
  Intl, Date, Number, Set
};
vm.runInNewContext(languageRuntime, localeSandbox);
const localeApi = localeSandbox.window.VYDRALIS_LANGUAGE;
assert.equal(localeApi.normalize("tg-TJ"), "tg");
assert.equal(localeApi.normalize("es-MX"), "es");
assert.equal(localeApi.normalize("fr-CA"), "fr");
assert.equal(localeApi.normalize("de-DE"), "de");
assert.equal(localeApi.normalize("pt-BR"), "pt");
assert.equal(localeApi.normalize("pt-PT"), null);
assert.equal(localeApi.normalize("zh-Hans"), "zh");
assert.equal(localeApi.normalize("zh-TW"), null);
assert.equal(localeApi.normalize("zh-CN"), "zh");
assert.equal(localeApi.normalize("tr-TR"), "tr");
assert.equal(localeApi.normalize("id-ID"), "id");
assert.equal(localeApi.normalize("ja-JP"), "ja");
assert.equal(localeApi.normalize("ko-KR"), "ko");
assert.equal(localeApi.normalize("hi-IN"), "hi");
assert.equal(localeApi.normalize("it-IT"), "it");
assert.equal(localeApi.normalize("nl-NL"), "nl");
assert.equal(localeApi.normalize("ar-SA"), "ar");
assert.equal(localeApi.normalize("he-IL"), "he");
assert.ok(["de", "pt", "zh", "tr", "id", "ja", "ko", "hi", "it", "nl", "ar", "he"].every(locale => localeApi.supported.includes(locale)));
assert.ok(localeApi.supported.includes("es") && localeApi.supported.includes("fr"));
assert.equal(localeApi.localeTag("ru"), "ru-RU");
assert.ok(localeApi.formatDate("2026-12-31", {}, "ru").length > 0);
assert.ok(localeApi.formatNumber(12345.6, {}, "ru").length > 0);
assert.ok(localeApi.formatCurrency(12.5, "USD", "en").includes("$"));
assert.ok(localeApi.formatRelativeTime(-1, "day", "en").length > 0);
assert.equal(localeApi.localeTag("ru"), "ru-RU");
assert.equal(localeApi.localeTag("tg"), "tg-TJ");
assert.equal(localeApi.localeTag("es-MX"), "es-MX");
assert.equal(localeApi.localeTag("es-ES"), "es-ES");
assert.equal(localeApi.localeTag("ar-EG"), "ar-EG");
assert.equal(localeApi.localeTag("fr-FR"), "fr-FR");
assert.equal(localeApi.localeTag("de-DE"), "de-DE");
assert.equal(localeApi.localeTag("pt-BR"), "pt-BR");
assert.equal(localeApi.localeTag("zh-CN"), "zh-CN");
assert.equal(localeApi.localeTag("tr-TR"), "tr-TR");
assert.equal(localeApi.localeTag("id-ID"), "id-ID");
assert.equal(localeApi.localeTag("ja-JP"), "ja-JP");
assert.equal(localeApi.localeTag("ko-KR"), "ko-KR");
assert.equal(localeApi.localeTag("hi-IN"), "hi-IN");
assert.equal(localeApi.localeTag("it-IT"), "it-IT");
assert.equal(localeApi.localeTag("nl-NL"), "nl-NL");
assert.equal(localeApi.localeTag("ar-SA"), "ar-SA");
assert.equal(localeApi.localeTag("he-IL"), "he-IL");
localeApi.apply("ar");
assert.equal(localeSandbox.document.documentElement.dir, "rtl");
localeApi.apply("he");
assert.equal(localeSandbox.document.documentElement.dir, "rtl");
localeApi.apply("en");
assert.equal(localeSandbox.document.documentElement.dir, "ltr");
for (const locale of ["en", "ru", "tg", "es", "fr", "de", "pt", "zh", "tr", "id", "ja", "ko", "hi", "it", "nl", "ar", "he"]) {
  assert.ok(localeApi.formatDate(new Date("2026-12-31T12:00:00Z"), locale), `Date formatting must work for ${locale}`);
  assert.ok(localeApi.formatNumber(1234.56, {}, locale), `Number formatting must work for ${locale}`);
  assert.ok(localeApi.formatCurrency(1234.56, "USD", locale), `Currency formatting must work for ${locale}`);
  assert.ok(localeApi.formatRelativeTime(-1, "day", locale), `Relative time formatting must work for ${locale}`);
}
assert.ok(localeApi.formatDate("2026-12-31", {}, "zh-CN").length > 0);
assert.ok(localeApi.formatNumber(12345.6, {}, "hi-IN").length > 0);

console.log("Frontend foundation checks passed.");
