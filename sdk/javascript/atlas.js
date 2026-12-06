/** * Minimal ATLAS API client for Node.js 20+. * Keep the secret key on a trusted server. Never embed it in browser code. */
class Atlas {
  constructor({ apiKey, baseURL = "https://YOUR-ATLAS-HOST" }) {
    if (!apiKey || !apiKey.startsWith("atlas_sk_"))
      throw new Error("A valid ATLAS API key is required.");
    this.apiKey = apiKey;
    this.baseURL = baseURL.replace(/\/+$/, "");
  }
  async request(path, body, { signal, idempotencyKey } = {}) {
    const headers = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    const response = await fetch(`${this.baseURL}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(
        data?.error?.message || `ATLAS API request failed (${response.status})`
      );
      error.status = response.status;
      error.requestId = data.request_id || response.headers.get("x-request-id");
      throw error;
    }
    return data;
  }
  chat(messages, options = {}) {
    return this.request(
      "/v1/chat/completions",
      { model: "atlas-default", messages },
      options
    );
  }
  async *stream(messages, { signal } = {}) {
    const response = await fetch(`${this.baseURL}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "atlas-default", messages, stream: true }),
      signal,
    });
    if (!response.ok || !response.body)
      throw new Error(`ATLAS streaming failed (${response.status})`);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") return;
          try {
            const chunk = JSON.parse(payload);
            const text = chunk.choices?.[0]?.delta?.content;
            if (text) yield text;
            if (chunk.error)
              throw new Error(chunk.error.message || "Streaming error");
          } catch (error) {
            if (error instanceof SyntaxError) continue;
            throw error;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}
module.exports = { Atlas };
