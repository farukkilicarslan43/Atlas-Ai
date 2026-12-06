# ATLAS AI 4.1.0

ATLAS AI, PostgreSQL tabanlı çok sağlayıcılı AI çalışma alanıdır. Sohbet, uzman ajanlar, projeler, proje hafızası, web araştırması, raporlar, API anahtarları, kullanım analitiği, geliştirici uçları ve abonelik haklarını tek uygulamada birleştirir.

## Gereksinimler
- Node.js 20 veya üzeri
- PostgreSQL
- En az bir desteklenen AI sağlayıcısının API anahtarı

## Hızlı kurulum
```bash
npm install
cp .env.example .env
# .env dosyasını düzenle
npm start
```

Railway'de `.env` yüklemek yerine değişkenleri **Variables** alanına gir. Var olan `DATABASE_URL` ve `SESSION_SECRET` değerlerini koru. Başlangıçta `db/schema.sql` otomatik uygulanır ve değişiklikler mevcut veriyi silmeden eklenir.

## Modüller
- AI sohbeti, dosya metni çıkarımı ve görsel istekleri (sağlayıcı yeteneğine bağlı)
- Uzman ajanlar ve çoklu ajan çalıştırma
- Projeler, görevler, proje hafızası ve sohbet geçmişi
- Tavily ile web araştırması ve kaynaklı raporlar
- API anahtarları, API gateway, OpenAPI belgesi ve JavaScript SDK
- Kullanım analitiği, yönetim özeti ve güvenlik günlükleri
- Free / Plus / Pro / Business paket kataloğu, kullanım hakları ve yönetici onaylı abonelik talepleri

## Abonelik sistemi
`GET /api/billing/plans` paketleri listeler. Giriş yapan kullanıcı `GET /api/billing/me` ile paket ve kullanımını görür; `POST /api/billing/requests` ile paket talebi açar. Yönetici `/api/admin/subscription-requests` uçlarından talepleri inceleyebilir.

**Ödeme uyarısı:** Bu sürümde kartla ödeme veya otomatik tahsilat yoktur. Paket fiyatları taslaktır. Talepler yönetici tarafından onaylanır; ödeme entegrasyonu ayrıca kurulmalıdır.

## Sağlayıcılar
`ATLAS_PROVIDER` değerini `groq`, `openai`, `gemini` veya `anthropic` olarak ayarla. Yalnızca seçilen ve anahtarı tanımlanmış sağlayıcı kullanılabilir. Birden fazla sağlayıcı için fallback davranışı mevcut sunucu kodunun desteklediği uçlarla sınırlıdır; tüm uçlarda aynı streaming davranışı garanti edilmez.

## Güvenlik
- API anahtarlarını kaynak koduna yazma.
- `SESSION_SECRET` için güçlü, gizli bir değer kullan.
- Google OAuth isteğe bağlıdır; callback URL, Google Console ve Railway değişkenleri eşleşmelidir.
- Yüklenen içerik güvenilmeyen veri kabul edilir.
- Kod laboratuvarı kodu çalıştırmaz, yalnızca sözdizimini denetler.

## Test ve kontrol
```bash
npm run check
npm test
```

Detaylar:
- `FEATURE_MATRIX_TR.md`: çalışan, yapılandırma isteyen ve henüz bağlı olmayan özellikler.
- `DEPLOYMENT_TR.md`, `API_REFERENCE_TR.md`, `ARCHITECTURE_3.0_TR.md`.
- `docs/PROVIDER_SETUP_TR.md`: sağlayıcı anahtarları ve hata giderme.
- `docs/SECURITY_TR.md`: gizli bilgiler, veri ve üretim güvenliği.
- `docs/OPERATIONS_TR.md`: Railway yayın, tanı ve geri dönüş.
- `docs/AGENT_PLAYBOOK_TR.md`: uzman ajan görevleri ve kalite kuralları.
- `docs/WORKFLOW_LIBRARY_TR.md`: örnek iş akışı tarifleri.
- `docs/RELEASE_CHECKLIST_TR.md`: yayın öncesi kontrol listesi.


## 3.1 Workspace Expansion
Bu sürüm prompt kütüphanesi, kişisel bilgi kasası ve kullanım analitiği modüllerini ekler. Ayrıntılar için `RELEASE_NOTES_3.1.0_TR.md` ve `docs/` klasörüne bakın. Yeni veritabanı nesneleri eklemelidir; mevcut veriler korunur.


## ATLAS 4.0 ve 4.1

4.0 Otomasyon Stüdyosu, Ajan Marketi, proje görevi yürütme ve Bilgi Kasası aramasını ekler. 4.1 ise kullanıcıya özel model profilleri, sohbetten model seçimi, Prompt Değerlendirme Stüdyosu, yerel CodeMirror editörü ve Plotly analitiğini ekler. Ayrıntılar: `RELEASE_NOTES_4.0.0_TR.md`, `RELEASE_NOTES_4.1.0_TR.md`, `docs/MODEL_ROUTER_TR.md`, `docs/PROMPT_EVALUATION_TR.md` ve `docs/LOCAL_ASSETS_TR.md`.

### Yerel arayüz varlıkları

`vendor/` altında CodeMirror 5, Plotly.js ve Noto fontları yerel olarak paketlenmiştir. Bu dosyalar editör ve grafik işlevleri için kullanılır; yalnızca arşiv boyutunu artırmak için eklenmiş boş veya tekrarlı içerik değildir.


## ATLAS 5.0 Preview

Bu geliştirme dalı, 4.2 tabanını koruyan bir önizleme dalıdır. Arayüzde sağlayıcı markaları yerine ATLAS motor durumu gösterilir. Free / Plus / Pro / Business paketlerinde uygulama kaynaklı aylık mesaj sayacı kaldırılmıştır; gerçek hız ve kullanılabilirlik yine sunucu kapasitesi, sağlayıcı kotası, sağlayıcı ücretleri ve güvenlik katmanlarıyla sınırlıdır. Genel API istek koruması `ATLAS_API_RATE_LIMIT` değişkeniyle dakikada ayarlanabilir (varsayılan 1200; güvenlik için üst sınır 6000).

Sesli sohbet bu sürümde tarayıcının Web Speech API yeteneklerini kullanır. Mikrofonla konuşmayı yazıya çevirme ve ATLAS yanıtını seslendirme, tarayıcı ve dil desteğine bağlıdır; bu özellik henüz gerçek zamanlı sunucu tabanlı ses modeli değildir. Kartlı ödeme, otomatik tahsilat, görsel üretimi ve güvenli kod çalıştırma bu önizlemede etkin değildir.

Önizleme dalı: `atlas-ai-5.0-preview`. Ana dal ve 4.1/4.2 yedekleri değiştirilmemiştir.


## ATLAS AI 6.0

ATLAS 6.0 adds a PostgreSQL-backed scheduled automation engine to Automation Studio. Interval jobs can be configured from 15 minutes up to 7 days. The worker uses row-level locking to coordinate multiple application replicas and persists next-run timestamps and run history. Scheduled runs require a configured AI provider and the app to be online. See `docs/OPERATIONS_TR.md` for worker settings.
