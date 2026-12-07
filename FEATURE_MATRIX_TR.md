# ATLAS AI 3.0 — Özellik ve Hazırlık Matrisi

Bu belge, arayüzde görünen bir özelliğin gerçekten hangi seviyede çalıştığını açıklar. `GET /api/capabilities` de yapılandırılmış sağlayıcıları ve etkin olmayan entegrasyonları makine tarafından okunabilir biçimde raporlar. Bir menünün bulunması, arkasındaki üçüncü taraf servisin otomatik olarak etkin olduğu anlamına gelmez.

| Modül | Durum | Gerekenler / sınırlar |
|---|---|---|
| Kullanıcı hesabı ve oturum | Uygulama içinde | PostgreSQL ve SESSION_SECRET gerekir. |
| Google ile giriş | Yapılandırılabilir | Google OAuth istemci bilgileri ve doğru callback gerekir. Canlı test yapılmadan etkin kabul edilmemelidir. |
| AI sohbeti | Sağlayıcı anahtarıyla | En az bir sağlayıcı API anahtarı ve sağlayıcının kotası gerekir. |
| Sağlayıcı seçimi | Yapılandırılabilir | ATLAS_PROVIDER ile seçilir. Sağlayıcılar arasında aynı özelliklerin tümü garanti edilmez. |
| Sohbet geçmişi | PostgreSQL | Kullanıcı hesabına bağlı olarak saklanır. |
| PDF/metin dosyası çıkarımı | Sınırlı | Dosya boyutu, biçim ve PDF metin katmanı ile sınırlıdır. Tarama OCR'si varsayılmaz. |
| Web araştırması | Tavily anahtarıyla | TAVILY_API_KEY gerekir. Kaynaklar sağlayıcı yanıtından gelir. |
| Uzman ajanlar | Uygulama içinde | Ajanlar aynı yapılandırılmış AI sağlayıcılarını kullanır. |
| Çoklu ajan | Paket kontrollü | Paket hakkı ve sağlayıcı kotası gerekir. |
| Projeler ve hafıza | PostgreSQL | Veritabanı bağlantısı gerekir. Vektör veritabanı/RAG ile eşdeğer değildir. |
| API anahtarları ve API gateway | Pro/Business hakkıyla | Kullanıcının kendi ATLAS hesabı ve sağlayıcı altyapısı gerekir. |
| Webhook kaydı | Kısmi | Uç nokta kaydı vardır; teslimat işçisi etkin değilse olay gönderimi yapılmaz. |
| Abonelik katalogu ve talepler | Yönetici onaylı | Otomatik ödeme/tahsilat yoktur. Paket fiyatları taslaktır. |
| Kartlı ödeme | Henüz bağlı değil | Ödeme sağlayıcısı, webhook doğrulaması, iade ve fatura süreçleri ayrıca geliştirilmelidir. |
| Sesli konuşma | Harici servis gerekir | Bu sürümde uçtan uca ses ürünü olarak sunulmaz. |
| Görsel üretimi | Harici servis gerekir | Yapılandırılmamışsa çalışıyor gibi gösterilmez. |
| Kod çalıştırma | Güvenlik nedeniyle kapalı | Kod Laboratuvarı üretim sunucusunda kullanıcı kodu çalıştırmaz. |

## Yayın öncesi zorunlu kontroller

1. Railway değişkenlerinin varlığını kontrol et; değerleri GitHub'a koyma.
2. PostgreSQL yedeği al.
3. `npm run check` ve `npm test` çalıştır.
4. Yeni sürümü önce test ortamında aç.
5. Giriş, sohbet, dosya yükleme, proje kaydı ve abonelik akışlarını gerçek hesapla dene.
6. Ödeme sağlayıcısı bağlı değilken ücret tahsil edildiğini veya otomatik yenileme olduğunu söyleme.

| Prompt kütüphanesi | Uygulama içinde | Kullanıcıya özel CRUD, favori, kopyalama ve kategori. |
| Bilgi kasası | Uygulama içinde | Kullanıcıya özel kayıtlar; sohbette anahtar kelime tabanlı getirme. Vektör RAG değildir. |
| Kullanım analitiği | PostgreSQL kayıtlarına bağlı | 7/30/90 gün istek ve token dökümü. Eksik token metrikleri tahmini değildir. |
| Workspace ayarları | API altyapısı | Kullanıcı tercihlerinin JSON olarak saklanması. |


## ATLAS 4.0 additions

| Module | Status | Notes |
|---|---|---|
| Automation Studio | Working with configured AI provider | Create, edit, enable/disable, manual run, persistent run history |
| Agent Marketplace | Working | Built-in specialist templates create user-owned agents |
| Project task execution | Working with configured AI provider | Runs assigned agent or default model and stores result |
| Knowledge search | Working | User-scoped PostgreSQL text search; not vector/RAG retrieval |
| API Playground | Working with a valid ATLAS API key | Calls OpenAI-compatible chat and model endpoints; key stays in page memory |
| Real-time voice model | Not connected | Existing browser speech recognition/synthesis remains available |
| Scheduled automations | Working in ATLAS 6.0 | PostgreSQL-backed interval scheduler; see ATLAS 6.0 additions below |


## ATLAS 4.1 additions

| Module | Status | Notes |
|---|---|---|
| Model Router | Working with configured provider credentials | User-owned model profiles; API keys remain in server environment; selected profiles apply to standard chat requests. |
| Prompt Evaluation Studio | Working with configured provider credentials | Persistent suites/cases/run history; up to 20 cases per run; outputs are stored, but no automatic independent quality score is claimed. |
| Code editor | Working in browser | Locally bundled CodeMirror with syntax modes, line numbers and bracket helpers; does not execute user code. |
| Interactive analytics | Working with stored usage data | Locally bundled Plotly charts for requests and token volume. |
| Local typography | Bundled | Noto Sans and Noto Mono fonts; license notice included. |


## ATLAS 6.0 additions

| Module | Status | Notes |
|---|---|---|
| Durable scheduled automation | Working with configured AI provider | PostgreSQL-backed interval scheduler, 15 minutes to 7 days, persistent next-run timestamps, run history, multi-replica-safe row claims with SKIP LOCKED. Jobs run only while at least one app replica is online. |


## ATLAS 6.1 additions

| Module | Status | Notes |
|---|---|---|
| Durable project task queue | Working with configured AI provider | Explicit queue endpoint, PostgreSQL row-lock claiming, user/project ownership checks, up to 10 attempts, exponential retry delay, cancellation-aware completion and per-attempt run history. Tasks are not silently auto-queued; users explicitly enqueue them. |
