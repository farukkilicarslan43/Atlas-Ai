# ATLAS AI 3.1 · Geliştirici El Kitabı

Bu belge ATLAS AI uygulamasının mevcut HTTP yüzeyini, kimlik doğrulama biçimini ve güvenli entegrasyon örneklerini açıklar. Örnekler Node.js 20+ içindir.

## 1. Mimari

- **Web istemcisi:** `index.html`, `style.css`, `app.js`, `atlas-ui.js`, `billing.js`, `workspace.js`.
- **Uygulama sunucusu:** Express tabanlı `server.js`.
- **Veri katmanı:** PostgreSQL, `database.js`, `db/schema.sql`.
- **Model adaptörleri:** Groq, OpenAI, Gemini ve Anthropic yapılandırması.
- **Geliştirici API:** `/v1` altında API anahtarıyla erişilen OpenAI uyumlu uçlar.
- **Hesap API:** `/api` altında oturum çereziyle erişilen kullanıcı uçları.

## 2. Kimlik doğrulama

Web uygulaması `express-session` kullanır. Tarayıcı isteklerinde aynı origin oturum çerezi otomatik taşınır. Programatik API kullanımı için API Merkezi'nden oluşturulan ATLAS API anahtarı `Authorization: Bearer ...` başlığıyla gönderilir. Anahtarın ham değeri yalnızca oluşturulduğu yanıtta gösterilir; veritabanında hash saklanır.

```js
const response = await fetch(`${BASE_URL}/v1/models`, {
  headers: { Authorization: `Bearer ${process.env.ATLAS_API_KEY}` }
});
const data = await response.json();
```

API anahtarını istemci JavaScript'ine, Git deposuna veya ekran görüntüsüne koymayın.

## 3. Chat Completions

```js
const response = await fetch(`${BASE_URL}/v1/chat/completions`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${process.env.ATLAS_API_KEY}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'default',
    messages: [{ role: 'user', content: 'Bir proje planı hazırla.' }]
  })
});
if (!response.ok) throw new Error((await response.text()).slice(0, 500));
const result = await response.json();
console.log(result.choices?.[0]?.message?.content);
```

Akış modu destekleniyorsa `stream: true` ile SSE yanıtı istenebilir. Kullanılan sağlayıcı ve modelin akış desteği yapılandırmaya bağlıdır.

## 4. Kullanıcıya özel Prompt Library

| Method | Path | İşlem |
|---|---|---|
| GET | `/api/prompts` | Promptları listele |
| POST | `/api/prompts` | Prompt oluştur |
| PUT | `/api/prompts/:id` | Başlık, metin, kategori veya favori güncelle |
| DELETE | `/api/prompts/:id` | Prompt sil |

Örnek oluşturma gövdesi:

```json
{
  "title": "Kod inceleme",
  "category": "development",
  "body": "Bu kodu güvenlik, hata ve sürdürülebilirlik açısından incele.",
  "tags": ["code-review", "security"]
}
```

## 5. Knowledge Vault

| Method | Path | İşlem |
|---|---|---|
| GET | `/api/knowledge` | Kayıtları listele |
| POST | `/api/knowledge` | Bilgi/not kaydet |
| DELETE | `/api/knowledge/:id` | Kayıt sil |

Bilgi kayıtları kullanıcı hesabına bağlıdır. Sohbet sırasında mesajdaki anlamlı kelimelerle kullanıcının kendi kayıtlarında sınırlı anahtar kelime araması yapılır ve eşleşen birkaç not bağlam olarak modele verilir. Bu **vektör arama değildir**; embedding, anlamsal benzerlik veya dış vektör veritabanı kullanılmaz.

## 6. Kullanım analitiği

`GET /api/analytics/usage?days=30` son 7-90 gün aralığında günlük istek, giriş/çıkış token toplamı ve model/sağlayıcı kırılımını döndürür. Raporlar yalnızca `atlas_usage` tablosuna kaydedilen ölçümleri içerir. Sağlayıcı maliyetleri ve para birimi bazında fatura hesaplaması değildir.

## 7. Platform uçları

- `GET /api/platform/overview`: kullanıcının modül sayımları ve 30 günlük kullanım özeti.
- `GET /api/notifications`: son 50 bildirim.
- `POST /api/notifications/:id/read`: bildirimi okundu işaretle.
- `GET /api/workspace/settings`: kullanıcı tercihleri.
- `PUT /api/workspace/settings`: tercihleri JSON olarak kaydet.
- `GET /api/capabilities`: yapılandırılmış sağlayıcı ve entegrasyon durumları.

## 8. Veritabanı güvenliği

Yeni 3.1 tabloları `db/schema.sql` içine eklenmiştir. Uygulama başlangıcında şema idempotent `CREATE TABLE IF NOT EXISTS` ve `CREATE INDEX IF NOT EXISTS` ifadeleriyle uygulanır. Yeni kullanıcı kayıtları `user_id` ile sınırlandırılır. Var olan tablolar silinmez veya yeniden oluşturulmaz. Üretim güncellemesinden önce Railway PostgreSQL yedeği alınması yine de önerilir.

## 9. Paket ve özellik kontrolü

Üyelik planları mevcut API'de katalog ve yönetici onaylı talep şeklindedir. Kartlı ödeme, otomatik yenileme, vergi/fatura, iade ve ödeme webhook doğrulaması entegre edilmemiştir. Plan fiyatları gerçek ödeme teklifi değildir.

## 10. Yerel kalite kontrolleri

```bash
npm install
npm run check
npm test
```

Bu kontroller sözdizimi ve kaynak düzeyi testlerdir. Canlı PostgreSQL, Google OAuth, sağlayıcı anahtarları, model kotası veya Railway dağıtımı yerine geçmez.
