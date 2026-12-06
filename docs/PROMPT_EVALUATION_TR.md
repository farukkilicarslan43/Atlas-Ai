# ATLAS AI 4.1 · Prompt Değerlendirme Stüdyosu

Prompt değerlendirme setleri, aynı girdileri belirli bir model profili üzerinde tekrar çalıştırmak ve sonuçları kayıt altında tutmak için kullanılır.

## İş akışı
1. Bir değerlendirme seti oluştur.
2. Her test için girdi, beklenen davranış ve değerlendirme ölçütü ekle.
3. Bir model profili seç veya sunucunun varsayılan modelini kullan.
4. Test setini çalıştır. Testler sırayla gönderilir; sonuçlar ve yaklaşık token tüketimi saklanır.
5. Çıktıları incele ve aynı seti başka bir model profiliyle yeniden çalıştır.

## API
- `GET /api/evaluations/suites`
- `POST /api/evaluations/suites`
- `GET /api/evaluations/suites/:id`
- `POST /api/evaluations/suites/:id/cases`
- `DELETE /api/evaluations/cases/:caseId`
- `POST /api/evaluations/suites/:id/run`
- `GET /api/evaluations/runs`

## Değerlendirme ilkeleri
- ATLAS test girdisini ve isteğe bağlı beklenen davranışı modele verir.
- Model çıktısı saklanır; otomatik puanlama veya bağımsız doğruluk garantisi verilmez.
- Beklenen yanıt alanı bir değerlendirme referansıdır, kesin doğru cevap olarak yorumlanmaz.
- Tek çalıştırmada en fazla 20 test işlenir.
- Her model çağrısı sağlayıcı kotası ve kullanımı tüketebilir.
- Uzun test setleri için istekler sırayla işlenir. Arka plan kuyruğu/worker bu sürümde yoktur.
