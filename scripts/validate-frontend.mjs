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
assert.ok(!/service_role|secret_key|SUPABASE_SERVICE_ROLE_KEY/i.test(config), "Private Supabase credentials must never be shipped to the browser");

console.log("Frontend foundation checks passed.");
