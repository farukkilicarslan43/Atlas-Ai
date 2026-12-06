# Hazır iş akışı tarifleri

Bu tarifler ATLAS içindeki görev/iş akışı modüllerini yapılandırmak için örneklerdir. Bunlar tek başına zamanlayıcı veya arka plan işçisi kurmaz.

## 1. Ürün gereksinimi inceleme

- Girdi: Ürün fikri veya gereksinim belgesi
- Ajanlar: Planlayıcı → Mimar → Analist → Denetçi
- Çıktı: Kapsam, kullanıcı senaryoları, teknik taslak, risk listesi, kabul kriterleri
- İnsan kontrolü: Kapsam ve maliyet onayı

## 2. Kaynaklı konu araştırması

- Girdi: Araştırma sorusu
- Ajanlar: Araştırmacı → Analist → Denetçi
- Çıktı: Kaynak listesi, bulgu özeti, çelişkiler, belirsizlikler
- Ön koşul: Tavily anahtarı ve ağ erişimi
- İnsan kontrolü: Önemli kaynakların açılarak doğrulanması

## 3. Kod değişikliği kalite kontrolü

- Girdi: Kod değişikliği ve test çıktısı
- Ajanlar: Geliştirici → Denetçi
- Çıktı: Değişen dosyalar, riskler, test kapsamı, eksik kontroller
- Kural: Üretim kodunu otomatik çalıştırma veya dağıtma yok

## 4. Proje haftalık özeti

- Girdi: Proje görevleri ve notları
- Ajanlar: Analist → Planlayıcı
- Çıktı: Tamamlananlar, engeller, sıradaki işler, karar bekleyen konular
- İnsan kontrolü: Durum ve öncelik onayı

## 5. Güvenlik incelemesi

- Girdi: Mimari açıklaması, endpoint listesi ve yapılandırma örneği
- Ajanlar: Mimar → Denetçi
- Çıktı: Tehditler, olası etkiler, azaltım planı
- Kural: Gerçek sırları veya kişisel verileri örnek girdiye koyma
