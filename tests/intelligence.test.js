"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { runModelCouncil, selectModelRoutes } = require("../intelligence");

test("model council runs at most three independent providers and synthesizes", async () => {
  const started = [];
  const result = await runModelCouncil({
    providers: ["groq", "openai", "gemini", "anthropic"],
    invoke: async provider => { started.push(provider); return { answer: provider + " result", model: provider + "-model" }; },
    synthesize: async responses => ({ answer: responses.map(x => x.answer).join(" + "), provider: "judge", model: "judge-model" })
  });
  assert.deepEqual(started, ["groq", "openai", "gemini"]);
  assert.equal(result.responses.length, 3);
  assert.equal(result.synthesis.mode, "synthesized");
  assert.match(result.answer, /groq result/);
});

test("model council keeps successful responses when a provider fails", async () => {
  const result = await runModelCouncil({
    providers: ["groq", "openai", "gemini"],
    invoke: async provider => { if (provider === "openai") throw new Error("secret upstream detail"); return { answer: provider + " answer", model: "model" }; },
    synthesize: async () => ({ answer: "combined" })
  });
  assert.equal(result.responses.length, 2);
  assert.deepEqual(result.failures, [{ provider: "openai" }]);
  assert.equal(result.answer, "combined");
});

test("model council returns a real model answer if synthesis fails", async () => {
  const result = await runModelCouncil({
    providers: ["groq", "gemini"],
    invoke: async provider => ({ answer: provider + " answer", model: "model" }),
    synthesize: async () => { throw new Error("judge unavailable"); }
  });
  assert.equal(result.answer, "groq answer");
  assert.equal(result.synthesis.mode, "single-model-fallback");
});

test("model council rejects fewer than two distinct providers", async () => {
  await assert.rejects(runModelCouncil({
    providers: ["groq", "groq"],
    invoke: async () => ({answer:"x"}),
    synthesize: async () => ({answer:"y"})
  }), /two distinct providers/);
});


test("model council labels one successful model honestly instead of claiming consensus", async () => {
  const result = await runModelCouncil({
    providers: ["groq::model-a", "groq::model-b"],
    invoke: async route => route.endsWith("model-a") ? ({answer:"only answer",model:"model-a"}) : Promise.reject(new Error("unavailable")),
    synthesize: async () => { throw new Error("must not synthesize one answer"); }
  });
  assert.equal(result.answer, "only answer");
  assert.equal(result.synthesis.mode, "single-model-fallback");
  assert.equal(result.responses.length, 1);
});


test("model route selection prefers provider diversity before same-provider alternatives", () => {
  const routes = selectModelRoutes({
    providerOrder: ["groq", "openai", "gemini"],
    providerConfigs: {
      groq: { defaultModel: "groq-main", models: ["groq-alt"] },
      openai: { defaultModel: "openai-main", models: ["openai-alt"] },
      gemini: { defaultModel: "gemini-main", models: ["gemini-alt"] }
    },
    limit: 3
  });
  assert.deepEqual(routes.map(route => route.id), [
    "groq::groq-main",
    "openai::openai-main",
    "gemini::gemini-main"
  ]);
});

test("model route selection fills with alternate models when only one provider is configured", () => {
  const routes = selectModelRoutes({
    providerOrder: ["groq"],
    providerConfigs: {
      groq: { defaultModel: "groq-main", models: ["groq-alt", "groq-third"] }
    },
    limit: 3
  });
  assert.deepEqual(routes.map(route => route.id), [
    "groq::groq-main",
    "groq::groq-alt",
    "groq::groq-third"
  ]);
});


test("model council accepts distinct model routes from one configured provider", async () => {
  const invoked = [];
  const result = await runModelCouncil({
    providers: ["groq::model-a", "groq::model-b"],
    invoke: async route => {
      invoked.push(route);
      return { answer: route + " answer", model: route.split("::")[1] };
    },
    synthesize: async responses => ({
      answer: responses.map(item => item.answer).join(" | "),
      provider: "groq",
      model: "judge-model"
    })
  });
  assert.deepEqual(invoked, ["groq::model-a", "groq::model-b"]);
  assert.equal(result.responses.length, 2);
  assert.equal(result.synthesis.mode, "synthesized");
});

test("model council starts model calls concurrently", async () => {
  const started = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const run = runModelCouncil({
    providers: ["groq::a", "groq::b", "openai::c"],
    invoke: async route => {
      started.push(route);
      await gate;
      return { answer: route + " answer", model: route };
    },
    synthesize: async () => ({ answer: "combined" })
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(started.length, 3);
  release();
  const result = await run;
  assert.equal(result.responses.length, 3);
  assert.equal(result.synthesis.mode, "synthesized");
});

test("model council treats empty answers as failed routes without leaking upstream errors", async () => {
  const result = await runModelCouncil({
    providers: ["groq::empty", "openai::good"],
    invoke: async route => route.endsWith("empty")
      ? { answer: "   ", model: "empty" }
      : { answer: "usable answer", model: "good" },
    synthesize: async () => { throw new Error("private provider detail"); }
  });
  assert.equal(result.answer, "usable answer");
  assert.deepEqual(result.failures, [{ provider: "groq::empty" }]);
  assert.equal(JSON.stringify(result).includes("private provider detail"), false);
});

test("Model Council availability copy describes model routes rather than requiring multiple providers", () => {
  const app = require("node:fs").readFileSync(require("node:path").join(__dirname, "../app.js"), "utf8");
  assert.match(app, /en az iki etkin model rotası gerekli/);
  assert.match(app, /Aynı sağlayıcının farklı modelleri de kullanılabilir/);
  assert.doesNotMatch(app, /en az iki AI sağlayıcısı yapılandırılmalı/);
});
