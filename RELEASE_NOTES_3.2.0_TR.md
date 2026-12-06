# ATLAS AI 3.2.0 · Sesli Sohbet

## Yeni özellik: Eller serbest sesli sohbet
- Web Speech API ile Türkçe konuşmayı metne çevirme (SpeechRecognition / webkitSpeechRecognition).
- ATLAS yanıtlarını tarayıcının konuşma senteziyle Türkçe seslendirme (SpeechSynthesis).
- Sesli sohbet modu: kullanıcı konuşur, mesaj gönderilir, ATLAS yanıtı seslendirilir ve ardından mikrofon yeniden dinlemeye geçer.
- Sesli sohbeti başlatma/durdurma ve son yanıtı ayrıca dinleme.
- Mikrofon izni, tarayıcı desteği ve konuşma hataları için durum mesajları.

## Gereksinimler ve sınırlar
- Mikrofon izni gerekir. Üretimde HTTPS kullanılmalıdır; Railway HTTPS adresi bu gereksinimi karşılar.
- Ses tanıma ve seslendirme tarayıcı/cihaz tarafından sağlanır. Kullanılabilir Türkçe sesler cihaza göre değişir.
- Bu sürüm gerçek zamanlı doğal sesli arama/duplex ses modeli değildir; tarayıcı tabanlı konuşma tanıma + konuşma sentezi ile tur bazlı sesli sohbet sağlar.
- Sunucuya yeni gizli anahtar eklenmez. Mevcut ATLAS chat API'si kullanılır.
