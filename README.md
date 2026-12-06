# ATLAS AI 2.1

ATLAS is a Node.js + Express + PostgreSQL multi-agent workspace with a first-party API-key gateway. This release is an integrated foundation, not an unlimited hosted AI service.

## Included
- PostgreSQL-backed account registration/login and session cookies
- Multi-agent workspace with system agents and user-created agents
- Project workspace and project memory endpoints
- Chat with configured provider routing (Groq, OpenAI-compatible, Gemini, Anthropic)
- PDF/text/code/image attachment handling supported by the current backend
- Optional Tavily web research
- ATLAS live/test API keys (`atlas_sk_live_...`, `atlas_sk_test_...`), SHA-256 hash storage, one-time key display and revocation
- OpenAI-compatible `POST /v1/chat/completions` endpoint
- API Center UI for login, key creation/revocation, usage totals and integration example
- Global API rate limit and per-ATLAS-key request-per-minute limit
- JavaScript syntax checking endpoint (does not execute submitted code)

## Deploy
1. Push the project files to the root of your GitHub repository.
2. In Railway, keep the existing PostgreSQL service and set `DATABASE_URL` using its Railway reference.
3. Set `SESSION_SECRET` to a long random secret. Do not commit `.env` or provider keys.
4. Set `ATLAS_PROVIDER` and the matching provider key/model variables. Example: `ATLAS_PROVIDER=groq`, `GROQ_API_KEY`, `GROQ_MODEL`.
5. Deploy with `npm start`. Node.js 20+ is required. The database schema is initialized on startup.

## API usage
Create an API key in **API Merkezi**, then send:

```bash
curl https://YOUR-ATLAS-DOMAIN/v1/chat/completions \
  -H 'Authorization: Bearer atlas_sk_live_YOUR_KEY' \
  -H 'Content-Type: application/json' \
  -d '{"model":"atlas-default","messages":[{"role":"user","content":"Merhaba ATLAS"}]}'
```

The full secret is shown only once. Store it securely. If lost, revoke it and create a new key. `ATLAS_KEY_RPM` controls the default per-key request limit (30 requests/minute).

## Important limits in this release
- ATLAS API keys authenticate requests to this gateway; they do not provide free or unlimited access to Groq/OpenAI/Gemini/Anthropic. Provider billing, model availability, token limits and rate limits still apply.
- The public API currently exposes chat completions only. Streaming, embeddings, files, agents, webhooks, SDKs, per-key token budgets and granular scopes are not implemented in this release.
- Usage currently records request counts; accurate token accounting and cost reporting are not yet implemented.
- The API Center usage panel displays totals available in the database, not live provider billing.
- Research requires `TAVILY_API_KEY`.
- Code Lab checks JavaScript syntax only; it does not run or sandbox arbitrary code.
- This package has not been tested against your live Railway database/provider credentials. Run `npm run check` before deploying and test the deployment after it starts.

## Security
Never share `.env`, API keys, database URLs, or session secrets in chat or commit them to GitHub. Use Railway Variables. Use HTTPS in production.


## 2.2.0 integrated additions

- Provider fallback order via `ATLAS_PROVIDER_FALLBACKS` (comma-separated: groq,openai,gemini,anthropic). Each provider needs its own valid environment key. Fallback does not bypass provider quotas or guarantee availability.
- Persistent conversation CRUD and message retrieval API.
- Agent team CRUD foundation.
- Project file upload/list/read/delete for text-based formats and PDF text extraction. Files are stored in PostgreSQL as extracted text, not original binary files.
- API key scope enforcement (`chat:write`) and per-key RPM rate limiting.
- Webhook registration and secret creation. Delivery worker is not implemented yet; do not expect event callbacks.
- JavaScript syntax-only checker. Submitted code is parsed, never executed.
- Admin overview endpoint for accounts whose role is explicitly `admin`.

## Current API routes added

- `GET/POST /api/conversations`, `GET/PATCH/DELETE /api/conversations/:id`
- `GET/POST /api/teams`, `DELETE /api/teams/:id`
- `GET/POST /api/projects/:id/files`, `GET/DELETE /api/projects/:id/files/:fileId`
- `GET/POST /api/webhooks`, `DELETE /api/webhooks/:id`
- `POST /api/check-js`
- `GET /api/admin/overview`

## Important not-yet-implemented items

This is an expanded foundation, not a finished unlimited commercial platform. Token-based billing/quotas, true streaming responses, webhook delivery/retry worker, public SDK packages, embeddings/vector search, moderation pipeline, full workflow visual builder, advanced research citation verification, and production-grade multi-tenant admin console still require implementation and testing. Provider usage remains subject to upstream provider plans, rate limits and costs.


## Version 2.3.0 API additions
- True SSE streaming for Groq/OpenAI upstream providers.
- API key per-minute and daily estimated-token quota fields.
- OpenAI-compatible model listing and embeddings endpoint (OpenAI key required).
- OpenAPI JSON endpoint and a small Node.js SDK.
- Workflow/task and saved research report APIs.
- Auth login/register rate limits and idempotency support for non-streaming chat requests.

Token counts are estimated from character length and are not provider-billed exact counts. Webhook registration remains storage-only; no delivery worker is enabled. The platform is not unlimited and has not received an external penetration test.


## ATLAS AI 2.4.0 — Unified Workspace

Bu sürümde birleşik kontrol paneli ve kapsamlı gezinme arayüzü eklendi. Ana ekran; sistem/sağlayıcı durumu, ajan sayısı, API kullanım özeti, hızlı erişim ve son sohbetleri gösterir. Sol menü; sohbet, sohbet geçmişi, AI Studio, ajan ekipleri, iş akışları, projeler, proje hafızası, araştırma merkezi, araştırma raporları, API Merkezi, Developer Lab, Kod Denetimi, Yönetim Paneli ve Sistem Ayarları bölümlerini içerir. Mobil cihazlarda açılır yan menü bulunur.

Not: Bazı modüller mevcut backend API'lerine bağlıdır ve oturum açmayı gerektirir. İş akışları şu aşamada görev kayıtlarını yönetir; görsel sürükle-bırak workflow motoru değildir. Webhook kayıtları için teslimat/yeniden deneme servisi, tam yönetici kullanıcı arayüzü, gerçek faturalama ve canlı sağlayıcılar/veritabanı ile uçtan uca test ayrıca geliştirilmelidir.


## Google ile giriş (isteğe bağlı)

Google hesabıyla kayıt/giriş için Google Cloud Console'da bir OAuth 2.0 istemci kimliği oluşturun (uygulama türü: Web application). Authorized redirect URI alanına Railway alan adınızla şu adresi ekleyin: `https://atlas-ai-production-892cac4a.up.railway.app/api/auth/google/callback`. Railway Variables bölümüne `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ve `GOOGLE_CALLBACK_URL` değerlerini ekleyin. `GOOGLE_CALLBACK_URL` değerini `https://atlas-ai-production-892cac4a.up.railway.app/api/auth/google/callback` yapın; Google Console'daki yönlendirme URI'siyle birebir aynı olmalıdır. Bu bilgiler olmadan e-posta/şifre ile hesap açma çalışmaya devam eder; Google düğmesi yapılandırılmamış olduğunu bildirir.

## Güvenlik notu

Model kullanımı ve ücret doğurabilecek sohbet, ajan çalıştırma ve araştırma uçları oturum açmayı zorunlu tutar. API erişimi ayrı `atlas_sk_live_...` / `atlas_sk_test_...` anahtarlarıyla yapılır.
