# ATLAS AI 2.4.0 — Birleşik çalışma alanı

## Arayüz
- Yeni Genel Bakış ana ekranı ve metrik kartları
- Sol menüde tüm ana modüller
- Mobil açılır menü
- Hızlı erişim kartları ve son sohbetler
- Sohbet geçmişi listeleme/açma/silme
- Ajan ekipleri oluşturma ve silme arayüzü
- İş akışı görevleri oluşturma, tamamlama ve silme
- Proje hafızası görüntüleme ve kayıt
- Araştırma raporları listesi
- API Merkezi, Developer Lab, OpenAPI erişimi
- Yönetim paneli ve sistem durumu ekranları

## Doğrulama
- `node --check server.js`
- `node --check app.js`
- `node --check atlas-ui.js`
- `node --check sdk/javascript/atlas.js`
- `npm test` (3 statik test geçti)

## Bilinen sınırlar
Bu paket arayüz ve mevcut API entegrasyonlarını birleştirir; canlı Railway veritabanı/sağlayıcı uçtan uca testi yapılmış değildir. Görsel workflow editörü, webhook teslimat motoru, tam yönetici işlemleri ve gerçek zamanlı faturalama henüz tamamlanmış değildir.
