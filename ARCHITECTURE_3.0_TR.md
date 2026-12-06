# ATLAS AI 3.0 · Mimari ve yetenek sınırları

## Bileşenler

- **Web istemcisi:** HTML/CSS/JavaScript, mobil uyumlu tek çalışma alanı.
- **Uygulama sunucusu:** Express, oturum yönetimi, rate limit, dosya yükleme ve API uçları.
- **Veri katmanı:** PostgreSQL; kullanıcı, sohbet, proje, ajan, kullanım, API anahtarı ve abonelik tabloları.
- **Model bağlantısı:** Groq, OpenAI, Gemini ve Anthropic adaptörleri. Her sağlayıcı kendi anahtarına ve hesabına bağlıdır.
- **Araştırma:** Tavily API anahtarı yapılandırıldığında web araması.
- **Geliştirici API'si:** API anahtarları, OpenAPI belgesi ve JavaScript SDK.
- **Abonelik:** Paket kataloğu, haklar, aylık kullanım, talep ve yönetici incelemesi.

## Paket hakları

| Hak | Free | Plus | Pro | Business |
|---|---:|---:|---:|---:|
| Aylık istek | 100 | 1.000 | 5.000 | 20.000 |
| Proje | 3 | 20 | 100 | 500 |
| Ajan | 3 | 6 | 20 | 100 |
| Dosya başına MB | 5 | 15 | 15 | 15 |
| Web araştırması | - | ✓ | ✓ | ✓ |
| Çoklu ajan | - | ✓ | ✓ | ✓ |
| API erişimi | - | - | ✓ | ✓ |

## Önemli sınırlar

- Kullanım sayacı `atlas_usage` kayıtlarına göre hesaplanır. Uygulama içi sohbet, araştırma ve ajan çalıştırmaları sayaç yazar.
- Harici model sağlayıcılarının ücretleri ve hız sınırları ATLAS planlarından bağımsızdır.
- Abonelik talebinin onaylanması ödeme tahsilatı değildir. Ödeme sağlayıcısı entegrasyonu ayrıca yapılmalıdır.
- Web araştırması için `TAVILY_API_KEY` gerekir.
- Bu sürümde kullanıcıların yüklediği kod güvenli sözdizimi denetiminden geçer; sunucuda keyfi kod olarak çalıştırılmaz.
- Webhook kayıtları bulunur ancak teslimat işçisi etkin değildir.
