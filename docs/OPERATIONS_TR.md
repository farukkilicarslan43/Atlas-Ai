# Railway yayın ve işletim rehberi

## İlk yayın

1. GitHub deposunda proje kökünde `package.json`, `server.js`, `database.js`, `db/schema.sql` dosyalarının bulunduğunu doğrula.
2. Railway servisini GitHub deposuna bağla.
3. `DATABASE_URL` değerinin Railway PostgreSQL hizmetine ait olduğunu doğrula.
4. `SESSION_SECRET` tanımla. Mevcut değer çalışıyorsa sırf sürüm yükseltmek için değiştirme.
5. En az bir AI sağlayıcısının anahtarını ekle.
6. Build/start komutlarını proje `package.json` dosyasından kullan.

## Sürüm yükseltme

- Önce veritabanı yedeği al.
- Dosyaları proje köküne yerleştir; iç içe ikinci bir proje klasörü oluşturma.
- `DATABASE_URL`, `SESSION_SECRET`, OAuth ve sağlayıcı değişkenlerini silme.
- Şema güncellemeleri `CREATE TABLE IF NOT EXISTS` ve `ADD COLUMN IF NOT EXISTS` gibi geriye uyumlu işlemlerle yapılmalıdır.
- Dağıtım sonrası Railway Logs bölümünde başlangıç ve veritabanı hatalarını kontrol et.

## Hızlı tanı

| Belirti | İlk kontrol |
|---|---|
| Uygulama açılmıyor | Railway deploy logları ve Node sürümü |
| Veritabanı hatası | `DATABASE_URL`, PostgreSQL durumu ve SSL gereksinimi |
| Sohbet yanıt vermiyor | Sağlayıcı anahtarı, model kimliği, kota ve sağlayıcı hata kodu |
| Oturum sürekli kapanıyor | `SESSION_SECRET`, proxy ve cookie ayarları |
| Google girişi dönmüyor | Authorized redirect URI ve `GOOGLE_CALLBACK_URL` eşleşmesi |
| Premium özellik reddediliyor | Kullanıcının etkin paketi ve ilgili özellik hakkı |

## Geri dönüş

Önceki çalışan Git commit'ine dönmek, veritabanını sıfırlamaktan daha güvenlidir. Şema değişikliği veri kaybına yol açabilecekse önce yedek üzerinde geri dönüş provası yap.


## ATLAS 6.0 automation scheduler

- `ATLAS_AUTOMATION_POLL_MS`: optional polling interval in milliseconds (default 30000).
- `ATLAS_AUTOMATION_BATCH_SIZE`: optional maximum number of due automations claimed per poll (default 2, maximum 10).
- The scheduler uses PostgreSQL row locks, so replicas coordinate without running the same due row concurrently.
- Interval schedules are 15 minutes to 7 days. Jobs run only while at least one application replica is online; due jobs remain persisted in PostgreSQL during restarts.
- Provider API usage and failures are written to the existing automation run history.


## ATLAS 6.1 project task worker

- `ATLAS_TASK_POLL_MS`: queue polling interval in milliseconds (default 5000).
- `ATLAS_TASK_BATCH_SIZE`: maximum number of tasks claimed per poll (default 2, maximum 10).
- Tasks enter the background queue only through the authenticated project workflow queue endpoint. Existing synchronous workflow execution remains available.
- PostgreSQL row locks coordinate replicas. Each attempt is written to `atlas_task_runs`; failed attempts are retried with a bounded delay until the task's configured attempt limit is reached.
- Queue, retry and run-history endpoints enforce project ownership. A task cancelled while its model request is running will not be overwritten as completed.
- The worker uses the configured AI provider. It does not execute arbitrary code or perform external app actions.
