# ATLAS AI 2.5.0 — Düzeltme ve tasarım yenilemesi

- `atlas-ui.js` için eksik sunucu rotası eklendi; birleşik arayüzün script dosyası artık sunuluyor.
- Oturum tabanlı e-posta/şifre hesabına ek olarak Google OAuth 2.0 kayıt/giriş akışı eklendi. Google Cloud OAuth kimlik bilgileri Railway ortam değişkenlerinden sağlanır.
- Sohbet, web araştırması ve ajan çalıştırma gibi model maliyeti oluşturabilen uçlar oturum açma gerektirir.
- Mobil ve masaüstü arayüz için tipografi, boşluk, kartlar, gezinme, giriş paneli ve etkileşim durumları yenilendi.
- Tarayıcı dosyası rotaları, JavaScript sözdizimi, Google OAuth varlığı ve maliyetli uçların oturum koruması için testler genişletildi.

Google OAuth ayarları README ve `.env.example` içinde açıklanmıştır.
