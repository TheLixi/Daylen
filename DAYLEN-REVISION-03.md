# Daylen — UI/UX Revizyon 03 · Flow & Precision
Lixi Development · 2 Aralık 2026

## Taban ve amaç
Taban: `daylen-chatgpt-lite-rev02.zip`, ZIP yorumundaki commit `79a45e5781725fcb5d37a40913326ae04a09ba33`. Önce `DAYLEN-REVISION-02-VERIFICATION.md` okundu. Raporda önceki sürümün 59/59 Vitest, 13/13 smoke, 57/57 etkileşim kontrolü ve 36 ekranlık görsel matristen geçtiği belirtiliyor; bunlar Revizyon 03'ün değil, taban sürümün doğrulamasıdır. Ayrı ekran görüntüsü arşivi bu teslimatta yok. Bu revizyon kaynak kodu ve doğrulama raporu üzerinden hazırlandı.

Amaç: açık tasarım bulgusunu gidermek, klavyeyle kullanım ve düzenleme pencerelerini güçlendirmek, küçük ama etkili görsel iyileştirmeler. Bu paket tam kaynak kod değil; yalnızca değişen/yeni dosyalar ve bu rapor. Mevcut doğrulanmış depoya klasör yapısını koruyarak uygulanmalı.

## Değişiklikler

### 1. Open Windows — zaman çizelgesiyle bütünleşme
- Bugün açılışında şimdiye yakın otomatik kaydırma korunuyor. Diğer tarihlerde tarih şeridi ve özet kartı görünür kalsın diye sayfa başına gidiliyor. Azaltılmış harekette otomatik kaydırma anlık.
- Zaman çizelgesinde ilk üç uygun aralık kendi saatlerinde kesik kenarlı, hafif mavi arka planlı bölge olarak görünür. Bölgenin ilk 28 px'inde açıkça etiketlenmiş etkinlik taslağı butonu var; kalan alan normal boş çizelge tıklamalarına açık. Gerçek etkinlikler daha üst katmanda kalır.
- Üstteki mevcut öneri kartı yerinde ve mevcut etiket/etkileşim sözleşmesi değişmedi. İki gösterim tek `calendarWindows` yardımcı fonksiyonunu ve PlannerPage'deki ortak saati kullanır. Böylece geçmiş saatleri göstermeme, 08:00–22:00 aralığı, 15 dakikaya konservatif yuvarlama ve en fazla üç öneri aynı kalır.
- Taslak her zaman ilgili gün ve başlangıç saatini, en çok 30 dakikalık süreyi taşır. Kaydetmeden herhangi bir kayıt yapılmaz; mevcut editör üzerinden çalışır.
- Şimdi çizgisi saat etiketinin ön plan rengi her iki temanın `on-neon` token'ına taşındı.

### 2. Tarih şeridi — okunabilirlik ve klavye
- Aktif tarih kapsülü daha derin electric-blue degrade ve beyaz metin kullanıyor; marka neon parlaması korunuyor. Beyaz yazı degrade uçlarında WCAG sRGB formülüyle 5,64:1 ve 8,42:1. Şimdi etiketi açık temada 5,25:1, koyu temada 9,62:1 (katı token renklerine göre).
- Tarih şeridi TR/EN isimlendirildi, her günün tam tarih erişilebilir adı ve bugün için aria-current eklendi. Yalnızca seçili gün Tab sırasına giriyor; Sol/Sağ ok bir gün, PageUp/PageDown bir hafta, Home bugün. Seçimden sonra odak yeni seçime taşınır. Tıklama ve dokunma korunur.

### 3. Sheet / Flow — düzenleme deneyimi
- Ortak Sheet, daha kontrollü spring (420/38/0,9) ve küçük desktop giriş/çıkış dönüşümü kullanır. Reduced motion durumunda panel yalnızca kısa opacity animasyonu yapar.
- Kapatma düğmesi 44×44 px. Mobilde sürükleyerek kapatma başlık/close butonundan ayrıldı; tutamaçtan çalışmaya devam eder.
- `aria-labelledby` gerçek başlık id'sine bağlanır; sağlanmış `labelledBy` önceliklidir. Panel programatik odak alabilir.
- Açık panel yığını ile sadece en üst pencere Escape ve Tab yönetir. Görev editörü üstüne silme onayı gibi durumlarda iki panel birden kapanmasın diye Escape capture aşamasında durdurulur. Gövde scroll lock son panel kapanana kadar korunur.
- Yeni kayıt formu/typing confirmation otomatik odağı Sheet içinde `data-sheet-autofocus` ile yönetiliyor; mevcut kayıt açılırsa panel odaklanır. Kapanışta mevcut ve uygun önceki odak geri yüklenir. Açan elemanın kaldırıldığı durumlarda aynı elemanı geri getirmek mümkün değildir. Fiziksel iOS/Android klavyesinin açılma davranışı doğrulanmadı.
- Bu, Fluid Engine için ilk temel iyileştirme; kartın gerçek geometrik morph ile editöre dönüşmesi **uygulanmadı**. Büyük bir route/motion yeniden yazımı veya View Transition API eklenmedi.

### 4. Replay
- Haftanın görüntülenen günleri, sabit yedi sütun yerine mevcut gün sayısına göre eşit genişlikte yerleşir. Haftanın başında sağda boş sütun kalmaz. Mevcut veriler, seçili gün, ekran okuyucu açıklamaları ve aylık görünüm davranışı değişmedi.

## Dosya manifesti (ZIP kökü depo köküdür)
| Dosya | Amaç |
|---|---|
| `src/features/planner/PlannerPage.tsx` | Ortak zaman durumu |
| `src/features/planner/OpenWindows.tsx` | Ortak boş aralık mantığı |
| `src/features/planner/DayTimeline.tsx` | Kesik çizgili zaman aralıkları, kaydırma, saat kontrastı |
| `src/features/planner/DateStrip.tsx` | Tarih kontrastı, erişilebilir isim ve klavye |
| `src/features/insights/ReplayCard.tsx` | Gün sayısına duyarlı Replay grid |
| `src/components/ui/Sheet.tsx` | Ortak panel motion, odak, Escape, scroll lock, kapatma hedefi |
| `src/components/ui/Feedback.tsx` | Onay paneli autofocus işareti |
| `src/features/sheets/TaskSheet.tsx` | Autofocus işareti |
| `src/features/sheets/EventSheet.tsx` | Autofocus işareti |
| `src/features/sheets/HabitSheet.tsx` | Autofocus işareti |
| `src/features/sheets/GoalSheet.tsx` | Autofocus işareti |
| `src/i18n/tr.ts` | 3 yeni çeviri anahtarı |
| `src/i18n/en.ts` | 3 yeni çeviri anahtarı |
| `src/lib/dayRhythm.ts` | Paylaşılan saf calendarWindows fonksiyonu |
| `src/lib/calendarWindows.test.ts` | 4 yeni Vitest senaryosu |
| `DAYLEN-REVISION-03.md` | Bu rapor |

## Gerçekte yapılan doğrulama
- Node 22.16.0 / global TypeScript 5.8.3 parser ile 99 TS/TSX dosyasının syntax parse kontrolü: 0 parse hatası. Bu, projenin dependency-aware typecheck'i değildir.
- Mevcut `dayRhythm.test.ts` (5) ve yeni `calendarWindows.test.ts` (4) dosyalarının test gövdeleri, TypeScript transpile ve bağımsız Node assert harness ile çalıştırıldı: 9/9. Vitest'in kendisi çalıştırılmadı.
- Sabit seed ile 1.000 takvim senaryosu: geçmişe taşmama, saat sınırları, minimum süre, 15 dk hizası, gerçek bloklarla kesişmeme ve en fazla 3 öneri kontrolleri geçti.
- TR/EN sözlükleri: 456 anahtar, birebir eşleşme. Yeni üç anahtar iki dilde mevcut.
- ZIP tabanına byte düzeyinde kıyas: `src/data/**`, `src/store/**`, marka logo/ikonları, package.json ve lock, tüm mevcut testler ve e2e betikleri değiştirilmedi. Yeni dependency yok, şema migration yok. Veri koruma canlı tarayıcıda bu tur doğrulanmadı.
- Arşiv yalnızca byte düzeyinde farklı olan 15 kaynak/test dosyası ve bu rapordan oluşturuldu; ZIP CRC testi ve manifest doğrulaması yapıldı.

## Çalıştırılamayanlar / sınırlamalar
- `npm ci --offline` ENOTCACHED (zustand tarball cache'de yok); registry.npmjs.org DNS çözümlemesi başarısız. Tam `npm run typecheck`, `npm run build`, `npm test`, `npm run test:e2e`, `npm run test:e2e:interactions` bu ortamda doğrulanmadı. Dolayısıyla eski 59 + 4 yeni = beklenen 63 testin tamamı geçmiş olarak raporlanamaz.
- Gerçek ekran görüntüleri, Chromium/WebKit, fiziksel cihaz, PWA upgrade, klavye ekran okuyucu ve FPS performansı çalıştırılmadı. Bu sürüm yayın öncesi doğrulanmalı.
- Revizyon 02 raporundaki gece yarısını geçen etkinlik sınırı, saatsiz işler/harici takvimlerin hesaba katılmaması ve Replay dakika yuvarlaması değişmedi. Boş aralıklar sadece kayıtlı takvime göre; bu sürelerin doldurulması gerekmez.
- Bugün otomatik kaydırmada ilk boş pencere uzaktaysa yine ekranda olmayabilir; artık kendi saatinde görünür ve üst özet kartı da korunur. Kısa boş aralık içi düğme 28px; üst özet kartında büyük dokunma alternatifi vardır. Gerçek ekranlarda dokunma ve odak hareketleri doğrulanmalı.

## Claude için doğrulama planı
1. Rev03 ZIP'i doğru repo kökünde, Rev02 doğrulanmış commit üzerinde aç; logo/veri şeması/önceki testler değişmemeli.
2. `npm ci`, `npm run typecheck`, `npm test` (63 beklenir), `npm run build`, `npm run preview`, `npm run test:e2e`, `npm run test:e2e:interactions` çalıştır. Mevcut testleri gevşetme.
3. 10:41 sabit saatinde Bugün açılışında çizgi, 12:00'daki boş aralık ve mevcut olayların katmanını incele. `data-window-start` ile ilk çizelge önerisini seç; editör başlangıç/bitişini kontrol et; vazgeçince IndexedDB değişmemeli. Kaydet, önerinin yeniden hesaplandığını doğrula. Gelecek tarih sayfa başından açılmalı; geçmişte öneri olmamalı. Azaltılmış hareketi de kontrol et.
4. TR/EN × koyu/açık × 320/390/1440; takvim, Replay, görev düzenleme sheet. Tarih şeridinin Tab, Sol/Sağ, PageUp/PageDown, Home davranışı ve seçili gün odağını kontrol et.
5. Mevcut görev kartını klavyeyle aç, Tab ve Shift+Tab odağını test et. Silme onayını aç, Escape yalnızca onayı kapatsın ve alt panel açıkken scroll lock korunsun. İkinci Escape editörü kapatsın. Kapat düğmesi ve tutamaç sürüklemesi birbirinden bağımsız çalışmalı. Yeni kayıt autofocus ve onay metni girişi de test edilsin. Dışarıda kaldığı veya kaldırıldığı durumlarda focus restore üzerinde özellikle dur.
6. Aynı origin üzerinde rev02→rev03 güncelleme ile kullanıcı verisinin byte/logical eşitliğini ve service worker güncellemesini yeniden doğrula. Fiziksel cihaz / Safari testlerini olanak varsa yap, yoksa sınırlama olarak yaz.
7. Güncel kaynak, gerçek ekran görüntüleri ve doğrulama raporu teslim et. Hiçbir çalıştırılmamış testi başarılı sayma.

## Sonraki tasarım fikirleri (uygulanmadı)
- Fluid Engine: seçili kartla editör arasında motion layout shared-element geçişi; yalnızca performans ve erişilebilirlik testinden sonra.
- Capture: tek satırlık hızlı yakalama, kullanıcı onayıyla görev/not oluşturma; yerel-first, otomatik kayıt yok.
- Night: gün sonu özeti ve yarın önizlemesi; tamamlama baskısı yaratmadan, isteğe bağlı.
- Planlayıcıda kaydırmadan erişilebilen bir “gün başına dön” kısayolu; boş aralıkların gerçek ekran deneyimi sonrası değerlendirilmeli.
