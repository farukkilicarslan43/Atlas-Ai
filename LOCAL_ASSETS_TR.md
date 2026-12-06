# Yerel arayüz kütüphaneleri

ATLAS AI, geliştirici editörü ve analitik grafikleri için üçüncü taraf CDN'e bağlı kalmamak amacıyla aşağıdaki kütüphaneleri yerel olarak paketler.

- **CodeMirror 5.58.3:** Kod Laboratuvarı ve Proje Laboratuvarı editörleri; satır numarası, sözdizimi renklendirme, eşleşen parantezler, otomatik parantez kapatma ve çoklu dil modları.
- **Plotly.js:** Kullanım analitiğinde etkileşimli günlük istek/token grafikleri.
- **Noto Sans / Noto Mono:** Türkçe karakterleri ve kod alanlarını tutarlı göstermek için yerel fontlar.

Dosyalar `vendor/` altında tutulur. Lisans bildirimleri `vendor/THIRD_PARTY_NOTICES.md` ve `vendor/fonts/noto/LICENSE.txt` içindedir. Kütüphaneler kullanıcı kodunu çalıştırmaz. Kod Laboratuvarı statik sözdizimi denetimi yapar; güvenli olmayan sunucu tarafı kod çalıştırma özelliği eklenmemiştir.
