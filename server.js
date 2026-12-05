
/**
 * ATLAS AI V0.7
 * Advanced AI Command Center
 * Node.js 20+ | CommonJS
 */

require("dotenv").config();

const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const PROJECTS_FILE = path.join(DATA_DIR, "projects.json");

app.disable("x-powered-by");
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// --------------------------------------------------
// SECURITY
// --------------------------------------------------

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

const requestCounts = new Map();

app.use("/api", (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const record = requestCounts.get(ip);

  if (!record || now > record.reset) {
    requestCounts.set(ip, {
      count: 1,
      reset: now + 60_000
    });
    return next();
  }

  record.count++;

  if (record.count > 100) {
    return res.status(429).json({
      success: false,
      error: "Çok fazla istek gönderildi. Biraz bekleyin."
    });
  }

  next();
});

setInterval(() => {
  const now = Date.now();

  for (const [ip, record] of requestCounts) {
    if (now > record.reset) requestCounts.delete(ip);
  }
}, 60_000).unref();

// --------------------------------------------------
// FILE STORAGE
// --------------------------------------------------

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(PROJECTS_FILE)) {
  fs.writeFileSync(PROJECTS_FILE, "[]");
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024
  }
});

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const CONFIG = {
  provider: (process.env.ATLAS_PROVIDER || "openai").toLowerCase(),
  groqKey: process.env.GROQ_API_KEY,
groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
  openaiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
  geminiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
  anthropicKey: process.env.ANTHROPIC_API_KEY,
  anthropicModel: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest",
  tavilyKey: process.env.TAVILY_API_KEY
};

// --------------------------------------------------
// AGENT SYSTEM
// --------------------------------------------------

const AGENTS = [
  {
    id: "coordinator",
    name: "ATLAS Coordinator",
    role: "Main AI coordinator",
    description: "Coordinates tasks and combines agent results."
  },
  {
    id: "planner",
    name: "Planner",
    role: "Strategic planning",
    description: "Breaks complex tasks into clear steps."
  },
  {
    id: "architect",
    name: "Architect",
    role: "System architecture",
    description: "Designs software systems and technical structures."
  },
  {
    id: "researcher",
    name: "Researcher",
    role: "Research and information",
    description: "Analyzes information and identifies useful sources."
  },
  {
    id: "builder",
    name: "Builder",
    role: "Development",
    description: "Creates code, applications and technical solutions."
  },
  {
    id: "analyst",
    name: "Analyst",
    role: "Analysis",
    description: "Reviews results, logic and possible improvements."
  },
  {
    id: "auditor",
    name: "Auditor",
    role: "Quality and security",
    description: "Checks for errors, risks and missing requirements."
  }
];

const SYSTEM_PROMPT = `
You are ATLAS AI V0.7, a multilingual advanced AI assistant.

Your responsibilities:
- Answer questions clearly and accurately.
- Help with software development and technical problem solving.
- Plan complex projects.
- Analyze documents and uploaded files.
- Explain your reasoning in a useful, concise way.
- Respond in the user's language.
- Never claim that you performed an action that you did not perform.
- Never invent research results, sources or test results.
- When uncertain, clearly state the uncertainty.
`;

// --------------------------------------------------
// PROVIDER: OPENAI
// --------------------------------------------------

async function askOpenAI(messages, image) {
  if (!CONFIG.openaiKey) {
    throw new Error("OPENAI_API_KEY ayarlanmamış.");
  }

  const formattedMessages = messages.map((message, index) => {
    if (index === 0) {
      return {
        role: "system",
        content: message.content
      };
    }

    if (index === messages.length - 1 && image) {
      return {
        role: "user",
        content: [
          { type: "text", text: message.content },
          {
            type: "image_url",
            image_url: {
              url: `data:${image.mime};base64,${image.data}`
            }
          }
        ]
      };
    }

    return {
      role: message.role,
      content: message.content
    };
  });

  const response = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${CONFIG.openaiKey}`
      },
      body: JSON.stringify({
        model: CONFIG.openaiModel,
        messages: formattedMessages,
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(120000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "OpenAI API hatası."
    );
  }

  return data.choices?.[0]?.message?.content || "";
}

// --------------------------------------------------
// PROVIDER: GEMINI
// --------------------------------------------------

async function askGemini(messages, image) {
  if (!CONFIG.geminiKey) {
    throw new Error("GEMINI_API_KEY ayarlanmamış.");
  }

  const prompt = messages
    .map(m => `${m.role}: ${m.content}`)
    .join("\n\n");

  const parts = [{ text: prompt }];

  if (image) {
    parts.push({
      inline_data: {
        mime_type: image.mime,
        data: image.data
      }
    });
  }

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${CONFIG.geminiModel}:generateContent?key=${CONFIG.geminiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192
      }
    }),
    signal: AbortSignal.timeout(120000)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Gemini API hatası."
    );
  }

  return data.candidates?.[0]?.content?.parts
    ?.map(part => part.text || "")
    .join("") || "";
}

// --------------------------------------------------
// PROVIDER: ANTHROPIC
// --------------------------------------------------

async function askAnthropic(messages, image) {
  if (!CONFIG.anthropicKey) {
    throw new Error("ANTHROPIC_API_KEY ayarlanmamış.");
  }

  const conversation = messages
    .filter(m => m.role !== "system")
    .map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content
    }));

  if (image && conversation.length) {
    const last = conversation[conversation.length - 1];

    last.content = [
      { type: "text", text: last.content },
      {
        type: "image",
        source: {
          type: "base64",
          media_type: image.mime,
          data: image.data
        }
      }
    ];
  }

  const system = messages.find(m => m.role === "system")?.content
    || SYSTEM_PROMPT;

  const response = await fetch(
    "https://api.anthropic.com/v1/messages",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CONFIG.anthropicKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: CONFIG.anthropicModel,
        max_tokens: 8192,
        system,
        messages: conversation
      }),
      signal: AbortSignal.timeout(120000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Anthropic API hatası."
    );
  }

  return data.content
    ?.filter(item => item.type === "text")
    .map(item => item.text)
    .join("") || "";
}

async function askGroq(messages) {
  if (!CONFIG.groqKey) {
    throw new Error("GROQ_API_KEY ayarlanmamış.");
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${CONFIG.groqKey}`
      },
      body: JSON.stringify({
        model: CONFIG.groqModel,
        messages,
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(120000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Groq API hatası.");
  }

  return data.choices?.[0]?.message?.content || "";
}

// --------------------------------------------------
// AI PROVIDER ROUTER
// --------------------------------------------------


async function askAI(messages, image = null) {
  switch (CONFIG.provider) {
    case "openai":
      return askOpenAI(messages, image);

    case "gemini":
      return askGemini(messages, image);

    case "anthropic":
      return askAnthropic(messages, image);

    case "groq":
      return askGroq(messages, image);

    default:
      throw new Error(
        "Geçersiz ATLAS_PROVIDER. openai, gemini, anthropic veya groq kullanın."
      );
  }
}


// --------------------------------------------------
// WEB RESEARCH
// --------------------------------------------------

async function searchWeb(query) {
  if (!CONFIG.tavilyKey) {
    return {
      available: false,
      results: [],
      message: "Tavily API anahtarı ayarlanmamış."
    };
  }

  const response = await fetch(
    "https://api.tavily.com/search",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        api_key: CONFIG.tavilyKey,
        query,
        search_depth: "basic",
        max_results: 5
      }),
      signal: AbortSignal.timeout(30000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Web araştırma hatası."
    );
  }

  return {
    available: true,
    results: (data.results || []).map(item => ({
      title: item.title,
      url: item.url,
      content: item.content,
      score: item.score
    }))
  };
}

// --------------------------------------------------
// PROJECT STORAGE
// --------------------------------------------------

function readProjects() {
  try {
    return JSON.parse(
      fs.readFileSync(PROJECTS_FILE, "utf8")
    );
  } catch {
    return [];
  }
}

function saveProjects(projects) {
  fs.writeFileSync(
    PROJECTS_FILE,
    JSON.stringify(projects, null, 2)
  );
}

function safeProjectId(id) {
  return /^[a-zA-Z0-9_-]{1,80}$/.test(id);
}

function getProject(id) {
  return readProjects().find(project => project.id === id);
}

// --------------------------------------------------
// HEALTH AND STATUS
// --------------------------------------------------

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    name: "ATLAS AI",
    version: "0.7.0",
    status: "online",
    provider: CONFIG.provider,
    model:
      CONFIG.provider === "openai" ? CONFIG.openaiModel :
      CONFIG.provider === "gemini" ? CONFIG.geminiModel :
      CONFIG.anthropicModel,
    agents: AGENTS.length,
    capabilities: [
      "multilingual-chat",
      "multi-agent",
      "project-management",
      "document-analysis",
      "image-analysis",
      "web-research",
      "code-analysis"
    ]
  });
});

app.get("/api/agents", (req, res) => {
  res.json({
    success: true,
    agents: AGENTS
  });
});

// --------------------------------------------------
// PROJECT API
// --------------------------------------------------

app.get("/api/projects", (req, res) => {
  res.json({
    success: true,
    projects: readProjects()
  });
});

app.post("/api/projects", (req, res) => {
  const name = String(req.body.name || "").trim();

  if (!name || name.length > 120) {
    return res.status(400).json({
      success: false,
      error: "Geçerli bir proje adı girin."
    });
  }

  const projects = readProjects();

  const project = {
    id: crypto.randomUUID(),
    name,
    description: String(req.body.description || ""),
    files: [],
    memory: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  projects.push(project);
  saveProjects(projects);

  res.status(201).json({
    success: true,
    project
  });
});

app.get("/api/projects/:id", (req, res) => {
  const project = getProject(req.params.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  res.json({
    success: true,
    project
  });
});

app.delete("/api/projects/:id", (req, res) => {
  const projects = readProjects();
  const updated = projects.filter(
    project => project.id !== req.params.id
  );

  if (updated.length === projects.length) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  saveProjects(updated);

  res.json({ success: true });
});

// --------------------------------------------------
// PROJECT MEMORY
// --------------------------------------------------

app.get("/api/projects/:id/memory", (req, res) => {
  const project = getProject(req.params.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  res.json({
    success: true,
    memory: project.memory || []
  });
});

app.post("/api/projects/:id/memory", (req, res) => {
  const projects = readProjects();
  const project = projects.find(
    p => p.id === req.params.id
  );

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  const content = String(req.body.content || "").trim();

  if (!content || content.length > 10000) {
    return res.status(400).json({
      success: false,
      error: "Geçerli bir hafıza içeriği girin."
    });
  }

  project.memory = project.memory || [];
  project.memory.push({
    id: crypto.randomUUID(),
    content,
    createdAt: new Date().toISOString()
  });

  project.updatedAt = new Date().toISOString();
  saveProjects(projects);

  res.json({
    success: true,
    memory: project.memory
  });
});

// --------------------------------------------------
// PROJECT FILES
// --------------------------------------------------

app.get("/api/projects/:id/files", (req, res) => {
  const project = getProject(req.params.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  res.json({
    success: true,
    files: project.files || []
  });
});

app.post(
  "/api/projects/:id/files",
  upload.single("file"),
  (req, res) => {
    const projects = readProjects();
    const project = projects.find(
      p => p.id === req.params.id
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Proje bulunamadı."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Dosya yüklenmedi."
      });
    }

    const file = {
      id: crypto.randomUUID(),
      name: path.basename(req.file.originalname),
      mime: req.file.mimetype,
      size: req.file.size,
      data: req.file.buffer.toString("base64"),
      createdAt: new Date().toISOString()
    };

    project.files = project.files || [];
    project.files.push(file);
    project.updatedAt = new Date().toISOString();

    saveProjects(projects);

    res.status(201).json({
      success: true,
      file: {
        id: file.id,
        name: file.name,
        mime: file.mime,
        size: file.size
      }
    });
  }
);

app.get("/api/projects/:id/files/:fileId", (req, res) => {
  const project = getProject(req.params.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  const file = (project.files || []).find(
    f => f.id === req.params.fileId
  );

  if (!file) {
    return res.status(404).json({
      success: false,
      error: "Dosya bulunamadı."
    });
  }

  res.json({
    success: true,
    file: {
      id: file.id,
      name: file.name,
      mime: file.mime,
      size: file.size,
      data: file.data
    }
  });
});

app.delete("/api/projects/:id/files/:fileId", (req, res) => {
  const projects = readProjects();
  const project = projects.find(
    p => p.id === req.params.id
  );

  if (!project) {
    return res.status(404).json({
      success: false,
      error: "Proje bulunamadı."
    });
  }

  project.files = (project.files || []).filter(
    f => f.id !== req.params.fileId
  );

  project.updatedAt = new Date().toISOString();
  saveProjects(projects);

  res.json({ success: true });
});

// --------------------------------------------------
// DOCUMENT EXTRACTION
// --------------------------------------------------

async function extractFileText(file) {
  if (!file) return "";

  const mime = file.mimetype || "";
  const name = file.originalname || "";
  const buffer = file.buffer;

  if (
    mime === "application/pdf" ||
    name.toLowerCase().endsWith(".pdf")
  ) {
    const parsed = await pdfParse(buffer);
    return parsed.text.slice(0, 50000);
  }

  if (
    mime.startsWith("text/") ||
    /\.(txt|md|js|jsx|ts|tsx|json|html|css|py|java|c|cpp|sql)$/i.test(name)
  ) {
    return buffer.toString("utf8").slice(0, 50000);
  }

  return "";
}

// --------------------------------------------------
// WEB SEARCH API
// --------------------------------------------------

app.post("/api/search", async (req, res) => {
  try {
    const query = String(req.body.query || "").trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        error: "Arama metni gerekli."
      });
    }

    const result = await searchWeb(query);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post("/api/research", async (req, res) => {
  try {
    const query = String(req.body.query || "").trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        error: "Araştırma konusu gerekli."
      });
    }

    const research = await searchWeb(query);

    if (!research.available) {
      return res.status(400).json({
        success: false,
        error: research.message
      });
    }

    const sources = research.results
      .map((item, index) =>
        `${index + 1}. ${item.title}\n${item.url}\n${item.content}`
      )
      .join("\n\n");

    const answer = await askAI([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content:
          `Aşağıdaki kaynakları kullanarak araştırma yap.\n` +
          `Kaynaklarda bulunmayan bilgileri uydurma.\n\n` +
          `KONU: ${query}\n\nKAYNAKLAR:\n${sources}`
      }
    ]);

    res.json({
      success: true,
      query,
      answer,
      sources: research.results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// --------------------------------------------------
// JAVASCRIPT SYNTAX CHECK
// --------------------------------------------------

app.post("/api/check-js", (req, res) => {
  try {
    const code = String(req.body.code || "");

    if (!code || code.length > 100000) {
      return res.status(400).json({
        success: false,
        error: "Kod boş veya çok uzun."
      });
    }

    // Compile only. Never execute submitted code.
    new (require("vm").Script)(code);

    res.json({
      success: true,
      valid: true,
      message: "JavaScript sözdizimi geçerli."
    });
  } catch (error) {
    res.json({
      success: true,
      valid: false,
      error: error.message
    });
  }
});

// --------------------------------------------------
// MULTI-AGENT CHAT
// --------------------------------------------------

app.post("/api/chat", upload.single("file"), async (req, res) => {
  try {
    const message = String(
      req.body.message || req.body.prompt || ""
    ).trim();

    if (!message && !req.file) {
      return res.status(400).json({
        success: false,
        error: "Mesaj veya dosya gerekli."
      });
    }

    if (message.length > 30000) {
      return res.status(400).json({
        success: false,
        error: "Mesaj çok uzun."
      });
    }

    let fileText = "";
    let image = null;

    if (req.file) {
      const mime = req.file.mimetype || "";

      if (mime.startsWith("image/")) {
        image = {
          mime,
          data: req.file.buffer.toString("base64")
        };
      } else {
        fileText = await extractFileText(req.file);
      }
    }

    const fullMessage = [
      message,
      fileText
        ? `\n\nDOSYA İÇERİĞİ:\n${fileText}`
        : ""
    ].join("");

    const useWeb =
      req.body.useWeb === true ||
      req.body.useWeb === "true";

    let webResults = [];

    if (useWeb && message) {
      const research = await searchWeb(message);
      webResults = research.results || [];
    }

    const projectId = req.body.projectId;
    let projectContext = "";

    if (projectId && safeProjectId(projectId)) {
      const project = getProject(projectId);

      if (project) {
        projectContext =
          "\n\nPROJE: " + project.name +
          "\nAÇIKLAMA: " + (project.description || "") +
          "\nPROJE HAFIZASI:\n" +
          (project.memory || [])
            .map(item => item.content)
            .join("\n");
      }
    }

    const sourceContext = webResults.length
      ? "\n\nWEB KAYNAKLARI:\n" +
        webResults.map((item, index) =>
          `${index + 1}. ${item.title}\n${item.url}\n${item.content}`
        ).join("\n\n")
      : "";

    const conversation = [
      {
        role: "system",
        content: SYSTEM_PROMPT + projectContext
      },
      {
        role: "user",
        content: fullMessage + sourceContext
      }
    ];

    const agentMode =
      req.body.agentMode === true ||
      req.body.agentMode === "true";

    let answer;
    let agentResults = [];

    if (agentMode) {
      // Multi-agent mode uses several AI calls.
      // Each call may use API credits.

      const selectedAgents = [
        "planner",
        "architect",
        "analyst",
        "auditor"
      ];

      for (const agentId of selectedAgents) {
        const agent = AGENTS.find(a => a.id === agentId);

        const result = await askAI([
          {
            role: "system",
            content:
              SYSTEM_PROMPT +
              `\nYou are the ATLAS ${agent.name} agent. ` +
              `Your specialty is ${agent.role}. ` +
              `${agent.description} ` +
              `Analyze the task from your specialty.`
          },
          {
            role: "user",
            content: fullMessage + sourceContext
          }
        ], image);

        agentResults.push({
          id: agent.id,
          name: agent.name,
          result
        });
      }

      const combined = agentResults.map(agent =>
        `AGENT: ${agent.name}\n${agent.result}`
      ).join("\n\n");

      answer = await askAI([
        {
          role: "system",
          content:
            SYSTEM_PROMPT +
            "\nYou are the ATLAS Coordinator. " +
            "Combine the agent analyses into one useful answer. " +
            "Remove contradictions and do not invent facts."
        },
        {
          role: "user",
          content:
            `USER REQUEST:\n${fullMessage}\n\n` +
            `AGENT ANALYSES:\n${combined}`
        }
      ], image);
    } else {
      answer = await askAI(conversation, image);
    }

    res.json({
      success: true,
      version: "0.7.0",
      mode: agentMode ? "multi-agent" : "standard",
      answer,
      agents: agentResults,
      sources: webResults
    });

  } catch (error) {
    console.error("ATLAS CHAT ERROR:", error);

    res.status(500).json({
      success: false,
      error: error.message || "ATLAS AI hatası."
    });
  }
});

// --------------------------------------------------
// FRONTEND
// --------------------------------------------------

const PUBLIC_DIR = ROOT;

console.log("PUBLIC DIRECTORY:", PUBLIC_DIR);
console.log("INDEX EXISTS:", fs.existsSync(path.join(PUBLIC_DIR, "index.html")));
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
}

app.get("/", (req, res) => {
  const indexFile = path.join(PUBLIC_DIR, "index.html");

  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }

  res.send(`
    <h1>ATLAS AI V0.7</h1>
    <p>Backend çalışıyor.</p>
    <p><a href="/api/status">API Status</a></p>
  `);
});

// --------------------------------------------------
// ERROR HANDLING
// --------------------------------------------------

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "İstenen adres bulunamadı."
  });
});

app.use((error, req, res, next) => {
  console.error("SERVER ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    success: false,
    error: "Sunucu tarafında beklenmeyen bir hata oluştu."
  });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log("--------------------------------");
    console.log("ATLAS AI V0.7");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Provider: ${CONFIG.provider}`);
    console.log("Status: ONLINE");
    console.log("--------------------------------");
  });
}

module.exports = app;
