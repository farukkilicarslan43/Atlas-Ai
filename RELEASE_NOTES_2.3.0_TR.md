# ATLAS AI 2.3.0

## Bu sürümde
- Gerçek SSE akışı: Groq ve OpenAI sağlayıcıları.
- API anahtarına göre RPM ve günlük tahmini token kotası.
- OpenAI uyumlu `/v1/models`, `/v1/chat/completions`, `/v1/embeddings`.
- OpenAPI belgesi ve küçük Node.js istemci SDK'sı.
- Sohbet geçmişi, ajan ekipleri, iş akışı görevleri, araştırma raporu saklama API'leri.
- Giriş/kayıt hız sınırı, API anahtarı hash saklama, idempotency anahtarı desteği.
- Önceki sürümlerdeki proje dosyaları, hafıza, ajanlar ve araştırma altyapısı.

## Canlıya almadan önce
1. Railway PostgreSQL yedeği al.
2. Mevcut `DATABASE_URL`, `SESSION_SECRET` ve sağlayıcı gizli değişkenlerini koru.
3. `ATLAS_PROVIDER_FALLBACKS` listesinde yazan sağlayıcıların her biri için gerçek API anahtarı tanımla.
4. Önce test ortamında dağıtım yap; `/api/health`, `/api/status`, kayıt/giriş ve API test anahtarı akışlarını dene.
5. Bir test API anahtarıyla `/v1/models` ve `/v1/chat/completions` çağır.
6. Gerçek streaming'i yalnızca Groq/OpenAI ile dene.

## Dürüst kapsam notu
Bu sürüm güvenlik temelleri ve API geliştirme altyapısı sağlar; bağımsız güvenlik denetimi/penetrasyon testi değildir. Token kullanımı yaklaşık karakter hesabıdır. Webhook kayıtları var, fakat teslimat/yeniden deneme işçisi yoktur. SDK yalnızca JavaScript/Node.js içindir. Görsel workflow editörü, gelişmiş moderation, vector store/RAG, gerçek token faturası ve eksiksiz admin paneli henüz tamamlanmış değildir. Hiçbir limit veya sağlayıcı kotası sınırsız değildir.
