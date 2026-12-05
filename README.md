# ATLAS v5.0 ULTIMATE

Mobile-friendly AI workspace starter with multi-agent workflow and project storage.

## Included
- Architect -> Builder -> Auditor multi-agent pipeline
- OpenAI-compatible, Gemini, and Anthropic server-side adapters
- Image input for vision-capable models
- PDF text extraction (scanned PDFs need OCR, not included)
- Text and source-code attachments
- Optional Tavily web search (requires TAVILY_API_KEY)
- Project workspace with server-side file storage
- JavaScript syntax checking only; candidate code is never executed
- Browser speech-to-text where supported
- Responsive Turkish interface

## Setup
Requires Node.js 20+.
1. Extract archive.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set ATLAS_PROVIDER, ATLAS_API_KEY, ATLAS_MODEL.
5. Optionally set TAVILY_API_KEY for web search.
6. Run `npm start`, then open http://localhost:3000.

Keep `.env` private. Never paste API keys into browser code or commit them to a public repository. API use may cost money; adult/guardian help may be required for provider accounts or billing.

## Important limits
- No AI model is bundled. Real model responses require a valid provider API key/model.
- Provider model names and API requirements can change.
- Web search requires Tavily key; results are presented as source links, not independently verified.
- PDF extraction reads embedded text; it does not OCR scanned pages.
- Code Lab performs syntax checking only. It does not run or sandbox arbitrary code.
- Project files are stored locally in `data/projects`; configure backups and a production database before public deployment.
- No user authentication, multi-user isolation, rate limiting, billing, or production hardening is included. Do not expose this starter publicly with sensitive data.
- Plugin Hub is represented by modular architecture, not a live third-party marketplace yet.
- Language toggle changes the interface preference marker; translate UI labels fully in a future localization pass.
