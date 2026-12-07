# ATLAS Intelligence Network

## Amaç

Model Konseyi aynı kullanıcı isteğini en fazla üç farklı yapılandırılmış sağlayıcıya paralel gönderir. Her model bağımsız bir yanıt üretir; başarılı yanıtlar ayrı bir sentez adımında birleştirilir.

## Davranış

- En az iki farklı model rotasının yapılandırılmış olması gerekir. Bu rotalar tek bir sağlayıcıdaki farklı modellerden veya birden fazla sağlayıcıdan gelebilir. Birden fazla sağlayıcı anahtarı varsa seçim önce farklı sağlayıcılara çeşitlilik verir; tek sağlayıcı varsa o sağlayıcının alternatif modellerini kullanır.
- En fazla üç model paralel çalıştırılır.
- Bir sağlayıcının hata vermesi diğer yanıtları iptal etmez.
- Sentez modeli yanıt veremezse ilk başarılı modelin gerçek yanıtı yedek olarak döndürülür.
- API anahtarları istemciye gönderilmez.
- Kullanım her model çağrısı için yaklaşık token tahminiyle kaydedilir; sağlayıcıların kendi ücret ve kota sınırları geçerlidir.
- Dosya analizi, proje hafızası, bilgi kasası, isteğe bağlı web araştırması ve Gmail bağlamı desteklenir.

## API

`POST /api/intelligence/council` oturum gerektirir. Model Konseyi Plus ve üzeri planlarda kullanılabilir; ayrıcalıklı geliştirici/yönetici hesapları plan kontrolünü geçebilir.

Form alanları: `message`, isteğe bağlı `file`, `modelProfileId`, `projectId`, `useWeb`, `includeGmail`, `models` (JSON dizisi, en fazla üç model rotası; her rota `provider::model` biçimindedir).

Yanıt: `answer`, `consensus.models`, `consensus.failedProviders` ve `consensus.mode`.

## Sınırlar

Bu özellik bağımsız model çıktılarının sentezidir; doğruluk garantisi, kaynakların otomatik doğrulanması veya temel modellerin kendiliğinden eğitilmesi değildir. Bu modda gerçek zamanlı streaming kullanılmaz. Sağlayıcı API ücretleri ve rate limitleri geçerlidir.
