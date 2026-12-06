# ATLAS AI 3.1.0 · Workspace Expansion

## Yeni gerçek modüller
- Prompt Library: kullanıcıya özel prompt kaydı, listeleme, favorileme, düzenleme ve silme.
- Knowledge Vault: kullanıcıya özel bilgi/not kayıtları, proje ilişkilendirme, arama ve silme. Bu modül şimdilik manuel bilgi kasasıdır; vektör arama/RAG olarak tanıtılmaz.
- Usage Analytics: 7/30/90 günlük istek ve token kırılımı, sağlayıcı/model bazında kullanım.
- Platform Overview API: proje, sohbet, prompt, bilgi ve kullanım özetleri.
- Workspace settings ve bildirim uçları için kalıcı altyapı.

## Güvenlik ve veri
Tüm yeni kayıtlar oturumdaki kullanıcı kimliğine bağlanır. Okuma, güncelleme ve silme sorguları kullanıcı sahipliğini kontrol eder. Şema değişiklikleri `CREATE TABLE IF NOT EXISTS` ve indeks eklemeleriyle yapılır; mevcut tablolar veya kullanıcı verileri silinmez.

## Kurulum
1. ZIP içeriğini GitHub deposunun köküne yükleyin.
2. Railway'deki mevcut `DATABASE_URL`, `SESSION_SECRET` ve sağlayıcı anahtarlarını koruyun.
3. Deploy sonrası sunucu başlangıcında `db/schema.sql` mevcut başlatma akışıyla uygulanır.
4. `/api/health` ve `/api/capabilities` uçlarını kontrol edin.

## Sınırlar
Kartlı ödeme/otomatik yenileme, gerçek webhook teslimat worker'ı, vektör veritabanı ve sesli/görsel üretim bu sürümde tamamlanmış değildir. Kullanım analitiği yalnızca uygulamanın kaydettiği kullanım kayıtlarını gösterir.
