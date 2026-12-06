# ATLAS AI 2.2.0 Railway kurulum

1. GitHub deposunun ZIP yedeğini sakla.
2. Bu ZIP içindeki `Atlas-Ai-main` klasörünün İÇERİĞİNİ GitHub deposunun köküne yükle.
3. Railway'deki PostgreSQL servisini silme. `DATABASE_URL` değişkenini koru.
4. Railway Variables içindeki `SESSION_SECRET`, `GROQ_API_KEY` ve mevcut sağlayıcı anahtarlarını koru.
5. İsteğe bağlı yedek sağlayıcılar için `ATLAS_PROVIDER_FALLBACKS=groq,openai,gemini,anthropic` ayarla. Listede bulunan her sağlayıcının kendi API anahtarı gerekir.
6. `ATLAS_KEY_RPM=30` varsayılan API anahtar istek sınırıdır.
7. Railway dağıtımından sonra `/api/health` ve ana sayfayı kontrol et.

Gizli değerleri GitHub'a veya sohbet mesajlarına koyma. ATLAS API anahtarı, model sağlayıcı API anahtarı değildir; sağlayıcı kota/limitlerini kaldırmaz.

Not: Bu sürümde webhook kayıt sistemi var ancak olay teslim işçisi yoktur. Streaming, SDK, embeddings ve token bazlı faturalama da henüz tamamlanmamıştır.
