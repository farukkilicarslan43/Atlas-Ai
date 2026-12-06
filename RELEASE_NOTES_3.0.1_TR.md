# ATLAS AI 3.0.1 — Dürüstlük ve işletim güncellemesi

## Eklenenler
- `GET /api/capabilities`: yapılandırılmış sağlayıcıları ve etkin olmayan entegrasyonları anahtar değerlerini açığa çıkarmadan bildirir.
- Sağlık/durum açıklamaları artık ödeme, webhook işçisi, ses, görsel üretimi ve güvenli kod yürütme gibi bağlı olmayan yetenekleri etkinmiş gibi listelemez.
- Sağlayıcı kurulumu, güvenlik, Railway işletimi, ajan rolleri, iş akışları ve yayın kontrol listesi belgeleri eklendi.
- Özellik matrisi, gerçek çalışan parçalarla ek yapılandırma isteyen veya henüz bağlı olmayan parçaları ayırır.
- Yinelenen webhook/idempotency tablo tanımları şemadan temizlendi; tablo yapıları korunmuştur.
- Yönetici abonelik onayı, yetenek bildirimi ve yayın belgeleri için otomatik kontroller genişletildi.

## Test
- `npm run check`
- `npm test`

Bu testler kaynak kodu ve statik proje kurallarını doğrular. Gerçek Railway/PostgreSQL, OAuth, AI sağlayıcı ve ödeme entegrasyonu canlı ortamda ayrıca test edilmelidir.

## Bilinen sınırlar
- Kartlı ödeme ve otomatik yenileme yoktur.
- Webhook teslimat işçisi etkin değildir.
- Sesli konuşma ve görsel üretimi bu sürümde hazır özellik değildir.
- Kod Laboratuvarı kullanıcı kodunu üretim sunucusunda çalıştırmaz.
