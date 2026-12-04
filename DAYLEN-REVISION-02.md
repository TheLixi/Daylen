# Daylen — Revizyon 02: Rhythm & Clarity
Lixi Development · 2 Aralık 2026

## Entegrasyon
Temel: `daylen-chatgpt-lite.zip`, arşivdeki commit `fe294c187b8a4d8020eb2e0f32020096c83ad3be`. Önce `DAYLEN-REVISION-VERIFICATION.md` ve bilinen sınırlamalar okundu. ZIP içindeki güncel dosyalar esas alındı; ek MD dökümü eski Orbit-öncesi dosya listesi içerdiğinden üzerine yazılmadı. Arşivdeki tek PNG dosyaları ürün ikonları ve OG görseli; ayrı uygulama ekran görüntüleri yoktu. Dolayısıyla yeni görünüm gerçek tarayıcıda görsel olarak doğrulanmış değildir.

Bu paket bir delta/overlay'dir, bağımsız uygulama değildir. ZIP'i mevcut doğrulanmış deponun köküne aç, aynı yoldaki dosyaları değiştir, yeni dosyaları ekle. Önce mevcut değişikliklerini commit et ve gerçek kullanıcı verisinden yedek al. `android/`, `public/`, `package.json`, kilit dosyası, e2e betiği, bütün eski birim testleri, logo ve depolama/store/şema dosyaları değiştirilmedi. Yeni bağımlılık yok. Şema sürümü ve IndexedDB anahtarları aynıdır. Uygulamada eski verinin korunması yeniden tarayıcıda test edilmelidir.

## Dosya bazında değişiklikler
| Dosya | Değişiklik |
|---|---|
| `src/features/today/OrbitCard.tsx` | İlk 5 plan + aç/kapat kontrolü. Tüm halka verisi korunur; genişletilince tüm satırlar sayfanın doğal akışında gösterilir. İç kaydırma kaldırıldı. Kontrol `aria-expanded`/`aria-controls` içerir. SVG yayları yalnızca girişte 650 ms çizilir; azaltılmış hareket tercihinde animasyon yok. Satır editörlerinin mevcut recurrence kapsamı korunur. |
| `src/features/today/TodayPage.tsx` | Halkada yer almayan açık görevler gerçek timeline üyeliğine göre sayılır. Sonraki etkinliklerin ikinci kartı artık soluk ve üst üste değil; iki ayrı okunabilir kart. Bazı küçük kontrol hedefleri 44 px oldu. Tür+ID anahtarı ile görev/etkinlik kimlik ayrımı. |
| `src/lib/dayRhythm.ts` (yeni) | Yerel saat fazları ve çakışmayan boş aralıkların saf hesabı. Aralık sınırları 15 dakikaya güvenli biçimde yuvarlanır. |
| `src/lib/dayRhythm.test.ts` (yeni) | Faz sınırları, çakışmalar, yuvarlama, kısa aralıklar, geçersiz girişler için 5 Vitest testi. |
| `src/components/layout/LivingAmbient.tsx` (yeni) | Saat fazını ayrı bileşende izleyen, yalnızca dekoratif arka plan. Ek WebGL/animasyon döngüsü yok. |
| `src/app/AppShell.tsx` | Eski sabit ambient yerine LivingAmbient; route/back/overlay davranışı aynı. |
| `src/lib/hooks.ts` | Saat kullanan ekranlar foreground/`pageshow` dönüşünde hemen güncellenir; dinleyiciler temizlenir. |
| `src/features/planner/OpenWindows.tsx` (yeni) | Seçilen tarihte 08:00–22:00 arasında mevcut zaman bloklarına göre en erken 3, en az 30 dakikalık boş aralık. Bugün geçmiş zaman yok, geçmiş tarihte kart yok. Her buton mevcut EventSheet'i 30 dk taslakla açar; onay olmadan veri yazılmaz. |
| `src/features/planner/PlannerPage.tsx` | Boş aralık kartı yalnızca Gün görünümünde tarih seçicinin altında. Mevcut takvim, sürükleme, tekrar kuralları aynı. |
| `src/features/insights/ReplayCard.tsx` (yeni) | Haftalık gerçek `dailySeries` verileriyle toplam görev/odak ve gün gün seçilebilir özet. Otomatik oynatma yok; azaltılmış hareket destekli. Kayıtsız gün için dürüst boş durum. |
| `src/features/insights/InsightsPage.tsx` | Replay, haftalık ve mevcut içgörü verisi olan durumda eklenir; aylık ekran değişmez. |
| `src/components/layout/BottomNav.tsx` | Navigasyon erişilebilirlik adı TR/EN, FAB parlaması azaltıldı, dock için tema uyumlu stil kancası. |
| `src/styles/index.css` | Dört zaman fazında mavi ambient yoğunluğu/konumu, Orbit/Replay/boş aralık yüzeyleri, hover/tap ve reduced-motion, açık tema neon metin rengi ve CTA kontrastı. Odak kartı her temada koyu kaldığı için yerel açık buz mavisi korunur. Mevcut marka logosu ve koyu neon rengi değişmedi. |
| `src/i18n/tr.ts`, `src/i18n/en.ts` | Yeni arayüz metinleri, erişilebilirlik adları ve Orbit sayısı açıklaması. Sözlük anahtarları/placeholder'ları eşleşiyor. |

## Önceki raporun bilinen sınırlamaları
1. Eski PWA bildirimi: mevcut kalıcı toast/PWA güncelleme kodu değiştirilmedi. Eski istemciden ilk güncelleme konusu devam eder.
2. Saat atanmamış görev ifadesi: **düzeltildi**; artık halkada olmayan açık görevler olarak doğru açıklanır.
3. Uzun mobil Orbit: **ele alındı**; 5+ aç/kapat, iç kaydırma yok; genişletilmiş çok uzun günler yine doğal sayfa akışındadır.
4. Gece yarısını aşan etkinlik: **değişmedi**. Mevcut EventSheet aynı günde bitiş > başlangıç ister ve timeline aynı günü esas alır. Bunu kapsamlı recurrence/tarih semantiği değişikliği olmadan varsayımsal şekilde değiştirmedim.
5. Orbit yay animasyonu: **eklendi**, azaltılmış hareket tercihine duyarlı.
6. Dakikalık saat: aynı yaklaşık güncelleme aralığı korunuyor; foreground dönüşünde anında yenileme eklendi. Sürekli saniyelik render yok.

## Bilinçli tasarım kararları / sınırlar
- Living UI yalnızca dekoratif atmosferi değiştirir; kullanıcının açık/koyu veya sistem teması seçimini değiştirmez. Ayar eklenmedi (şema değişmesin). Fazlar yerel 05:00, 12:00, 18:00, 22:00 sınırlarıdır; astronomik gündoğumu değildir. Hareketli arka plan yok.
- Boş takvim aralığı, kişinin gerçekten boş olduğunun garantisi değildir; yalnızca kayıtlı zaman bloklarını dikkate alır. Tamamlanmış zaman blokları da planlanan süreye dahildir. Saatsiz işler, cihaz dışı takvim ve gece yarısını geçen kayıtların ertesi gün devamı hesaba katılmaz. İlk üç uygun aralık, 30 dk taslak ve 08–22 sınırları bu revizyonun tasarım tercihidir; otomatik görev taşıma veya AI yok.
- Replay bir haftalık yerel veri görünümüdür, video oluşturmaz/paylaşmaz. Haftanın bugüne kadar olan günlerini gösterir. `dailySeries` oturumları dakika bazında yuvarladığı için toplam, saniye bazlı ana KPI'dan küçük fark gösterebilir. Bilinmeyen veriye varsayım yapılmaz.
- Fluid Engine: yalnızca yerel giriş/tap etkileşimleri ve kart yüzeyleri. Tam karttan editöre shared-element morphing, Smart Dock yeniden mimarisi, backend/AI, swipe-to-delete ve native push bu revizyonda yapılmadı. Daha büyük değişikliklerin gerçek cihaz testi ve mevcut davranışlarla uyumu önce doğrulanmalı.
- Kontrast: açık tema neon #0091c7 → #00749f; düz beyaz zeminde hesaplanan oran 3,57:1 → 5,25:1, açık surface #e9eff6 üzerinde 4,54:1. Beyaz CTA yazısı için yeni gradyan durakları 5,03:1–7,57:1. Bunlar düz renk hesaplarıdır; tam erişilebilirlik sertifikası değildir. Tüm ekran, opaklık ve kullanıcı kategori renkleri ayrıca denetlenmeli.

## Bu turda gerçekten doğrulananlar
- Node 22.16.0, global TypeScript 5.8.3.
- Saf `dayRhythm.ts` ve iki dil sözlüğü bağımsız strict TypeScript derlemesi başarılı (proje bağımlılıkları gerektirmeyen izole kontrol).
- Node assert ile 7 deterministik doğrulama, 1000 sabit tohumlu rastgele takvim senaryosu (sınırlar, süre, 15 dk katları ve çakışmasızlık) başarılı.
- TR/EN tüm sözlük anahtarları ve değişken placeholder eşitliği başarılı.
- 98 TS/TSX dosyası TypeScript `transpileModule` sözdizimi/izole transpile kontrolü: 0 hata tanısı. CSS PostCSS parse başarılı. Bunlar proje typecheck ya da build değildir.
- Orijinal ZIP'e byte karşılaştırması: tüm `src/data/`, `src/store/`, `e2e/`, mevcut testler ve `src/` dışındaki orijinal dosyalar değişmemiş. Yalnızca 15 yeni/değişmiş kaynak dosya + bu rapor paketlendi.

## Çalıştırılamayan testler
- `npm ci --offline`: ENOTCACHED (Zustand paketi yok). Normal `npm ci` 12 sn denemesinde tamamlanmadı; gerekli npm paketleri kurulamadı.
- `npm run typecheck` ve `npm run build`: `node`, `vite/client`, `vite-plugin-pwa/client` tipleri bulunmadığı için TS2688; proje derleme sonucu bilinmiyor.
- `npm test`: Vitest bulunmadı. Önceki 54 test ve yeni 5 test bu turda Vitest ile çalıştırılmadı.
- `npm run test:e2e`: Playwright bulunmadı. Önceki 13 kontrol bu turda yeniden geçilmiş sayılamaz.
- Tarayıcı render/ekran görüntüsü, dokunmatik, FPS, Lighthouse, WebKit/Safari, fiziksel Android/iOS, APK/AAB, IndexedDB yükseltme ve PWA güncelleme testi yapılmadı.

## Claude için entegrasyon kabul listesi
1. `npm ci`, `npm run typecheck`, `npm test` (54 eski + 5 yeni, beklenen 59), `npm run build`, ayrı terminalde `npm run preview`, Playwright kurulu ortamda `npm run test:e2e`. Test sayısı gerçek çıktıdan raporlanmalı.
2. Orbit: boş/1/5/6/20 öğe, genişlet/daralt, kaydırma ve satır editörü; tekrar eden etkinlik “yalnızca bu”; eski dashboard order ve hidden kartları; reduced motion.
3. Gün planlayıcı: bugün/gelecek/geçmiş, üst üste etkinlikler, kısa boşluk, geç saat ve boş gün; 30 dk taslağın tarih/saatleri; iptal veri yazmamalı; kaydet gerçek etkinlik eklemeli; sürükleme ve yeniden boyutlandırma bozulmamalı.
4. Replay: haftanın ilk ve son günü, boş hafta, veri bulunan hafta, dil değiştirme, açık/koyu tema, 320/390/1440px; ay görünümünde Replay yok.
5. Living UI: saat fazı sınırları ve uygulamaya dönüş; açık/koyu/sistem, reduced-motion; eski kullanıcı yedeğini aynı origin'de önce/sonra kıyasla.
6. Türkçe ve İngilizce × açık ve koyu tema × 320px, 390px ve 1440px; özellikle yeni kartlar, FAB kontrastı, klavye gezinmesi. Gerçek Safari ve Android cihaz varsa kontrol et. 13 eski E2E kontrolünü aynen koru; yeni etkileşimleri ayrıca testle.
7. Başarılı doğrulamadan sonra production ZIP ve varsa debug APK üret. AAB için release doğrulamasını ayrı yap.

## Sonraki yaratıcı fikirler
- **Fluid Engine:** editör ile kaynak kart arasında güvenli shared-layout geçişleri; klavye ve reduced-motion birlikte.
- **Daylen Capture:** tek satır hızlı not/görev yakalama, kullanıcı onayıyla yapılandırma; mevcut veri alanlarıyla mümkün.
- **Daylen Night:** kullanıcı isteğiyle günün tamamlananlarını ve yarının ilk planlarını sakin bir ekranda göster; baskı ve zorunlu streak yok.
- **Spatial:** klavye ile de kullanılabilen kart yeniden sıralama; kart boyutlandırma ancak şema tasarımı onaylandığında.
