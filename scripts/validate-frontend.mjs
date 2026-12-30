import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
const html = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const config = await readFile(new URL("../web/config.js", import.meta.url), "utf8");

const match = app.match(/window\\.escapeHtml\\s*=\\s*window\\.escapeHtml\\s*\\|\\|\\s*function\\s*\\(value\\)\\s*\\{[\\s\\S]*?\\n?\\s*\\};/);
assert.ok(match, "Global escapeHtml helper must be defined before the app IIFE");

const sandbox = { window: {} };
vm.runInNewContext(match[0], sandbox);
const escapeHtml = sandbox.window.escapeHtml;

assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
assert.equal(escapeHtml("Tom & Jerry"), "Tom &amp; Jerry");
assert.equal(escapeHtml("'quoted'"), "&#39;quoted&#39;");
assert.equal(escapeHtml(null), "");

const configTag = html.indexOf('<script src="./config.js"></script>');
const appTag = html.indexOf('<script defer src="./app.js');
assert.ok(configTag >= 0 && appTag > configTag, "Runtime config must load before app.js");
assert.ok(!/service_role|secret_key|SUPABASE_SERVICE_ROLE_KEY/i.test(config), "Private Supabase credentials must never be shipped to the browser");

console.log("Frontend foundation checks passed.");
