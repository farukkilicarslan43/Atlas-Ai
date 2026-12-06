const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
test("server and browser scripts parse", () => {
  const { spawnSync } = require("node:child_process");
  for (const file of [
    "server.js",
    "app.js",
    "atlas-ui.js",
    "sdk/javascript/atlas.js",
  ]) {
    const result = spawnSync(process.execPath, [
      "--check",
      path.join(root, file),
    ]);
    assert.equal(result.status, 0, `${file}: ${result.stderr}`);
  }
});
test("schema includes core API tables", () => {
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  for (const name of [
    "atlas_users",
    "atlas_api_keys",
    "atlas_usage",
    "atlas_conversations",
    "atlas_webhooks",
    "atlas_idempotency",
  ]) {
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${name}`));
  }
});
test("API routes are present in server source", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  for (const route of [
    "/v1/chat/completions",
    "/v1/models",
    "/v1/embeddings",
    "/api/openapi.json",
    "/api/conversations",
    "/api/workflows",
    "/api/webhooks",
  ]) {
    assert.ok(server.includes(route), `Missing ${route}`);
  }
});

test("all browser assets are served", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  for (const asset of ["/app.js", "/style.css", "/atlas-ui.js"])
    assert.ok(
      server.includes(`app.get(\"${asset}\"`),
      `Missing asset route ${asset}`
    );
});
test("provider-cost endpoints require a user session", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  for (const route of [
    "/api/chat",
    "/api/search",
    "/api/research",
    "/api/agents/run",
  ]) {
    const line = server
      .split("\n")
      .find((x) => x.includes(`app.post(\"${route}\"`));
    assert.ok(
      line && line.includes("requireLogin"),
      `${route} must require login`
    );
  }
});
test("Google OAuth endpoints and configuration are present", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /GOOGLE_CLIENT_ID/);
  assert.match(server, /\/api\/auth\/google\/callback/);
  assert.match(server, /timingSafeEqual/);
});
