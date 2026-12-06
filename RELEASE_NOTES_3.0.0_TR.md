# ATLAS AI 3.0.0 · Sürüm notları

## Bu sürümde

- 2.5 altyapısı korunarak 3.0 sürümüne yükseltildi.
- Abonelik altyapısı eklendi: Free, Plus, Pro ve Business.
- Paket kataloğu, mevcut abonelik ve aylık kullanım API'leri eklendi.
- Kullanıcıların paket yükseltme/düşürme talepleri kayıt altına alınıyor.
- Yönetici talepleri inceleyip onaylayabiliyor veya reddedebiliyor.
- Plan limitleri: aylık istek, proje, ajan, dosya boyutu ve özellik hakları.
- Sunucu tarafında aylık AI kullanım limiti, web araştırması ve çoklu ajan erişimi denetleniyor.
- Abonelik ekranı mobil uyumlu olarak eklendi.
- Mevcut PostgreSQL verileri korunur; şema değişiklikleri eklemeli `CREATE TABLE IF NOT EXISTS` ve indekslerdir.

## Bilinçli olarak etkin olmayanlar

- Kartla otomatik ödeme, yenileme, iade ve fatura: ödeme sağlayıcısı bağlanmadı.
- Paket talepleri şu an yönetici onayıyla işlenir; sistem otomatik ücret tahsil etmez.
- Plus/Pro/Business fiyatları arayüzde taslak olarak gösterilir.
- AI sağlayıcıları yalnızca ilgili API anahtarı ve sağlayıcı erişimi varsa çalışır.
- Ses, vektör veritabanı/RAG, gerçek zamanlı webhook teslimat işçisi ve kurumsal SSO bu sürümde tamamlanmış özellik olarak sunulmaz.

## Kurulum

1. Node.js 20+ kullanın.
2. `.env.example` dosyasındaki değişkenleri Railway Variables alanında yapılandırın.
3. Mevcut `DATABASE_URL` ve `SESSION_SECRET` değerlerini koruyun.
4. `npm install` ardından `npm start` çalıştırın.
5. Sunucu açılırken `db/schema.sql` eklemeli şekilde uygulanır. Veritabanını silmeyin veya sıfırlamayın.

## Güvenlik notları

- API anahtarlarını ZIP içine veya GitHub deposuna koymayın.
- Gerçek ödeme altyapısı bağlanmadan kullanıcıdan ödeme bilgisi istemeyin.
- Üretim ortamında güçlü ve gizli `SESSION_SECRET` kullanın.
