
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

let file = null;
let currentProject = null;
let busy = false;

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
    const connected = data.connected === true ||
      (data.status === "online" && data.provider);

    setText(
      "#connection",
      connected
        ? `${data.provider || "API"} · ${data.model || "Bağlandı"}`
        : "API · Kontrol ediliyor"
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

  const form = new FormData();
  form.append("message", message);
  form.append("agentMode", $("#mode")?.value === "team" ? "true" : "false");
  form.append("useWeb", $("#useWeb")?.checked ? "true" : "false");

  if (file) form.append("file", file);

  try {
    const data = await api("/api/chat", {
      method: "POST",
      body: form
    });

    wait?.remove();

    if (data.plan) add("01 · PLANNER / ARCHITECT", data.plan);
    if (data.build) add("02 · BUILDER", data.build);
    if (data.analysis) add("03 · ANALYST", data.analysis);
    if (data.audit) add("04 · AUDITOR", data.audit);

    if (data.answer) {
      add("ATLAS", data.answer);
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

$("#voice")?.addEventListener("click", () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!Recognition) {
    add("VOICE", "Tarayıcın ses tanımayı desteklemiyor.");
    return;
  }

  const recognition = new Recognition();
  recognition.lang = "tr-TR";
  recognition.onresult = event => {
    $("#prompt").value += ($("#prompt").value ? " " : "") +
      event.results[0][0].transcript;
  };

  recognition.onerror = () => add("VOICE", "Ses tanıma başarısız oldu.");
  recognition.start();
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
