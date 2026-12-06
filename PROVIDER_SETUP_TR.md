# AI sağlayıcılarını yapılandırma

ATLAS AI bir model sağlayıcısı değildir. Kullanıcının veya işletmecinin bağladığı sağlayıcılara istek yönlendiren bir uygulamadır. Model kullanımı sağlayıcının hesabına, anahtarına, erişim iznine, hız sınırına ve ücretlendirmesine tabidir.

## Güvenli kurulum

1. Seçtiğin sağlayıcının resmi panelinden API anahtarı oluştur.
2. Anahtarı yalnızca Railway → proje → Variables alanına ekle.
3. Anahtarı `server.js`, `app.js`, GitHub commit'i veya ekran görüntüsüne koyma.
4. `ATLAS_PROVIDER` değerini `groq`, `openai`, `gemini` veya `anthropic` olarak ayarla.
5. İlgili sağlayıcı anahtarının bulunduğunu doğrula.
6. Railway dağıtım günlüklerinde anahtarın kendisini değil, yalnızca yapılandırma hatasını kontrol et.

## Değişkenler

| Değişken | Açıklama |
|---|---|
| `ATLAS_PROVIDER` | Birincil sağlayıcı |
| `GROQ_API_KEY` | Groq gizli anahtarı |
| `GROQ_MODEL` | Groq model kimliği |
| `OPENAI_API_KEY` | OpenAI gizli anahtarı |
| `OPENAI_MODEL` | OpenAI model kimliği |
| `GEMINI_API_KEY` | Gemini gizli anahtarı |
| `GEMINI_MODEL` | Gemini model kimliği |
| `ANTHROPIC_API_KEY` | Anthropic gizli anahtarı |
| `ANTHROPIC_MODEL` | Anthropic model kimliği |
| `TAVILY_API_KEY` | Web araştırması anahtarı |

Model adları zamanla değişebilir. Sağlayıcı panelinde hesabına açık olan model kimliğini kullan. Bir sağlayıcıda anahtar olması, o sağlayıcının tüm modellerine erişim olduğu anlamına gelmez.

## Sorun giderme

- `401`: Anahtar yanlış, iptal edilmiş veya yanlış değişkene girilmiş olabilir.
- `403`: Hesap/model erişimi yok veya proje izni eksik olabilir.
- `429`: Sağlayıcı hız/kota sınırı uyguluyor olabilir.
- `5xx`: Sağlayıcı tarafında geçici sorun olabilir.
- Model bulunamadı: Model kimliğini sağlayıcı panelinden doğrula.

ATLAS kullanım kotası, sağlayıcı faturasını ortadan kaldırmaz. Her iki limit ayrı izlenmelidir.
