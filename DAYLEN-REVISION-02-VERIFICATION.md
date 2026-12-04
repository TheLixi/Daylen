# Daylen — Revizyon 02 (Rhythm & Clarity): doğrulama raporu
Lixi Development · 2 Aralık 2026

Bu rapor, ChatGPT'nin ikinci UI/UX revizyonunun (`DAYLEN-REVISION-02.md`) doğrulanmış kaynak koda (commit `fe294c1`)
entegrasyonunu ve testlerini kapsar.

"Geçti" olarak yazılan her test bu ortamda gerçekten çalıştırıldı (Chromium, Playwright, Node 22). Çalıştırılamayanlar
4. bölümde ayrıca listelenmiştir.

## 1. Entegrasyon

Paketteki 15 kaynak dosya ve rapor, depoya birebir uygulandı. ChatGPT'nin hiçbir özelliği kaldırılmadı veya yeniden
yazılmadı. Korunan özellikler:

- Orbit 2.0: ilk 5 plan ve aç/kapat, yay çizim animasyonu.
- Living UI.
- Takvimde boş aralıklar (Open Windows).
- Daylen Replay.
- Kontrast ve dokunma hedefi iyileştirmeleri.

Paketin tabanı (`fe294c1`) depodaki son commit ile aynıydı, dolayısıyla çakışma olmadı. `src/data`, `src/store`,
şema ve eski testler değişmedi. Bunu `git diff` ile doğruladım.

Bu turda ChatGPT'nin koduna **düzeltme gerekmedi**. Yazılan testlerin hepsi geçti. Tek bulgu bir tasarım çakışması (bkz. 3. bölüm).

Bu tur eklenenler (yalnızca test ve araç):

- `e2e/interactions.cjs`: Revizyon 02 için 57 kontrollük kalıcı etkileşim testi.
- `package.json`: `npm run test:e2e:interactions` betiği.

## 2. Çalıştırılan testler ve sonuçları

| Test | Komut / yöntem | Sonuç |
|---|---|---|
| TypeScript | `npm run typecheck` | **Geçti**, 0 hata |
| Birim testleri | `npm test` (Vitest) | **Geçti**: 11 dosya, **59/59** (54 eski + 5 yeni `dayRhythm`) |
| Production build | `npm run build` | **Geçti**: PWA precache 65 dosya |
| E2E smoke | `npm run test:e2e` (iPhone 13, TR) | **Geçti**: **13/13**, çalışma zamanı hatası yok |
| Yeni özellik etkileşimleri | `npm run test:e2e:interactions` | **Geçti**: **57/57**, ayrıntılar aşağıda |
| Görsel matris | TR/EN × açık/koyu × 320/390/1440 px × Bugün/Planlayıcı/İçgörüler | **36/36** ekran: yatay taşma yok, yeni bileşenlerde kesilen metin yok, konsol hatası yok |
| Veri koruma (güncelleme) | Kalıcı tarayıcı profili, aynı origin'de `fe294c1` → Revizyon 02 | **Geçti**: iki senaryoda veri birebir aynı |
| Kontrast iddiaları | WCAG formülüyle bağımsız hesap | **Doğrulandı**: aşağıda |
| Android debug APK | `cap sync` + `./gradlew assembleDebug` | **Derlendi**: imza önceki APK'larla aynı (üstüne kurulur, veri kalır). Replay paketin içinde. |

### Etkileşim testlerinin kapsamı (57 kontrol)

**Orbit 2.0** (TR ve EN)
- 6 plan varken ilk 5 gösteriliyor; "1 plan daha göster" butonunda `aria-expanded` ve `aria-controls` var.
- Genişletince 6 satır görünüyor ve iç içe kaydırma oluşmuyor. Daraltınca 5 satıra dönüyor.
- Tekrarlayan satır, "Yalnızca bu" kapsamlı editörü açıyor.
- Plan sayısına göre:

| Plan sayısı | Görünüm |
|---|---|
| 0 | Boş durum ve "Etkinlik ekle" |
| 1 / 5 | Hepsi görünüyor, aç/kapat yok |
| 20 | 5 görünüyor, "15 plan daha göster"; açınca 20 satır, yatay taşma yok |

**Azaltılmış hareket** (yay çizimi kare kare ölçüldü)

| Ayar | Sonuç |
|---|---|
| Uygulama "sistem", işletim sistemi "normal" | 25 karede çizim animasyonu var |
| Uygulama "sistem", işletim sistemi "azalt" | Animasyon yok, yaylar tam çizili geliyor |
| Uygulama "azaltılmış" | Animasyon yok |

**Takvimde boş aralıklar**
- 10:41'de bugün için en fazla 3 aralık gösteriliyor (12:00, 13:30, 15:30); geçmiş saat yok.
- Dokununca etkinlik taslağı 12:00–12:30 ile açılıyor. Vazgeçince veritabanına **hiçbir şey yazılmıyor**.
- Kaydedince gerçek etkinlik oluşuyor ve aralıklar yeniden hesaplanıyor.
- Geçmiş tarihte kart yok; gelecek tarihte aralıklar 08:00'den başlıyor.
- 21:40'ta kart gösterilmiyor (22:00'ye 30 dakikadan az kaldığı için).

**Replay** (TR ve EN, açık tema)
- Haftalık İçgörüler'de kart var, haftanın bugüne kadarki 4 günü listeleniyor ve son gün seçili.
- Bir güne dokununca o gün seçiliyor ve özet değişiyor.
- Aylık görünümde Replay yok.
- Boş haftada "kayıt yok" durumu dürüstçe gösteriliyor.

**Living UI**
- Faz sınırları doğru: 04:59 gece, 05:00 sabah, 11:59 sabah, 12:00 gün, 17:59 gün, 18:00 akşam, 22:00 gece.
- Uygulamaya geri dönünce (`visibilitychange`) faz anında güncelleniyor.

**Klavye**
- "Daha fazla göster" butonu Enter ile açılıyor; odak çerçevesi görünüyor.

### Veri koruma
1. `fe294c1` sürümünde kullanıcı oluşturuldu ve 15:00 görevi eklendi.
2. Kart sırası özelleştirildi ve haftalık kart gizlendi.
3. Aynı origin'de Revizyon 02 build'i sunuldu.

Sonuç:

| Senaryo | Sonuç |
|---|---|
| "Güncelle"ye dokunma | IndexedDB (isim, görev, sıra, gizli kartlar) birebir aynı; Orbit ve Living UI aktif; hata yok |
| Uygulamayı kapatıp açma | Aynı sonuç |

Ayrıca önceki turda yapılan kalıcı güncelleme bildirimi düzeltmesi artık çalışıyor: "Yeni sürüm hazır" bildirimi 7 saniye
sonra hâlâ ekrandaydı (eski sürümde 5,2 saniyede kayboluyordu).

### Kontrast (ChatGPT'nin iddiaları bağımsız hesaplandı)

| Renk çifti | Eski | Yeni |
|---|---|---|
| Açık tema neon metin / beyaz | 3,57:1 | **5,25:1** |
| Açık tema neon metin / açık yüzey (#e9eff6) | — | 4,54:1 |
| Ana buton degradesi / beyaz yazı | **1,55–1,96:1** (yetersiz) | **5,03–7,57:1** |

Not: Ana buton ve FAB koyu temada da daha derin bir maviye geçti. Neon parlaması korunuyor, ancak eski parlak camgöbeği
tonu kalmadı. Eski renk beyaz "+" ve buton yazıları için okunamayacak kadar düşük kontrastlıydı. Bu yüzden değişikliği
gerekçeli bulup korudum. İstenirse koyu temada sadece parlama halesi biraz artırılabilir.

## 3. Açık bulgu: tasarım kararı gerekiyor

**Planlayıcı açılınca "Takvimde boş aralıklar" kartı görünmüyor.**

- Planlayıcının mevcut davranışı, açılışta sayfayı "şu an"ın 90 dakika öncesine kaydırmak (`DayTimeline` otomatik kaydırma).
- Yeni kart zaman çizelgesinin üstünde olduğu için ekranın dışında kalıyor. Ölçüm (10:41):

| Ekran | Kart konumu |
|---|---|
| Mobil | Görünür alanın 549 px üstünde |
| Masaüstü | Görünür alanın 549 px üstünde |

- Kullanıcı ancak yukarı kaydırırsa görüyor. Aynı durum eskiden beri "Saatsiz görevler" satırı ve tarih şeridi için de geçerli.
- Hem kartı hem "şu an" çizgisini aynı ekrana sığdırmak mobilde mümkün değil. Bu yüzden iki özellikten birinin davranışını
  değiştirmek gerekiyor. Bu bir tasarım kararı olduğu için kendim değiştirmedim.

Revizyon 03 için seçenekler:

1. **Önerilen:** Boş aralıkları zaman çizelgesinin içinde, kendi saatlerinde kesik çizgili "boş" bloklar olarak göstermek. Kart kaldırılmaz; masaüstünde özet olarak kalabilir.
2. Kartı tek satırlık, yatay kaydırılan çiplere küçültüp otomatik kaydırmayı kartı görünür bırakacak şekilde ayarlamak.
3. Otomatik kaydırmayı yalnızca bugün için yapmak; gelecek günlerde kart üstte görünür.

## 4. Yapılmadı / doğrulanamadı (başarılı sayılmamalı)

- Fiziksel iPhone/Android cihaz ve Safari/WebKit testi. Testler Chromium cihaz emülasyonuyla yapıldı.
- APK'nın emülatörde veya cihazda çalıştırılması. Ortamda emülatör yok, yalnızca derleme ve imza doğrulandı.
- Lighthouse ve gerçek GPU'da FPS ölçümü. Yeni animasyonlar yalnızca SVG `pathLength` (650 ms, tek sefer) ve CSS; sürekli döngü yok.
- Ekran okuyucuyla manuel test. ARIA öznitelikleri otomatik olarak kontrol edildi.
- Release (AAB) imzası.

## 5. Bilinen sınırlamalar (ChatGPT raporuyla uyumlu, doğrulandı)

- Boş aralıklar yalnızca Daylen'e kayıtlı zaman bloklarını dikkate alır. Saatsiz işler ve cihaz dışı takvimler hesaba katılmaz.
- Gece yarısını geçen etkinlikler hâlâ 24:00'te kesilir.
- Replay toplam odak süresi dakikaya yuvarlanır; saniye bazlı KPI ile küçük fark olabilir.
- Replay haftanın bugüne kadarki günlerini gösterir. Masaüstünde 7 sütunlu ızgarada sağda boşluk kalır.

## 6. Teslimat

- `daylen-source-rev02-verified.zip`: eksiksiz kaynak kod (film medyası dahil).
- `daylen-chatgpt-lite-rev02.zip`: ChatGPT için hafif paket (film ve Android hariç).
- `daylen-rev02-ekran-goruntuleri.zip`: 36 matris ekranı ve etkileşim ekranları.
- `daylen-dist-rev02.zip`: production web build.
- `daylen-rev02-debug.apk`: Android debug APK.
- Bu rapor.
