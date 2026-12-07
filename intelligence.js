"use strict";


function selectModelRoutes({ providerOrder, providerConfigs, preferredProvider = null, preferredModel = null, limit = 3 }) {
  const maximum = Math.max(1, Math.min(3, Number(limit) || 3));
  const order = [...new Set((providerOrder || []).map(value => String(value || "").trim()).filter(Boolean))];
  const routes = [];
  const seen = new Set();
  const add = (provider, model) => {
    const normalized = String(model || "").trim();
    const id = provider + "::" + normalized;
    if (!normalized || seen.has(id) || routes.length >= maximum) return;
    seen.add(id);
    routes.push({ id, provider, model: normalized });
  };

  // First pass: prefer one model from each configured provider for genuine diversity.
  for (const provider of order) {
    const config = providerConfigs?.[provider];
    if (!config) continue;
    add(provider, provider === preferredProvider ? preferredModel : config.defaultModel);
  }

  // Second pass: if fewer providers are configured, fill remaining slots with
  // additional models from providers that are actually available.
  for (const provider of order) {
    const config = providerConfigs?.[provider];
    if (!config) continue;
    const candidates = [
      provider === preferredProvider ? preferredModel : null,
      config.defaultModel,
      ...(Array.isArray(config.models) ? config.models : [])
    ];
    for (const model of candidates) add(provider, model);
  }
  return routes;
}

async function runModelCouncil({ providers, invoke, synthesize, maxProviders = 3 }) {
  if (!Array.isArray(providers) || typeof invoke !== "function" || typeof synthesize !== "function") {
    throw new TypeError("Invalid model council configuration.");
  }
  const selected = [...new Set(providers.map(value => String(value || "").trim()).filter(Boolean))]
    .slice(0, Math.max(1, Math.min(3, Number(maxProviders) || 3)));
  if (selected.length < 2) throw new Error("At least two distinct providers are required.");

  const settled = await Promise.all(selected.map(async provider => {
    try {
      const result = await invoke(provider);
      const answer = String(result?.answer || "").trim();
      if (!answer) throw new Error("Empty model response.");
      return { status: "fulfilled", value: { provider, model: String(result.model || "unknown"), answer } };
    } catch {
      return { status: "rejected", provider };
    }
  }));
  const responses = settled.filter(item => item.status === "fulfilled").map(item => item.value);
  const failures = settled.filter(item => item.status === "rejected").map(item => ({ provider: item.provider }));
  if (!responses.length) throw new Error("No model in the council returned a usable answer.");
  if (responses.length < 2) {
    return { answer: responses[0].answer, responses, failures, synthesis: { mode: "single-model-fallback", provider: responses[0].provider, model: responses[0].model } };
  }

  try {
    const result = await synthesize(responses);
    const answer = String(result?.answer || "").trim();
    if (!answer) throw new Error("Empty synthesis.");
    return { answer, responses, failures, synthesis: { mode: "synthesized", provider: result.provider || null, model: result.model || null } };
  } catch {
    return { answer: responses[0].answer, responses, failures, synthesis: { mode: "single-model-fallback", provider: responses[0].provider, model: responses[0].model } };
  }
}

module.exports = { runModelCouncil, selectModelRoutes };
