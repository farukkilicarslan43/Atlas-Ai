# ATLAS AI 4.0.0 · Platform Expansion

Bu sürüm, 3.2 özelliklerini koruyarak otomasyon ve uzman ajan çalışma alanını genişletir.

## Yeni modüller
- Otomasyon Stüdyosu: kullanıcıya özel otomasyon tanımlama, düzenleme, etkinleştirme/devre dışı bırakma, manuel çalıştırma ve çalıştırma geçmişi.
- Otomasyon çalıştırmaları PostgreSQL üzerinde durum, girdi, çıktı ve hata bilgisiyle saklanır.
- Ajan Marketi: yazılım mimarı, kalite/güvenlik denetçisi, proje yöneticisi, veri analisti, araştırma analisti ve içerik stratejisti başlangıç şablonları. Seçilen şablon mevcut ajan API'siyle kişisel ajana dönüştürülür.
- Proje görevleri AI ile çalıştırılabilir; sonuç görev kaydına yazılır.
- Bilgi Kasası için kullanıcı kapsamlı metin arama API'si.

## Korunan özellikler
- Mevcut sohbet ve sesli sohbet akışı.
- Kullanıcı hesapları, Google OAuth yapılandırması, PostgreSQL, projeler, konuşma geçmişi, ajanlar, ekipler, araştırma, prompt kütüphanesi, bilgi kasası, planlar, API anahtarları, SDK ve analitik.
- Mevcut tablolar silinmez; yalnızca iki yeni tablo ve indeks eklenir.

## Dürüst entegrasyon sınırları
- Otomasyonlar bu sürümde kullanıcı tarafından manuel tetiklenir. Zamanlayıcı/arka plan worker ve webhook tetikleyicisi aktif değildir.
- Ajan Marketi şablon kataloğudur; dışarıdan indirilen eklenti veya üçüncü taraf kod çalıştırmaz.
- Sesli sohbet, desteklenen tarayıcılarda Web Speech API kullanır; gerçek zamanlı çift yönlü konuşma modeli/WebRTC entegrasyonu değildir.
- AI işlemleri yapılandırılmış sağlayıcı API anahtarlarına ve plan kotalarına bağlıdır.
- Ödeme, otomatik yenileme, vektör veritabanı ve keyfî kod çalıştırma bu sürümde aktif değildir.

## Veri güvenliği
Tüm otomasyon ve bilgi arama sorguları oturum açmış kullanıcının kimliğiyle sınırlandırılır. Otomasyon talimatları model girdisidir; harici eylem veya keyfî kod çalıştırılmaz.
