# ATLAS API 2.3.0

Tüm `/v1` uç noktaları `Authorization: Bearer atlas_sk_...` ister.

## Chat
`POST /v1/chat/completions`
- `messages`: role/content dizisi
- `stream: true`: Groq/OpenAI sağlayıcılarında SSE streaming
- `Idempotency-Key`: normal (stream olmayan) istekler için 24 saatlik tekrar koruması
- Yanıt `usage` alanı karakter/4 üzerinden tahmini token sayısıdır; sağlayıcıdan kesin token faturası değildir.

## Models
`GET /v1/models`

## Embeddings
`POST /v1/embeddings`; OpenAI API anahtarı ve erişilebilir embedding modeli gerekir.

## Developer endpoints
- `GET /api/openapi.json`
- `GET/POST /api/conversations`
- `GET/PATCH/DELETE /api/conversations/:id`
- `GET/POST/DELETE /api/teams`
- `GET/POST /api/workflows`, `PATCH/DELETE /api/workflows/:id`
- `GET/POST /api/webhooks`, `DELETE /api/webhooks/:id`
- `GET/POST /api/research/reports`

## Quotas and security
API key default daily estimated token allowance: 100,000; default RPM: 30. DB columns allow per-key values. API key scopes are checked. Auth registration/login are rate-limited. Keys are stored as SHA-256 hashes and shown once.

Webhook destinations are registered but no delivery worker is enabled. Streaming usage output token counts are estimated from emitted characters. This release does not promise unlimited requests, provider capacity, or production certification.
