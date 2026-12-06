# ATLAS AI 4.1 · Control Plane & Evaluation Studio

Bu sürüm 4.0'daki sohbet, sesli tarayıcı modu, ajanlar, projeler, bilgi kasası, otomasyonlar, Ajan Marketi, API Playground ve abonelik altyapısını koruyarak geliştirici platformunu genişletir.

## Yeni işlevler
- Kullanıcıya özel model profilleri: sağlayıcı, model, sıcaklık, çıktı token sınırı ve varsayılan profil.
- Sohbet ekranından model profili seçimi; varsayılan profilin otomatik kullanılması.
- Sağlayıcı katalog uç noktası; anahtar değerleri hiçbir zaman istemciye verilmez.
- Gerçek sağlayıcı/model bilgisinin kullanım kayıtlarına yazılması.
- Prompt değerlendirme setleri: test girişi, beklenen davranış, rubrik ve tekrar çalıştırma geçmişi.
- En fazla 20 test içeren sıralı değerlendirme çalıştırıcısı.
- CodeMirror tabanlı yerel kod editörü ve çoklu dil sözdizimi renklendirmesi.
- Plotly tabanlı etkileşimli kullanım analitiği.
- Yerel Noto fontları ve CDN'siz üçüncü taraf kaynakları.

## Veritabanı
`atlas_model_profiles`, `atlas_eval_suites`, `atlas_eval_cases`, `atlas_eval_runs` tabloları eklendi. Şema değişiklikleri `CREATE TABLE IF NOT EXISTS` ve indekslerle eklemelidir; mevcut kullanıcı/proje/sohbet verileri silinmez.

## Güvenlik
- Model profilleri yalnızca oturum sahibine aittir.
- API anahtarları profil verisine eklenmez.
- Değerlendirme seti ve çalıştırma kayıtları kullanıcı kapsamındadır.
- Kod editörü kodu sunucuda çalıştırmaz.

## Doğrulama
- `npm run check`
- `npm test`

Bu sürümde kartlı ödeme, zamanlanmış otomasyon worker'ı, gerçek zamanlı ses modeli, vektör veritabanı/RAG ve üretim kod sandbox'ı hâlâ etkin değildir. Sağlayıcı anahtarı, sağlayıcı kotası ve Railway canlı ortamı ayrıca doğrulanmalıdır.
