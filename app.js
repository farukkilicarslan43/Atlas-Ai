
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

let file = null;
let currentProject = null;
let busy = false;
let voiceMode = false;
let voiceRecognition = null;
let voiceSpeaking = false;
let lastAssistantText = "";
let voiceRestartTimer = null;
let voiceSpeechQueue = [];
let voiceSpeechBuffer = "";
let voiceStreamActive = false;
let voiceStreamDone = false;

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.error || data.message || `Sunucu hatası: ${response.status}`);
  }

  return data;
}

function setText(selector, value) {
  const el = $(selector);
  if (el) el.textContent = value ?? "";
}

function switchTab(id) {
  $$(".view").forEach(el => el.classList.toggle("active", el.id === id));
  $$(".nav").forEach(el => el.classList.toggle("active", el.dataset.tab === id));

  if (id === "projects") loadProjects();
  if (id === "studio") loadAgents();
}
$$(".nav").forEach(button => {
  button.addEventListener("click", () => switchTab(button.dataset.tab));
});

function add(label, content, kind = "") {
  const messages = $("#messages");
  if (!messages) return null;

  const el = document.createElement("div");
  el.className = "msg " + kind;

  const tag = document.createElement("div");
  tag.className = "tag";
  tag.textContent = label;

  const body = document.createElement("div");
  body.textContent = typeof content === "string"
    ? content
    : JSON.stringify(content, null, 2);

  el.append(tag, body);
  messages.append(el);
  messages.scrollTop = messages.scrollHeight;

  return el;
}

async function status() {
  try {
    const data = await api("/api/status");
    const connected = data.status === "online" && data.engine === "ATLAS Core";
    const councilToggle = $("#useCouncil");
    if (councilToggle) {
      const available = data.capabilities?.multiModelCouncil === true;
      councilToggle.disabled = !available;
      if (!available) councilToggle.checked = false;
      const label = councilToggle.closest("label");
      if (label) label.title = available ? "İstek en fazla üç yapılandırılmış model rotasına gönderilir. Aynı sağlayıcının farklı modelleri de kullanılabilir; sağlayıcıların kullanım ve gizlilik koşulları geçerlidir." : "Model Konseyi için en az iki etkin model rotası gerekli.";
    }

    setText(
      "#connection",
      connected ? "ATLAS · Çevrimiçi" : "ATLAS · Bağlantı kontrol ediliyor"
    );

    if ($("#connection")) {
      $("#connection").style.color = connected ? "#6ee7b7" : "#fbbf24";
    }
  } catch {
    setText("#connection", "Sunucu çevrimdışı");
  }
}

status();
setInterval(status, 30000);

$("#file")?.addEventListener("change", event => {
  file = event.target.files[0] || null;
  setText("#fileInfo", file ? "Eklendi: " + file.name : "");
});

$$("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => {
    $("#prompt").value = button.dataset.prompt;
    $("#prompt").focus();
  });
});

async function streamChat(message, waitNode, onChunk = null) {
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
    body: JSON.stringify({
      message,
      modelProfileId: $("#chatModelProfile")?.value || null,
      projectId: currentProject?.id || null,
      includeGmail: $("#useGmail")?.checked === true
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `Akış bağlantısı kurulamadı: ${response.status}`);
  }
  if (!response.body) throw new Error("Tarayıcı yanıt akışını desteklemiyor.");

  const output = waitNode?.lastElementChild;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";

  const consume = eventBlock => {
    const data = eventBlock.split(/\r?\n/)
      .filter(line => line.startsWith("data:"))
      .map(line => line.slice(5).trim())
      .join("\n");
    if (!data || data === "[DONE]") return;
    try {
      const chunk = JSON.parse(data);
      const delta = chunk.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta) {
        answer += delta;
        if (typeof onChunk === "function") onChunk(delta);
        if (output) output.textContent = answer;
        const messages = $("#messages");
        if (messages) messages.scrollTop = messages.scrollHeight;
      }
    } catch {
      // Ignore malformed keep-alive or partial provider frames.
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";
      blocks.forEach(consume);
    }
    buffer += decoder.decode();
    if (buffer.trim()) consume(buffer);
  } finally {
    reader.releaseLock();
  }
  if (!answer.trim()) throw new Error("ATLAS boş yanıt döndürdü. Normal sohbet modunu tekrar deneyebilirsin.");
  return answer;
}

async function sendMessage() {
  if (busy) return;

  const message = $("#prompt")?.value.trim() || "";
  if (!message && !file) return;

  busy = true;
  $("#send").disabled = true;

  if ($("#chat .hero")) $("#chat .hero").style.display = "none";
  if ($("#messages")) $("#messages").style.display = "block";

  add("YOU", message + (file ? `\n[Dosya: ${file.name}]` : ""), "user");
  $("#prompt").value = "";

  const wait = add("ATLAS", "İsteğin işleniyor...");
  wait?.classList.add("atlas-thinking");

  const councilMode = $("#useCouncil")?.checked === true;

  const form = new FormData();
  form.append("message", message);
  form.append("agentMode", $("#mode")?.value === "team" ? "true" : "false");
  form.append("useWeb", $("#useWeb")?.checked ? "true" : "false");
  form.append("includeGmail", $("#useGmail")?.checked ? "true" : "false");
  if ($("#chatModelProfile")?.value) form.append("modelProfileId", $("#chatModelProfile").value);

  if (file) form.append("file", file);

  try {
    const canStream = !councilMode && !file &&
      !$("#useWeb")?.checked &&
      $("#mode")?.value !== "team";
    let data;
    let streamedVoice = false;
    let streamedResponse = false;
    if (canStream) {
      streamedVoice = startStreamingSpeech();
      try {
        const answer = await streamChat(message, wait, streamedVoice ? queueStreamingSpeech : null);
        data = { answer };
        streamedResponse = true;
        if (streamedVoice) finishStreamingSpeech();
      } catch (streamError) {
        if (streamedVoice) cancelStreamingSpeech();

        // Streaming is an optimization, not a requirement for chat.
        // If the stream cannot start or returns no usable text, retry once
        // through the established non-streaming endpoint.
        console.warn("[ATLAS chat] Streaming failed; retrying standard chat:", streamError.message);
        if (wait?.lastElementChild) {
          wait.lastElementChild.textContent = "Akış bağlantısı kurulamadı. Normal sohbet bağlantısı deneniyor…";
        }
        try {
          data = await api("/api/chat", {
            method: "POST",
            body: form
          });
          wait?.remove();
        } catch (fallbackError) {
          throw new Error("Akış bağlantısı kurulamadı ve normal sohbet de başarısız oldu: " + fallbackError.message);
        }
      }
    } else {
      data = await api(councilMode ? "/api/intelligence/council" : "/api/chat", {
        method: "POST",
        body: form
      });
      wait?.remove();
    }

    if (data.consensus) {
      const models = data.consensus.models.map(x => x.provider + "/" + x.model).join(", ");
      const modeLabel = data.consensus.mode === "synthesized" ? "Modellerin sonuçları birleştirildi" : "Tek model yanıtı yedek olarak kullanıldı";
      add("ATLAS INTELLIGENCE NETWORK", modeLabel + ". Katkı sağlayan modeller: " + models + (data.consensus.failedProviders.length ? ". Başarısız bağlantı: " + data.consensus.failedProviders.join(", ") : ""));
    }
    if (data.plan) add("01 · PLANNER / ARCHITECT", data.plan);
    if (data.build) add("02 · BUILDER", data.build);
    if (data.analysis) add("03 · ANALYST", data.analysis);
    if (data.audit) add("04 · AUDITOR", data.audit);

    if (data.answer) {
      // Streaming already rendered the complete answer inside the placeholder message.
      // Only non-streaming requests need a new message node.
      if (!streamedResponse) add("ATLAS", data.answer);
      lastAssistantText = data.answer;
      if (voiceMode && !streamedVoice) speakAssistant(data.answer);
    } else if (!data.plan && !data.build && !data.analysis && !data.audit) {
      add("ATLAS", "Sunucudan yanıt geldi ancak gösterilecek içerik bulunamadı.");
    }

    if (data.demo) {
      add("SYSTEM", "Demo modu: Canlı yanıt için API anahtarı gerekiyor.");
    }

    if (Array.isArray(data.sources)) {
      data.sources.forEach(source => {
        add("SOURCE", `${source.title || "Kaynak"}\n${source.url || ""}`);
      });
    }
  } catch (error) {
    wait?.remove();
    add("SYSTEM", error.message || "Mesaj gönderilemedi.");
  } finally {
    file = null;
    if ($("#file")) $("#file").value = "";
    setText("#fileInfo", "");
    wait?.classList.remove("atlas-thinking");
    busy = false;
    $("#send").disabled = false;
  }
}

$("#send")?.addEventListener("click", sendMessage);

$("#prompt")?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

function setVoiceStatus(message) {
  const status = $("#voiceStatus");
  if (status) status.textContent = message;
}

function stopVoiceRecognition() {
  if (voiceRestartTimer) clearTimeout(voiceRestartTimer);
  voiceRestartTimer = null;
  if (voiceRecognition) {
    try { voiceRecognition.onend = null; voiceRecognition.stop(); } catch {}
    voiceRecognition = null;
  }
}

function startVoiceRecognition() {
  if (!voiceMode || busy || voiceSpeaking || voiceRecognition) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    setVoiceStatus("Bu tarayıcı ses tanımayı desteklemiyor.");
    voiceMode = false;
    return;
  }
  const recognition = new Recognition();
  voiceRecognition = recognition;
  recognition.lang = "tr-TR";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => setVoiceStatus("Dinliyorum… konuşabilirsin");
  recognition.onresult = event => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim();
    if (!transcript) return;
    $("#prompt").value = transcript;
    setVoiceStatus("Söylediğin gönderiliyor…");
    sendMessage();
  };
  recognition.onerror = event => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      setVoiceStatus("Mikrofon izni verilmedi. Tarayıcı ayarlarından izin ver.");
      voiceMode = false;
      $("#voice")?.setAttribute("aria-pressed", "false");
      $("#voice").textContent = "◉ Sesli sohbeti başlat";
    } else if (event.error !== "no-speech" && event.error !== "aborted") {
      setVoiceStatus("Ses tanıma hatası: " + event.error);
    }
  };
  recognition.onend = () => {
    if (voiceRecognition === recognition) voiceRecognition = null;
    if (voiceMode && !busy && !voiceSpeaking) {
      voiceRestartTimer = setTimeout(startVoiceRecognition, 550);
    }
  };
  try { recognition.start(); }
  catch { voiceRecognition = null; }
}

function startStreamingSpeech() {
  if (!voiceMode || !("speechSynthesis" in window)) return false;
  stopVoiceRecognition();
  window.speechSynthesis.cancel();
  voiceSpeechQueue = [];
  voiceSpeechBuffer = "";
  voiceStreamActive = true;
  voiceStreamDone = false;
  voiceSpeaking = true;
  setVoiceStatus("ATLAS yanıtı hazırlıyor…");
  return true;
}

function queueStreamingSpeech(text) {
  if (!voiceStreamActive || !text) return;
  voiceSpeechBuffer += text;
  while (voiceSpeechBuffer.trim()) {
    const boundary = voiceSpeechBuffer.search(/[.!?…](?:\s|$)/);
    if (boundary >= 0) {
      const sentence = voiceSpeechBuffer.slice(0, boundary + 1).trim();
      voiceSpeechBuffer = voiceSpeechBuffer.slice(boundary + 1).trimStart();
      if (sentence) voiceSpeechQueue.push(sentence);
      continue;
    }
    if (voiceSpeechBuffer.length > 220) {
      const splitAt = voiceSpeechBuffer.lastIndexOf(" ", 220);
      if (splitAt > 80) {
        voiceSpeechQueue.push(voiceSpeechBuffer.slice(0, splitAt).trim());
        voiceSpeechBuffer = voiceSpeechBuffer.slice(splitAt + 1);
        continue;
      }
    }
    break;
  }
  speakNextStreamingChunk();
}

function speakNextStreamingChunk() {
  if (!voiceStreamActive || !("speechSynthesis" in window)) return;
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
  const text = voiceSpeechQueue.shift();
  if (!text) {
    if (voiceStreamDone) {
      voiceStreamActive = false;
      voiceSpeaking = false;
      if (voiceMode) {
        setVoiceStatus("Yanıtlandı. Seni dinliyorum…");
        voiceRestartTimer = setTimeout(startVoiceRecognition, 350);
      } else setVoiceStatus("Sesli yanıt tamamlandı");
    } else {
      setVoiceStatus("ATLAS yanıt hazırlıyor…");
    }
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "tr-TR";
  utterance.rate = 1;
  const turkishVoice = window.speechSynthesis.getVoices()
    .find(voice => voice.lang?.toLowerCase().startsWith("tr"));
  if (turkishVoice) utterance.voice = turkishVoice;
  utterance.onstart = () => {
    voiceSpeaking = true;
    setVoiceStatus("ATLAS konuşuyor…");
  };
  utterance.onend = () => speakNextStreamingChunk();
  utterance.onerror = () => speakNextStreamingChunk();
  window.speechSynthesis.speak(utterance);
}

function finishStreamingSpeech() {
  if (!voiceStreamActive) return;
  if (voiceSpeechBuffer.trim()) voiceSpeechQueue.push(voiceSpeechBuffer.trim());
  voiceSpeechBuffer = "";
  voiceStreamDone = true;
  speakNextStreamingChunk();
}

function cancelStreamingSpeech() {
  voiceStreamActive = false;
  voiceStreamDone = true;
  voiceSpeechQueue = [];
  voiceSpeechBuffer = "";
  voiceSpeaking = false;
}

function speakAssistant(text) {
  if (!("speechSynthesis" in window) || !text) {
    setVoiceStatus("Bu tarayıcı sesli yanıtı desteklemiyor.");
    return;
  }
  stopVoiceRecognition();
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text).slice(0, 12000));
  utterance.lang = "tr-TR";
  utterance.rate = 1;
  utterance.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const turkishVoice = voices.find(voice => voice.lang?.toLowerCase().startsWith("tr"));
  if (turkishVoice) utterance.voice = turkishVoice;
  utterance.onstart = () => {
    voiceSpeaking = true;
    setVoiceStatus("ATLAS konuşuyor…");
  };
  utterance.onend = () => {
    voiceSpeaking = false;
    if (voiceMode) {
      setVoiceStatus("Yanıtlandı. Seni dinliyorum…");
      voiceRestartTimer = setTimeout(startVoiceRecognition, 350);
    } else setVoiceStatus("Sesli yanıt tamamlandı");
  };
  utterance.onerror = () => {
    voiceSpeaking = false;
    setVoiceStatus("Sesli yanıt oynatılamadı.");
    if (voiceMode) startVoiceRecognition();
  };
  window.speechSynthesis.speak(utterance);
}

$("#voice")?.addEventListener("click", () => {
  voiceMode = !voiceMode;
  $("#voice").setAttribute("aria-pressed", String(voiceMode));
  $("#voice").textContent = voiceMode ? "■ Sesli sohbeti durdur" : "◉ Sesli sohbeti başlat";
  if (voiceMode) {
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition) || !("speechSynthesis" in window)) {
      voiceMode = false;
      $("#voice").setAttribute("aria-pressed", "false");
      $("#voice").textContent = "◉ Sesli sohbeti başlat";
      setVoiceStatus("Sesli sohbet için Chrome gibi Web Speech destekli bir tarayıcı gerekli.");
      return;
    }
    setVoiceStatus("Mikrofon izni bekleniyor…");
    startVoiceRecognition();
  } else {
    stopVoiceRecognition();
    voiceSpeaking = false;
    cancelStreamingSpeech();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoiceStatus("Sesli mod kapalı");
  }
});

$("#speakLast")?.addEventListener("click", () => {
  if (!lastAssistantText) {
    setVoiceStatus("Önce ATLAS'tan bir yanıt al.");
    return;
  }
  speakAssistant(lastAssistantText);
});

$("#lang")?.addEventListener("click", () => {
  const language = document.documentElement.lang === "tr" ? "en" : "tr";
  document.documentElement.lang = language;
  setText("#lang", language.toUpperCase());

  add(
    "SYSTEM",
    language === "en"
      ? "Interface language preference switched."
      : "Arayüz tercihi Türkçeye alındı."
  );
});

// PROJECTS

async function loadProjects() {
  try {
    const data = await api("/api/projects");
    const projects = Array.isArray(data) ? data : (data.projects || []);
    const list = $("#projectList");
    if (!list) return;

    list.replaceChildren();

    if (!projects.length) {
      list.textContent = "Henüz proje yok.";
      return;
    }

    projects.forEach(project => {
      const item = document.createElement("div");
      item.className = "projectItem";
      item.textContent =
        `${project.name} · ${(project.files || []).length} dosya`;

      item.addEventListener("click", () => {
        currentProject = project.id;
        $("#projectName").value = project.name || "";
        setText("#projectMsg", "Seçili proje: " + project.name);
      });

      list.append(item);
    });
  } catch (error) {
    setText("#projectList", error.message);
  }
}

$("#newProject")?.addEventListener("click", async () => {
  const name = prompt("Proje adı:");
  if (!name?.trim()) return;

  try {
    const data = await api("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), description: "" })
    });

    const project = data.project || data.projects?.[0] || data;

    currentProject = project.id || null;
    $("#projectName").value = project.name || name.trim();
    setText("#projectMsg", "Proje oluşturuldu.");
    await loadProjects();
  } catch (error) {
    setText("#projectMsg", error.message);
  }
});

$("#saveFile")?.addEventListener("click", async () => {
  if (!currentProject) {
    setText("#projectMsg", "Önce bir proje oluştur veya listeden seç.");
    return;
  }

  const filename = $("#filePath").value.trim();
  const content = $("#fileContent").value;

  if (!filename || !content.trim()) {
    setText("#projectMsg", "Dosya adı ve içerik gerekli.");
    return;
  }

  const form = new FormData();
  form.append(
    "file",
    new Blob([content], { type: "text/plain" }),
    filename.split("/").pop()
  );

  try {
    const data = await api(`/api/projects/${encodeURIComponent(currentProject)}/files`, {
      method: "POST",
      body: form
    });

    setText("#projectMsg", data.message || "Proje dosyası kaydedildi.");
    await loadProjects();
  } catch (error) {
    setText("#projectMsg", error.message);
  }
});

// WEB RESEARCH

$("#doSearch")?.addEventListener("click", async () => {
  const query = $("#query").value.trim();
  if (!query) return;

  setText("#searchResults", "Araştırılıyor...");

  try {
    const data = await api("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });

    const results = data.results || [];
    const container = $("#searchResults");
    container.replaceChildren();

    if (!results.length) {
      container.textContent = data.message || "Sonuç bulunamadı.";
      return;
    }

    results.forEach(result => {
      const div = document.createElement("div");
      div.className = "result";

      const link = document.createElement("a");
      link.href = result.url || "#";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = result.title || "Kaynağı aç";

      const paragraph = document.createElement("p");
      paragraph.textContent = result.content || result.snippet || "";

      div.append(link, paragraph);
      container.append(div);
    });
  } catch (error) {
    setText("#searchResults", error.message);
  }
});

// CODE CHECKER

$("#checkCode")?.addEventListener("click", async () => {
  const code = $("#code").value;
  setText("#checkResult", "Kod kontrol ediliyor...");

  try {
    const data = await api("/api/check-js", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code })
    });

    setText(
      "#checkResult",
      (data.valid ? "VALID ✓\n" : "ERROR ✕\n") +
      (data.message || data.output || data.error || "") +
      (data.note ? "\n" + data.note : "")
    );
  } catch (error) {
    setText("#checkResult", error.message);
  }
});

// ==========================================
// ATLAS AI STUDIO - DYNAMIC AGENT MANAGER
// ==========================================

let atlasAgents = [];
let editingAgentId = null;
let agentBusy = false;

const protectedAgentIds = [
  "coordinator",
  "planner",
  "architect",
  "researcher",
  "builder",
  "analyst",
  "auditor"
];

function isProtectedAgent(agent) {
  return protectedAgentIds.includes(String(agent.id));
}

function updateAgentStats() {
  setText("#agentCount", atlasAgents.length);

  setText(
    "#customAgentCount",
    atlasAgents.filter(agent => !isProtectedAgent(agent)).length
  );

  setText(
    "#selectedAgentCount",
    $$("#agentChecks input:checked").length
  );
}

function renderAgents() {
  const grid = $("#agentGrid");
  const checks = $("#agentChecks");
  const sidebar = $("#sidebarAgents");

  if (!grid || !checks) return;

  grid.replaceChildren();
  checks.replaceChildren();

  if (sidebar) sidebar.replaceChildren();

  if (!atlasAgents.length) {
    grid.textContent = "Henüz ajan bulunamadı.";
    checks.textContent = "Önce bir ajan oluştur.";
    updateAgentStats();
    return;
  }

  atlasAgents.forEach((agent, index) => {
    const protectedAgent = isProtectedAgent(agent);

    // AGENT CARD
    const card = document.createElement("div");
    card.className = "agentCard";

    const number = document.createElement("div");
    number.className = "agentMeta";
    number.textContent =
      `AGENT ${String(index + 1).padStart(2, "0")} · ` +
      (protectedAgent ? "SYSTEM AGENT" : "CUSTOM AGENT");

    const title = document.createElement("h3");
    title.textContent = agent.name || "İsimsiz ajan";

    const role = document.createElement("div");
    role.className = "agentMeta";
    role.textContent = agent.role || "Uzman ajan";

    const description = document.createElement("p");
    description.textContent =
      agent.description || "Bu ajan için açıklama bulunmuyor.";

    card.append(number, title, role, description);

    const actions = document.createElement("div");
    actions.className = "agentActions";

    if (!protectedAgent) {
      const edit = document.createElement("button");
      edit.textContent = "Düzenle";
      edit.addEventListener("click", () => editAgent(agent));

      const remove = document.createElement("button");
      remove.textContent = "Sil";
      remove.className = "dangerBtn";
      remove.addEventListener("click", () => deleteAgent(agent));

      actions.append(edit, remove);
    } else {
      const badge = document.createElement("span");
      badge.className = "agentMeta";
      badge.textContent = "Sistem ajanı · Korunuyor";
      actions.append(badge);
    }

    card.append(actions);
    grid.append(card);

    // AGENT CHECKBOX
    const label = document.createElement("label");
    label.className = "agentCheck";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = agent.id;

    checkbox.addEventListener("change", updateAgentStats);

    const checkName = document.createElement("span");
    checkName.textContent = agent.name || agent.id;

    label.append(checkbox, checkName);
    checks.append(label);

    // SIDEBAR AGENT
    if (sidebar) {
      const sideAgent = document.createElement("div");
      sideAgent.className = "agent";

      const sideNumber = document.createElement("i");
      sideNumber.textContent = String(index + 1).padStart(2, "0");

      const sideInfo = document.createElement("div");
      const sideName = document.createElement("b");
      sideName.textContent = agent.name || agent.id;

      const sideRole = document.createElement("small");
      sideRole.textContent = agent.role || "Uzman ajan";

      sideInfo.append(sideName, sideRole);
      sideAgent.append(sideNumber, sideInfo);
      sidebar.append(sideAgent);
    }
  });

  updateAgentStats();
}

async function loadAgents() {
  const grid = $("#agentGrid");

  if (grid) grid.textContent = "Ajanlar yükleniyor...";

  try {
    const data = await api("/api/agents");

    atlasAgents = Array.isArray(data)
      ? data
      : (data.agents || []);

    renderAgents();
  } catch (error) {
    if (grid) {
      grid.textContent = "Ajanlar yüklenemedi: " + error.message;
    }
  }
}

function resetAgentForm() {
  editingAgentId = null;

  $("#agentId").value = "";
  $("#agentName").value = "";
  $("#agentRole").value = "";
  $("#agentDescription").value = "";
  $("#agentInstructions").value = "";

  setText("#agentFormTitle", "＋ Yeni uzman ajan oluştur");
  setText("#saveAgent", "Ajanı oluştur");
  setText("#agentFormMessage", "");

  $("#cancelAgentEdit").hidden = true;
}

function editAgent(agent) {
  if (isProtectedAgent(agent)) return;

  editingAgentId = agent.id;

  $("#agentId").value = agent.id;
  $("#agentName").value = agent.name || "";
  $("#agentRole").value = agent.role || "";
  $("#agentDescription").value = agent.description || "";
  $("#agentInstructions").value = agent.instructions || "";

  setText("#agentFormTitle", "✎ Uzman ajanı düzenle");
  setText("#saveAgent", "Değişiklikleri kaydet");
  setText("#agentFormMessage", "Düzenleme modu açık.");

  $("#cancelAgentEdit").hidden = false;

  $("#agentName").focus();
  $("#studio").scrollTo({ top: 0, behavior: "smooth" });
}

$("#cancelAgentEdit")?.addEventListener("click", resetAgentForm);

$("#saveAgent")?.addEventListener("click", async () => {
  if (agentBusy) return;

  const name = $("#agentName").value.trim();
  const role = $("#agentRole").value.trim();
  const description = $("#agentDescription").value.trim();
  const instructions = $("#agentInstructions").value.trim();

  if (!name || !role) {
    setText("#agentFormMessage", "Ajan adı ve rolü zorunludur.");
    return;
  }

  agentBusy = true;
  $("#saveAgent").disabled = true;

  const payload = {
    name,
    role,
    description,
    instructions
  };

  try {
    if (editingAgentId) {
      await api(`/api/agents/${encodeURIComponent(editingAgentId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      setText("#agentFormMessage", "Ajan güncellendi.");
    } else {
      await api("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      setText("#agentFormMessage", "Yeni ajan oluşturuldu.");
    }

    resetAgentForm();
    await loadAgents();
  } catch (error) {
    setText("#agentFormMessage", error.message);
  } finally {
    agentBusy = false;
    $("#saveAgent").disabled = false;
  }
});

async function deleteAgent(agent) {
  if (isProtectedAgent(agent) || agentBusy) return;

  const confirmed = confirm(
    `"${agent.name}" ajanını silmek istediğine emin misin?`
  );

  if (!confirmed) return;

  agentBusy = true;

  try {
    await api(`/api/agents/${encodeURIComponent(agent.id)}`, {
      method: "DELETE"
    });

    await loadAgents();
    setText("#agentFormMessage", "Ajan silindi.");
  } catch (error) {
    setText("#agentFormMessage", error.message);
  } finally {
    agentBusy = false;
  }
}

$("#refreshAgents")?.addEventListener("click", loadAgents);

// MULTI-AGENT EXECUTION

$("#runAgents")?.addEventListener("click", async () => {
  if (agentBusy) return;

  const task = $("#teamTask").value.trim();

  const agentIds = Array.from(
    $$("#agentChecks input:checked")
  ).map(input => input.value);

  if (!task) {
    setText("#teamResult", "Önce görev tanımını yaz.");
    return;
  }

  if (!agentIds.length) {
    setText("#teamResult", "En az bir ajan seçmelisin.");
    return;
  }

  if (agentIds.length > 6) {
    setText("#teamResult", "En fazla 6 ajan seçebilirsin.");
    return;
  }

  agentBusy = true;
  $("#runAgents").disabled = true;
  setText("#runAgents", "Ajanlar çalışıyor...");

  const resultBox = $("#teamResult");
  resultBox.replaceChildren();

  const loading = document.createElement("div");
  loading.className = "agentOutput";
  loading.textContent = "Ajan takımı görevi yürütüyor. Lütfen bekle...";
  resultBox.append(loading);

  try {
    const data = await api("/api/agents/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task,
        agentIds
      })
    });

    resultBox.replaceChildren();

    const results = data.results || data.outputs || [];

    if (Array.isArray(results) && results.length) {
      results.forEach((result, index) => {
        const output = document.createElement("div");
        output.className = "agentOutput";

        const heading = document.createElement("strong");
        heading.textContent =
          result.agentName ||
          result.name ||
          `Ajan ${index + 1}`;

        const content = document.createElement("div");
        content.textContent =
          result.output ||
          result.response ||
          result.result ||
          (typeof result === "string"
            ? result
            : JSON.stringify(result, null, 2));

        output.append(heading, content);
        resultBox.append(output);
      });
    }

    if (data.answer) {
      const finalOutput = document.createElement("div");
      finalOutput.className = "agentOutput";

      const heading = document.createElement("strong");
      heading.textContent = "ATLAS COORDINATOR";

      const content = document.createElement("div");
      content.textContent = data.answer;

      finalOutput.append(heading, content);
      resultBox.append(finalOutput);
    }

    if (!results.length && !data.answer) {
      const output = document.createElement("div");
      output.className = "agentOutput";
      output.textContent = JSON.stringify(data, null, 2);
      resultBox.append(output);
    }
  } catch (error) {
    resultBox.replaceChildren();

    const output = document.createElement("div");
    output.className = "agentOutput";
    output.textContent = "Görev başarısız: " + error.message;

    resultBox.append(output);
  } finally {
    agentBusy = false;
    $("#runAgents").disabled = false;
    setText("#runAgents", "Seçili ajanları çalıştır");
    updateAgentStats();
  }
});


// --------------------------------------------------
// API CENTER
// --------------------------------------------------
async function refreshApiCenter() {
  try {
    const me = await api("/api/auth/me");
    const user = me.user || me;
    const accountRole = user.role === "developer" ? "Developer hesabı" : user.role === "admin" ? "Yönetici hesabı" : "Standart hesap";
    setText("#profileUserLabel", user.username || "Hesabım");
    setText("#profileRoleLabel", accountRole);
    setText("#profileMenuName", user.username || "ATLAS hesabı");
    setText("#profileMenuRole", accountRole);
    document.querySelectorAll(".profileAvatar").forEach(el => { el.textContent = user.username ? user.username.slice(0,1).toUpperCase() : "A"; });
    setText("#authMessage", user.username ? `Giriş yapıldı: ${user.username}` : "Oturum açık.");
    if ($("#authLogout")) $("#authLogout").hidden = false;
    if ($("#apiAuthPanel")) $("#apiAuthPanel").classList.add("authenticated");
    const [keys, usage, statusData] = await Promise.all([
      api("/api/keys"), api("/api/usage"), api("/api/status")
    ]);
    const keyList = keys.keys || [];
    setText("#apiKeyCount", keyList.filter(k => !k.revoked_at).length);
    setText("#apiRequestCount", usage.totals?.requests ?? 0);
    setText("#apiProvider", statusData.provider || "—");
    const list = $("#apiKeysList");
    list.replaceChildren();
    if (!keyList.length) list.textContent = "Henüz API anahtarın yok.";
    keyList.forEach(k => {
      const row = document.createElement("div"); row.className = "keyRow";
      const info = document.createElement("div");
      const name = document.createElement("strong"); name.textContent = k.name;
      const meta = document.createElement("small");
      meta.textContent = `${k.key_prefix}… · ${k.environment.toUpperCase()} · ${k.revoked_at ? "İptal edildi" : "Aktif"}`;
      info.append(name, meta);
      row.append(info);
      if (!k.revoked_at) {
        const revoke = document.createElement("button"); revoke.textContent = "İptal et";
        revoke.addEventListener("click", async () => {
          if (!confirm("Bu API anahtarı iptal edilsin mi? Bu işlem geri alınamaz.")) return;
          try { await api(`/api/keys/${encodeURIComponent(k.id)}`, {method:"DELETE"}); await refreshApiCenter(); }
          catch(e) { setText("#authMessage", e.message); }
        }); row.append(revoke);
      }
      list.append(row);
    });
  } catch (e) {
    setText("#authMessage", "Giriş gerekli: " + e.message);
    setText("#apiKeysList", "API anahtarlarını görmek için giriş yap.");
  }
}

async function authAction(mode) {
  const username = $("#authUsername").value.trim();
  const email = $("#authEmail").value.trim();
  const password = $("#authPassword").value;
  if (!username || !password || (mode === "register" && !email)) {
    setText("#authMessage", "Kullanıcı adı, şifre ve kayıt için e-posta gerekli."); return;
  }
  try {
    const data = await api(`/api/auth/${mode}`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({username,email,password})
    });
    setText("#authMessage", data.message || "İşlem başarılı.");
    await refreshApiCenter();
  } catch(e) { setText("#authMessage", e.message); }
}

$("#authLogin")?.addEventListener("click", () => authAction("login"));
$("#authRegister")?.addEventListener("click", () => authAction("register"));
$("#authLogout")?.addEventListener("click", async () => {
  try { await api("/api/auth/logout", {method:"POST"}); setText("#authMessage", "Oturum kapatıldı."); $("#authLogout").hidden=true; }
  catch(e) { setText("#authMessage", e.message); }
});
$("#createApiKey")?.addEventListener("click", async () => {
  const name = $("#apiKeyName").value.trim();
  if (!name) { setText("#authMessage", "Önce anahtara bir isim ver."); return; }
  try {
    const data = await api("/api/keys", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,environment:$("#apiKeyEnvironment").value})});
    const box = $("#newApiKey"); box.hidden=false; box.replaceChildren();
    const strong = document.createElement("strong"); strong.textContent="Yeni API anahtarın (yalnızca şimdi gösterilir):";
    const code = document.createElement("p"); code.textContent=data.key;
    const copy = document.createElement("button"); copy.textContent="Anahtarı kopyala";
    copy.addEventListener("click", async()=>{await navigator.clipboard.writeText(data.key);copy.textContent="Kopyalandı";});
    box.append(strong,code,copy); await refreshApiCenter();
  } catch(e) { setText("#authMessage", e.message); }
});

// Show whether Google sign-in is configured on the server.
fetch("/api/auth/google/status").then(r => r.json()).then(status => {
  const link = document.querySelector(".googleAuth");
  if (!link) return;
  if (!status.enabled) {
    link.classList.add("isUnavailable");
    link.setAttribute("aria-disabled", "true");
    link.title = "Google OAuth bilgileri Railway ortam değişkenlerine eklenmeli.";
    link.addEventListener("click", event => {
      event.preventDefault();
      setText("#authMessage", "Google girişi için GOOGLE_CLIENT_ID ve GOOGLE_CLIENT_SECRET değerleri Railway'e eklenmeli.");
    });
  }
}).catch(() => {});

// OAuth callback feedback; never expose provider tokens in the browser URL.
(() => {
  const params = new URLSearchParams(window.location.search);
  const error = params.get("authError");
  if (params.get("auth") === "google_success") setText("#authMessage", "Google hesabınla giriş başarılı.");
  if (error) {
    const messages = {
      google_not_configured: "Google girişi henüz sunucuda yapılandırılmadı.",
      google_state_invalid: "Google oturum doğrulaması başarısız. Tekrar dene.",
      google_cancelled: "Google girişi iptal edildi.",
      account_disabled: "Bu hesap devre dışı bırakılmış.",
      google_failed: "Google ile giriş tamamlanamadı. Sunucu ayarlarını kontrol edin.",
      session_error: "Oturum oluşturulamadı. Tekrar dene."
    };
    setText("#authMessage", messages[error] || "Giriş tamamlanamadı.");
  }
  if (error || params.has("auth")) {
    document.querySelector('[data-tab="apicenter"]')?.click();
    window.history.replaceState({}, document.title, window.location.pathname);
  }
})();

const originalSwitchTab = switchTab;
switchTab = function(id) { originalSwitchTab(id); if (id === "apicenter") refreshApiCenter(); };

/* ATLAS 8.2 navigation and workspace interactions */
(() => {
  const sidebar=document.getElementById("atlasSidebar"),palette=document.getElementById("commandPalette"),input=document.getElementById("commandInput"),results=document.getElementById("commandResults");
  const closePalette=()=>{if(palette)palette.hidden=true};
  const renderCommands=q=>{
    if(!results)return;
    const query=(q||"").trim().toLocaleLowerCase("tr-TR");
    const items=[...document.querySelectorAll("#atlasSidebar .nav[data-tab]")].filter(n=>n.textContent.trim().toLocaleLowerCase("tr-TR").includes(query));
    results.replaceChildren();
    if(!items.length){const empty=document.createElement("div");empty.className="commandEmpty";empty.textContent="Eşleşen araç bulunamadı.";results.append(empty);return;}
    items.forEach((item,i)=>{const b=document.createElement("button");b.type="button";b.className="commandResult"+(i===0?" selected":"");const icon=item.querySelector("svg")?.cloneNode(true);if(icon)b.append(icon);const label=document.createElement("span");label.textContent=item.textContent.trim();b.append(label);const hint=document.createElement("small");hint.textContent="Aç ↗";b.append(hint);b.addEventListener("click",()=>{item.click();closePalette();sidebar?.classList.remove("menuOpen")});results.append(b)});
  };
  const openPalette=()=>{if(!palette)return;palette.hidden=false;renderCommands(input?.value||"");requestAnimationFrame(()=>input?.focus())};
  document.getElementById("commandSearch")?.addEventListener("click",openPalette);
  document.getElementById("railCommandOpen")?.addEventListener("click",openPalette);
  input?.addEventListener("input",()=>renderCommands(input.value));
  palette?.addEventListener("click",e=>{if(e.target===palette)closePalette()});
  const profileToggle=document.getElementById("profileToggle"),profileMenu=document.getElementById("profileMenu");
  profileToggle?.addEventListener("click",()=>{const isOpen=profileMenu?.hidden===false;if(profileMenu)profileMenu.hidden=isOpen;profileToggle.setAttribute("aria-expanded",String(!isOpen))});
  document.addEventListener("click",e=>{if(profileMenu&&!profileMenu.hidden&&!e.target.closest(".profileWrap")){profileMenu.hidden=true;profileToggle?.setAttribute("aria-expanded","false")}});
  document.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openPalette()}
    if(e.key==="Escape"){closePalette();if(profileMenu)profileMenu.hidden=true;profileToggle?.setAttribute("aria-expanded","false")}
    if(!palette||palette.hidden)return;
    if(e.key==="Enter"){e.preventDefault();results?.querySelector(".commandResult.selected")?.click()}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const buttons=[...results.querySelectorAll(".commandResult")];if(!buttons.length)return;const at=buttons.findIndex(b=>b.classList.contains("selected"));buttons.forEach(b=>b.classList.remove("selected"));const next=(at+(e.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length;buttons[next].classList.add("selected");buttons[next].scrollIntoView({block:"nearest"})}
  });
  document.getElementById("openMenu")?.addEventListener("click",()=>sidebar?.classList.add("menuOpen"));
  document.getElementById("closeMenu")?.addEventListener("click",()=>sidebar?.classList.remove("menuOpen"));
  document.querySelectorAll("#atlasSidebar .nav").forEach(n=>n.addEventListener("click",()=>sidebar?.classList.remove("menuOpen")));
  document.querySelectorAll(".sidebarSectionTitle").forEach(title=>{
    title.tabIndex=0;title.setAttribute("role","button");title.setAttribute("aria-expanded","true");
    const toggle=()=>{const section=title.closest(".sidebarSection");if(!section)return;section.classList.toggle("isCollapsed");title.setAttribute("aria-expanded",String(!section.classList.contains("isCollapsed")))};
    title.addEventListener("click",toggle);title.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle()}});
  });
})();
