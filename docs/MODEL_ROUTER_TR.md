# ATLAS AI 4.1 · Model Yönlendirici

## Amaç
Model profilleri, kullanıcı başına saklanan çalışma ayarlarıdır. Bir profil; sağlayıcı, model kimliği, sıcaklık, maksimum çıktı tokenı ve varsayılan seçimini tutar. Sağlayıcı API anahtarları hiçbir zaman profil tablosuna yazılmaz.

## Kullanım
1. Railway Variables bölümünde kullanacağın sağlayıcının anahtarını tanımla.
2. ATLAS içinde **Model Yönlendirici** bölümünü aç.
3. Anahtarı tanımlanmış sağlayıcıyı seç; model kimliğini kontrol et.
4. Sıcaklık ve çıktı token sınırını belirle.
5. Profili kaydet. İstersen varsayılan olarak işaretle.
6. Sohbet ekranında profil seç veya varsayılan profili kullan.

## API
- `GET /api/models/catalog`: Sağlayıcıların yapılandırılmış olup olmadığını ve model seçeneklerini listeler. Anahtar değerlerini döndürmez.
- `GET /api/models/profiles`: Kullanıcının kendi profillerini listeler.
- `POST /api/models/profiles`: Profil oluşturur.
- `PUT /api/models/profiles/:id`: Kullanıcının kendi profilini günceller.
- `DELETE /api/models/profiles/:id`: Kullanıcının kendi profilini siler.

Örnek profil gövdesi:

```json
{
  "name": "Hızlı Türkçe Asistan",
  "provider": "groq",
  "model": "openai/gpt-oss-120b",
  "temperature": 0.7,
  "maxOutputTokens": 4096,
  "isDefault": true
}
```

## Güvenlik ve sınırlar
- Profil CRUD uçları oturum gerektirir ve `user_id` ile sahiplik kontrolü yapar.
- API anahtarları sadece sunucu ortam değişkenlerinde bulunur.
- Profil seçilen sağlayıcı sunucuda yapılandırılmamışsa istek başlatılmaz.
- Fallback devreye girerse gerçek sağlayıcı/model kullanım kaydına yazılır.
- Model isimleri sağlayıcının hesabında erişilebilir olmalıdır; katalogda görünmek sağlayıcı erişimi veya kota garantisi değildir.
- Profildeki token sayısı bir sağlayıcı kotası değildir; sadece istek parametresidir.
