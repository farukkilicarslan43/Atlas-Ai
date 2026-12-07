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
    "billing.js",
    "workspace.js",
    "platform.js",
    "ide.js",
    "automation.js",
    "developer.js",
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
  for (const asset of ["/app.js", "/style.css", "/atlas-6.css", "/atlas-7.css", "/atlas-8.css", "/atlas-10.css", "/atlas-ui.js", "/workspace.js", "/automation.js", "/developer.js", "/billing.js", "/platform.js", "/ide.js"])
    assert.ok(
      server.includes(`app.get(\"${asset}\"`),
      `Missing asset route ${asset}`
    );
});
test("developer owners bypass subscription feature gates and workspace caps", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /const privileged = isPrivilegedUser\(req\)/);
  assert.match(server, /!privileged && feature && !sub\.details\[feature\]/);
  assert.match(server, /webResearch:true, multiAgent:true, apiAccess:true/);
  assert.match(server, /!isPrivilegedUser\(req\) && count\.rows\[0\]\.count >= subscription\.details\.agents/);
  assert.match(server, /!isPrivilegedUser\(req\) && count\.rows\[0\]\.count >= subscription\.details\.projects/);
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

test("3.0 subscription schema and endpoints are present", () => {
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const name of ["atlas_subscriptions", "atlas_subscription_requests"])
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${name}`));
  for (const route of [
    "/api/billing/plans",
    "/api/billing/me",
    "/api/billing/requests",
    "/api/admin/subscription-requests",
  ])
    assert.ok(server.includes(route), `Missing ${route}`);
  assert.match(html, /data-tab="billing"/);
  assert.ok(fs.existsSync(path.join(root, "billing.js")));
});

test("subscription entitlements protect premium server routes", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /function requirePlanFeature\(feature\)/);
  assert.match(
    server,
    /app\.post\("\/api\/search", requireLogin, requirePlanFeature\("webResearch"\)/
  );
  assert.match(
    server,
    /app\.post\("\/api\/agents\/run", requireLogin, requirePlanFeature\("multiAgent"\)/
  );
  assert.match(server, /PLAN_LIMIT_REACHED/);
  assert.match(server, /FILE_LIMIT_REACHED/);
});

test("admin subscription review is role protected", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const route = server.slice(
    server.indexOf('app.post("/api/admin/subscription-requests/:id/review"')
  );
  assert.match(route, /isPrivilegedUser\(req\)/);
  assert.match(route, /\["approved","rejected"\]/);
});

test("release documentation states real integration limits", () => {
  const matrix = fs.readFileSync(
    path.join(root, "FEATURE_MATRIX_TR.md"),
    "utf8"
  );
  assert.match(matrix, /Kartlı ödeme.*Henüz bağlı değil/);
  assert.match(matrix, /Webhook kaydı.*Kısmi/);
  assert.match(matrix, /Kod çalıştırma.*Güvenlik nedeniyle kapalı/);
});

test("provider and security guides are included", () => {
  for (const file of [
    "docs/PROVIDER_SETUP_TR.md",
    "docs/SECURITY_TR.md",
    "docs/OPERATIONS_TR.md",
    "docs/AGENT_PLAYBOOK_TR.md",
    "docs/WORKFLOW_LIBRARY_TR.md",
    "docs/RELEASE_CHECKLIST_TR.md",
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), `Missing ${file}`);
  }
});

test("capabilities endpoint reports configured integrations honestly", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /app\.get\("\/api\/capabilities"/);
  assert.match(server, /automaticPayments: false/);
  assert.match(server, /webhookDeliveryWorker: false/);
  assert.match(server, /modelRouting: true/);
  assert.doesNotMatch(server.slice(server.indexOf("function getPublicCapabilities()"), server.indexOf('app.get("/api/capabilities"')), /configuredProviders|providers,/);
  assert.match(server, /monthlyRequests: null/);
  assert.match(server, /Number\.isFinite\(sub\.details\.monthlyRequests\)/);
  assert.match(server, /ATLAS_API_RATE_LIMIT/);
});

test("3.1 workspace modules are wired end-to-end", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  for (const route of [
    "/api/prompts",
    "/api/knowledge",
    "/api/analytics/usage",
    "/api/platform/overview",
    "/api/notifications",
  ])
    assert.ok(server.includes(route), `Missing ${route}`);
  for (const table of [
    "atlas_prompt_templates",
    "atlas_knowledge_entries",
    "atlas_notifications",
    "atlas_workspace_settings",
  ])
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`));
  for (const tab of ["prompts", "knowledge", "analytics"])
    assert.match(html, new RegExp(`id="${tab}"`));
  assert.ok(html.includes("/workspace.js"));
});
test("workspace write routes enforce authenticated user ownership", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  for (const route of [
    'app.post("/api/prompts"',
    'app.put("/api/prompts/:id"',
    'app.delete("/api/prompts/:id"',
    'app.post("/api/knowledge"',
    'app.delete("/api/knowledge/:id"',
  ]) {
    const line = server.split("\n").find((x) => x.includes(route));
    assert.ok(line && line.includes("requireLogin"), `Auth missing: ${route}`);
  }
});

test("chat can retrieve only the current user's saved knowledge", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /FROM atlas_knowledge_entries WHERE user_id=\$1/);
  assert.match(server, /USER KNOWLEDGE VAULT/);
});

test("voice conversation uses browser speech recognition and speech synthesis", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(
    app,
    /SpeechRecognition\s*\|\|\s*window\.webkitSpeechRecognition/
  );
  assert.match(app, /SpeechSynthesisUtterance/);
  assert.match(app, /if \(voiceMode && !streamedVoice\) speakAssistant\(data\.answer\)/);
  assert.match(html, /Yanıtı dinle/);
  assert.match(html, /id="voiceStatus"/);
});

test("ATLAS 4.0 Automation Studio has persistent user-scoped storage and run history", () => {
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "automation.js"), "utf8");
  for (const table of ["atlas_automations", "atlas_automation_runs"])
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`));
  for (const route of [
    "/api/automations",
    "/api/automations/:id/run",
    "/api/automations/:id/runs",
    "/api/knowledge/search",
    "/api/workflows/:id/run",
  ])
    assert.ok(server.includes(route), `Missing ${route}`);
  for (const tab of ["automations", "marketplace"])
    assert.match(html, new RegExp(`id="${tab}"`));
  assert.match(js, /Çalıştır/);
  assert.match(js, /Ajanı oluştur/);
});
test("automation endpoints enforce authenticated ownership", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  for (const route of [
    'app.get("/api/automations"',
    'app.post("/api/automations"',
    'app.patch("/api/automations/:id"',
    'app.delete("/api/automations/:id"',
    'app.post("/api/automations/:id/run"',
    'app.get("/api/automations/:id/runs"',
    'app.get("/api/knowledge/search"',
    'app.post("/api/workflows/:id/run"',
  ]) {
    const line = server.split("\n").find((x) => x.includes(route));
    assert.ok(line && line.includes("requireLogin"), `Auth missing: ${route}`);
  }
});
test("automation browser asset is served", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.ok(server.includes('app.get("/automation.js"'));
});

test("Developer API Playground uses the authenticated OpenAI-compatible gateway", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "developer.js"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(html, /id="playgroundKey"/);
  assert.match(html, /id="runPlayground"/);
  assert.match(js, /fetch\('\/v1\/chat\/completions'/);
  assert.match(js, /Authorization:`Bearer \${key}`/);
  assert.ok(server.includes('app.get("/developer.js"'));
});

test("4.1 model router stores per-user model profiles without API secrets", () => {
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  for (const table of [
    "atlas_model_profiles",
    "atlas_eval_suites",
    "atlas_eval_cases",
    "atlas_eval_runs",
  ])
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`));
  for (const route of [
    "/api/models/catalog",
    "/api/models/profiles",
    "/api/models/profiles/:id",
    "/api/evaluations/suites",
    "/api/evaluations/suites/:id/run",
  ])
    assert.ok(server.includes(route), `Missing ${route}`);
  assert.match(server, /WHERE id=\$1 AND user_id=\$2/);
  assert.match(html, /id="modelrouter"/);
  assert.match(html, /id="chatModelProfile"/);
  assert.match(app, /modelProfileId/);
});

test("4.1 prompt evaluation studio is wired to persistent run history", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "platform.js"), "utf8");
  for (const route of [
    "/api/evaluations/suites",
    "/api/evaluations/suites/:id/cases",
    "/api/evaluations/cases/:caseId",
    "/api/evaluations/suites/:id/run",
    "/api/evaluations/runs",
  ])
    assert.ok(server.includes(route), `Missing ${route}`);
  assert.match(html, /id="evaluations"/);
  assert.match(js, /runEvalSuite/);
  assert.match(js, /loadRunHistory|evalRunHistory/);
});

test("local developer editor and interactive analytics libraries are bundled", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.ok(
    fs.existsSync(path.join(root, "vendor/codemirror/lib/codemirror.js"))
  );
  assert.ok(fs.existsSync(path.join(root, "vendor/plotly/plotly.min.js")));
  assert.ok(fs.existsSync(path.join(root, "ide.js")));
  assert.match(html, /vendor\/codemirror\/lib\/codemirror.js/);
  assert.match(html, /vendor\/plotly\/plotly.min.js/);
  assert.match(server, /express\.static\(path\.join\(__dirname, "vendor"\)/);
});


test("voice mode queues spoken sentences while streamed text arrives", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /function startStreamingSpeech\(\)/);
  assert.match(app, /function queueStreamingSpeech\(text\)/);
  assert.match(app, /function speakNextStreamingChunk\(\)/);
  assert.match(app, /function finishStreamingSpeech\(\)/);
  assert.match(app, /onChunk\(delta\)/);
  assert.match(app, /streamedVoice \? queueStreamingSpeech : null/);
  assert.match(app, /if \(voiceMode && !streamedVoice\) speakAssistant/);
});
test("standard chat uses authenticated server-sent streaming while advanced chat keeps the full endpoint", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const start = server.indexOf('app.post("/api/chat/stream"');
  const end = server.indexOf("// CONVERSATIONS: persistent chat history", start);
  const route = server.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(route, /requireLogin, requirePlanFeature\(null\)/);
  assert.match(route, /streamOpenAICompatible/);
  assert.match(route, /recordUserUsage/);
  assert.match(app, /async function streamChat\(message, waitNode, onChunk = null\)/);
  assert.match(app, /const canStream = !councilMode && !file/);
  assert.match(app, /!\$\("#useWeb"\)\?\.checked/);
  assert.match(app, /\$\("#mode"\)\?\.value !== "team"/);
  assert.ok(app.includes('data = await api("/api/chat"'));
});
test("ATLAS 5.0 automatically fails over across configured providers without exposing upstream errors", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /function getAvailableProviderOrder\(preferredProvider = null\)/);
  assert.match(server, /groq: Boolean\(CONFIG\.groqKey\)/);
  assert.match(server, /openai: Boolean\(CONFIG\.openaiKey\)/);
  assert.match(server, /gemini: Boolean\(CONFIG\.geminiKey\)/);
  assert.match(server, /anthropic: Boolean\(CONFIG\.anthropicKey\)/);
  assert.match(server, /ATLAS_PROVIDER_FALLBACKS/);
  assert.match(server, /ATLAS şu anda yanıt üretemiyor/);
  assert.match(server, /console\.warn\("\[ATLAS routing\] Provider attempt failed:/);
});

test("model profiles can fail over when their preferred provider is unavailable", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const profileStart = server.indexOf("const selectedProfile = req.body.modelProfileId");
  const profileEnd = server.indexOf("let fileText", profileStart);
  const profileRoute = server.slice(profileStart, profileEnd);
  assert.match(profileRoute, /routeOptions = \{ provider: selectedProfile\.rows\[0\]\.provider/);
  assert.match(server, /If this profile provider is unavailable, the router may safely fall back/);
  assert.doesNotMatch(profileRoute, /configuredKeys\[routeOptions\.provider\]/);
});

test("chat API never exposes upstream provider errors to end users", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const start = server.indexOf('app.post("/api/chat",');
  const end = server.indexOf("// CONVERSATIONS: persistent chat history", start);
  const route = server.slice(start, end);
  assert.match(route, /console\.error\("\[ATLAS chat\] Request failed:"/);
  assert.match(route, /ATLAS şu anda yanıt üretemiyor\. Bağlantılarını ve servis durumunu kontrol edip tekrar dene\./);
  assert.doesNotMatch(route, /error: error\.message/);
});
test("ATLAS 5.0 public status hides upstream provider brands", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const ui = fs.readFileSync(path.join(root, "atlas-ui.js"), "utf8");
  const status = server.slice(server.indexOf('app.get("/api/status"'), server.indexOf("// AGENTS", server.indexOf('app.get("/api/status"')));
  assert.doesNotMatch(status, /provider: CONFIG\.provider|model: getModel\(\)/);
  assert.match(status, /engine: "ATLAS Core"/);
  assert.match(app, /ATLAS · Çevrimiçi/);
  assert.match(app, /data\.status === "online" && data\.engine === "ATLAS Core"/);
  assert.match(ui, /ATLAS Core/);
});

test("ATLAS 5.0 has a non-destructive premium design layer and voice controls", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(css, /ATLAS AI 5\.0 PREVIEW/);
  assert.match(html, /id="voice"/);
  assert.match(html, /id="speakLast"/);
  assert.match(app, /SpeechRecognition/);
  assert.match(app, /speechSynthesis/);
});

test("ATLAS 6.0 scheduled automation worker uses durable PostgreSQL claims", () => {
  const worker = fs.readFileSync(path.join(root, "automation-worker.js"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  assert.match(worker, /FOR UPDATE SKIP LOCKED/);
  assert.match(worker, /next_run_at/);
  assert.match(worker, /atlas_automation_runs/);
  assert.match(server, /createAutomationWorker/);
  assert.match(server, /automationWorker\.start\(\)/);
  assert.match(server, /scheduledAutomations: true/);
  assert.match(fs.readFileSync(path.join(root, "package.json"), "utf8"), /"version": "10.0.0"/);
  assert.match(server, /schedule_interval_minutes/);
  assert.match(schema, /idx_atlas_automations_due/);
  assert.match(schema, /BETWEEN 15 AND 10080/);
});


test("ATLAS 6.1 durable task queue is integrated with ownership, retries and run history", () => {
  const worker = fs.readFileSync(path.join(root, "task-worker.js"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  const pkg = fs.readFileSync(path.join(root, "package.json"), "utf8");
  assert.match(worker, /FOR UPDATE OF t SKIP LOCKED/);
  assert.match(worker, /atlas_task_runs/);
  assert.match(worker, /attempt_count<job.max_attempts/);
  assert.match(worker, /retry\?"queued":"failed"/);
  assert.match(worker, /status='running'/);
  assert.match(server, /createTaskWorker/);
  assert.match(server, /taskWorker.start\(\)/);
  for (const route of [
    "/api/workflows/:id/queue",
    "/api/workflows/:id/runs",
    "/api/workflows/:id/retry",
  ]) assert.ok(server.includes(route), `Missing ${route}`);
  assert.match(server, /durableTaskQueue: true/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS atlas_task_runs/);
  assert.match(schema, /idx_atlas_tasks_queue/);
  assert.match(pkg, /"version": "10.0.0"/);
  assert.match(pkg, /node --check task-worker.js/);
});


test("ATLAS 7.0 premium design system is loaded globally and remains responsive", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "atlas-7.css"), "utf8");
  assert.match(html, /atlas-7\.css\?v=7\.0\.0/);
  assert.match(css, /aside#atlasSidebar/);
  assert.match(css, /\.atlasHero/);
  assert.match(css, /\.composer/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
});


test("ATLAS 8.0 rebuilds dashboard and chat structure without removing existing modules", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "atlas-8.css"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.ok(html.includes("/atlas-8.css?v=8.3.0"));
  assert.ok(html.includes('id="commandPalette"'));
  assert.ok(html.includes('id="commandSearch"'));
  assert.ok(!html.includes('id="lang"'));
  for (const id of ["dashRecent", "dashProvider", "messages", "prompt", "send", "studio", "modelrouter", "workflows", "automations", "apicenter", "settings"])
    assert.ok(html.includes('id="' + id + '"'), "Missing preserved UI element: " + id);
  assert.ok(css.includes("--v8-accent:#c5f36b"));
  assert.ok(css.includes("#chat .composer"));
  assert.ok(css.includes(".studioGrid"));
  assert.ok(css.includes("@media(max-width:760px)"));
  assert.ok(css.includes(".commandPalette"));
  assert.ok(css.includes(".navGroup.collapsed"));
  assert.ok(server.includes('app.get("/atlas-8.css"'));
});


test("ATLAS chat defaults to quick mode so free users can chat without Plus", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.ok(html.includes('<option value="quick" selected>Hızlı sohbet</option>'));
  assert.match(server, /app.post\("\/api\/chat\/stream", requireLogin, requirePlanFeature\(null\)/);
  assert.match(server, /if \(wantsAgents && !req\.atlasSubscription\.details\.multiAgent\)/);
});
test("Gmail integration is opt-in, read-only and stores encrypted refresh tokens", () => {
  const schema = fs.readFileSync(path.join(root, "db/schema.sql"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(schema, /CREATE TABLE IF NOT EXISTS atlas_google_connections/);
  assert.ok(server.includes("gmail.readonly"));
  assert.match(server, /encryptGmailToken/);
  assert.match(server, /includeGmail/);
  assert.match(html, /id="useGmail" disabled/);
  assert.match(html, /id="integrations"/);
});
test("configured ATLAS owner receives developer role and developer privileges", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.match(server, /ATLAS_OWNER_EMAIL/);
  assert.match(server, /role='developer'/);
  assert.match(server, /role === "developer"/);
  assert.match(server, /isPrivilegedUser\(req\)/);
});


test("ATLAS Intelligence Network is wired to the authenticated multi-model council", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(server, /app\.post\("\/api\/intelligence\/council"/);
  assert.match(server, /runModelCouncil/);
  assert.match(server, /multiModelCouncil: getAvailableModelRoutes\(\)\.length >= 2/);
  assert.match(app, /\/api\/intelligence\/council/);
  assert.match(html, /id="useCouncil"/);
});


test("Model Council route enforces authentication, plan gating, provider calls and usage accounting", () => {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const start = server.indexOf('app.post("/api/intelligence/council"');
  const end = server.indexOf("// CONVERSATIONS: persistent chat history", start);
  const route = server.slice(start, end);
  assert.ok(start >= 0 && end > start, "Council route boundaries must exist");
  assert.match(route, /requireLogin/);
  assert.match(route, /requirePlanFeature\("multiAgent"\)/);
  assert.match(route, /upload\.single\("file"\)/);
  assert.match(route, /providerRequestSingle\(modelMessages,image,selectedRoute\.provider,selectedRoute\.model/);
  assert.match(route, /providerRequest\(\[/);
  assert.match(route, /await recordUserUsage\(/);
  assert.match(route, /failedProviders:council\.failures/);
  assert.match(route, /Model Konseyi isteği tamamlanamadı/);
  assert.doesNotMatch(route, /res\.status\(500\)\.json\(\{success:false,error:error\.message/);
});


test("chat automatically falls back to the standard endpoint when streaming fails", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /Streaming failed; retrying standard chat/);
  assert.ok(app.includes('data = await api("/api/chat"'));
  assert.match(app, /Akış bağlantısı kurulamadı ve normal sohbet de başarısız oldu/);
});


test("ATLAS NEXUS navigation assets are versioned and every workspace tab is reachable", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  const nexus = fs.readFileSync(path.join(root, "atlas-nexus.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "atlas-nexus.css"), "utf8");
  assert.match(html, /atlas-nexus\\.css\\?v=1\\.1\\.0/);
  assert.match(html, /atlas-nexus\\.js\\?v=1\\.1\\.0/);
  assert.match(server, /app\\.get\\("\\/atlas-nexus\\.css"/);
  assert.match(server, /app\\.get\\("\\/atlas-nexus\\.js"/);
  const htmlTabs = [...html.matchAll(/class="nav[^"]*" data-tab="([^"]+)"/g)].map((match) => match[1]);
  const navTabs = [...nexus.matchAll(/tabs:\\[([^\\]]+)\\]/g)]
    .flatMap((match) => [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]));
  for (const tab of htmlTabs) {
    assert.ok(navTabs.includes(tab), `Navigation does not expose tab: ${tab}`);
  }
  assert.equal((css.match(/{/g) || []).length, (css.match(/}/g) || []).length, "NEXUS CSS braces must be balanced");
});
