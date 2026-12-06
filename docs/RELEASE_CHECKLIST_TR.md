# ATLAS yayın kontrol listesi

## Kod
- [ ] `npm run check`
- [ ] `npm test`
- [ ] Hata yanıtlarında sır veya stack trace yok
- [ ] API uçlarında oturum/plan/rol kontrolleri var
- [ ] Mobil görünüm ve gezinme denendi

## Veri
- [ ] PostgreSQL yedeği alındı
- [ ] Şema güncellemesi mevcut veride prova edildi
- [ ] Oturumlar ve kullanıcı kayıtları korunuyor
- [ ] Yükleme sınırları ve hata durumları denendi

## Sağlayıcılar
- [ ] En az bir gerçek sağlayıcı anahtarıyla sohbet denendi
- [ ] Yanlış anahtar ve kota aşımı davranışı denendi
- [ ] Araştırma anahtarı yokken özellik devre dışı/uyarı durumunda

## Abonelik
- [ ] Free paket limitleri denendi
- [ ] Premium özellik erişimi sunucu tarafında engelleniyor
- [ ] Yönetici dışı kullanıcı abonelik talebi onaylayamıyor
- [ ] Ödeme bağlı değilse kartla ödeme varmış gibi gösterilmiyor

## Yayın sonrası
- [ ] Railway logları kontrol edildi
- [ ] Sağlık uç noktası yanıt veriyor
- [ ] Giriş, sohbet, proje kaydı ve çıkış denendi
- [ ] Geri dönüş commit'i belirlendi
