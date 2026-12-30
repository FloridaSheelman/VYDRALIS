import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
const html = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const config = await readFile(new URL("../web/config.js", import.meta.url), "utf8");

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
const executableConfig = config.replace(/^\s*\/\/.*$/gm, "");
assert.ok(
  !/^\s*(?:SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|SUPABASE_DB_PASSWORD|JWT_SECRET)\s*:/im.test(executableConfig),
  "Private Supabase credentials must never be assigned in browser config"
);
assert.match(executableConfig, /SUPABASE_ANON_KEY:\s*["']sb_publishable_/,
  "Browser config must use a Supabase publishable key");

assert.match(app, /wsMemoryShowInactive/, "Memory workspace must expose archived-memory visibility");
assert.match(app, /data-memory-toggle/, "Memory workspace must support archive and restore actions");
assert.match(html, /Show archived/, "Archived-memory filter must be present in the workspace markup");

console.log("Frontend foundation checks passed.");
