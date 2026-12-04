# Daylen — Revizyon 03 (Flow & Precision): doğrulama raporu
Lixi Development · 2 Aralık 2026

Bu rapor, ChatGPT'nin üçüncü UI/UX revizyonunun (`DAYLEN-REVISION-03.md`) doğrulanmış Revizyon 02 koduna (commit `79a45e5`)
entegrasyonunu ve testlerini kapsar.

"Geçti" olarak yazılan her test bu ortamda gerçekten çalıştırıldı (Chromium, Playwright, Node 22). Çalıştırılamayanlar
5. bölümde ayrıca listelenmiştir.

## 1. Entegrasyon

Paketteki 15 kaynak/test dosyası ve rapor depoya birebir uygulandı. Paketin tabanı (`79a45e5`) depodaki son commit ile
aynıydı, çakışma olmadı. Şema, `src/data`, `src/store`, logo ve eski testler değişmedi.

ChatGPT'nin hiçbir özelliği kaldırılmadı. Korunan özellikler:

- Zaman çizelgesi içindeki boş aralıklar.
- Ortak `calendarWindows` fonksiyonu.
- Güne göre planlayıcı kaydırması.
- Tarih şeridi klavye ve erişilebilirlik desteği.
- Sheet yığını (Escape, odak, kaydırma kilidi), autofocus, sheet animasyonu.
- Gün sayısına göre Replay ızgarası.

Revizyon 02 raporundaki açık bulgu **giderildi**. Bugün açılışında hem 10:41 çizgisi hem de 12:00 boş aralığı ekranda
görünüyor (çizgi 216 px'te, aralık 323 px'te; iPhone 13).

## 2. Bu turda yapılan düzeltmeler (2 küçük değişiklik)

| # | Bulgu | Düzeltme | Dosya |
|---|---|---|---|
| 1 | **Tarih şeridindeki seçili gün hapı koyu temada neon kimliğini kaybetmişti.** ChatGPT hapı okunabilirlik gerekçesiyle koyu maviye çevirmiş. Ölçüm: eski neon hap koyu temada **9,8–11,4:1** kontrastlıydı, yenisi 5,6–8,4:1, yani daha düşük. Sorun yalnızca açık temadaydı: Revizyon 02 açık temada neon rengini koyulaştırdığı için eski hap orada 3,67:1'e düşüyordu. | Koyu temada imza neon hap geri geldi (koyu yazı, 9,9/8,5:1). Açık temada ChatGPT'nin koyu mavi hapı ve beyaz yazısı korundu (5,6–8,4:1). Tarayıcıda hesaplanan renklerle doğrulandı. | `src/features/planner/DateStrip.tsx` |
| 2 | **320 px'te Türkçe görev editöründe "Tamamlandı" kesiliyordu.** Durum seçicisi taşıyordu. İlk sürümden beri var olan bir sorundu; Revizyon 03'ten kaynaklanmıyor. | Bölümlü seçicide 360 px altında yatay iç boşluk 16 px'ten 8 px'e indi. İlk denemem (etiketleri kısaltmak) masaüstünde "Week/Month" etiketlerini gereksiz kısalttığı için geri alındı. Son halde 48 ekranın hiçbirinde taşma veya kesilme yok. | `src/components/ui/Controls.tsx` |

Eklenen test:

- `e2e/flow.cjs`: Revizyon 03 için **46 kontrollük** kalıcı akış testi.
- `package.json`: `npm run test:e2e:flow` betiği.

## 3. Çalıştırılan testler ve sonuçları (son kodla)

| Test | Komut / yöntem | Sonuç |
|---|---|---|
| TypeScript | `npm run typecheck` | **Geçti**, 0 hata |
| Birim testleri | `npm test` (Vitest) | **Geçti**: 12 dosya, **63/63** (59 eski + 4 yeni `calendarWindows`) |
| Production build | `npm run build` | **Geçti**: PWA precache 65 dosya |
| E2E smoke | `npm run test:e2e` | **Geçti**: **13/13** |
| Revizyon 02 etkileşimleri | `npm run test:e2e:interactions` | **Geçti**: **57/57** |
| Revizyon 03 akış testleri | `npm run test:e2e:flow` | **Geçti**: **46/46**, ayrıntılar aşağıda |
| Görsel matris | TR/EN × koyu/açık × 320/390/1440 px × 4 ekran (planlayıcı açılış, planlayıcı üst, Replay, görev editörü) | **48/48** ekran: sorun yok (ayrıntılar aşağıda) |
| Veri koruma | Kalıcı profil, aynı origin'de `79a45e5` → Revizyon 03 | **Geçti**: iki senaryoda veri birebir aynı |
| Kontrast | WCAG formülüyle bağımsız hesap ve tarayıcıda okunan renkler | **Doğrulandı**: aşağıda |
| Android debug APK | `cap sync` + `./gradlew assembleDebug` | **Derlendi**: imza önceki APK'larla aynı, planlayıcı paketi web build ile aynı hash |

Görsel matriste her ekranda şunlar kontrol edildi ve hiçbiri görülmedi:

- yatay taşma,
- kesik metin,
- bölümlü seçicide taşma,
- gereksiz kısaltılmış etiket,
- konsol hatası.

### Akış testlerinin kapsamı (46 kontrol)

**Zaman çizelgesindeki boş aralıklar**

- Kart ve çizelge aynı 3 aralığı gösteriyor: 12:00, 13:30, 15:30.
- Bugün açılışında "şu an" çizgisi ve ilk aralık aynı ekranda.
- Aralıklar gerçek etkinliklerle hiç çakışmıyor; dokununca öndeki etkinlik yakalanıyor.
- `data-window-start` düğmesi 12:00–12:30 taslağı açıyor. Escape kapatıyor ve **hiçbir şey yazılmıyor**.
- Kaydedince etkinlik oluşuyor ve aralıklar yeniden hesaplanıyor (13:30, 15:30, 17:00).
- Gelecek tarih sayfanın başından açılıyor (scrollY 0, kart görünür, ilk aralık 08:00).
- Aralık düğmesinin altına dokunmak normal boş çizelge davranışını koruyor (09:30 taslağı açılıyor).
- Geçmiş tarihte aralık yok.

**Otomatik kaydırma**

| Ayar | Sonuç |
|---|---|
| Tam hareket | Bugün "şu an"a yumuşak kaydırma (33 ara kare) |
| Azaltılmış hareket | Anında atlama (0 ara kare) |

**Tarih şeridi** (TR ve EN)

- Yerelleştirilmiş adı var ("Tarih seç" / "Choose a date").
- Tab sırasında yalnızca seçili gün var; bugün `aria-current="date"` taşıyor.
- Ok tuşları birer gün, PageUp/PageDown birer hafta oynatıyor, Home bugüne dönüyor. Odak seçimi izliyor.
- Her günün tam tarihli erişilebilir adı var.

**Sheet yığını** (masaüstü, klavye)

- Orbit satırında Enter editörü açıyor ve odak içeri taşınıyor; editörün adı görünen başlığından geliyor.
- 50 Tab ve Shift+Tab basışında odak editörün içinde kaldı.
- Silme onayı editörün üstünde açılıyor ve kaydırma kilitli.
- **İlk Escape** yalnızca onayı kapatıyor: editör açık, kilit sürüyor, hiçbir şey silinmedi, odak editöre dönüyor.
- **İkinci Escape** editörü kapatıp kilidi bırakıyor; odak editörü açan Orbit satırına dönüyor.
- Silme onaylanınca görev siliniyor ve iki panel de kapanıyor. Açan satır artık olmadığı için odak `body`'ye düşüyor, hata yok.
- Yeni görevde başlık alanı odaklı. "Tüm verileri sıfırla"da onay kelimesi alanı odaklı; Escape tüm veriyi koruyor.

**Mobil sheet**

- Tam harekette panel aşağıdan kayarak açılıyor (25 kare). Azaltılmış harekette kayma yok, yalnızca kısa bir solma var.
- Kapat düğmesi 44×44 px.
- Başlık alanını sürüklemek paneli kapatmıyor, tutamacı sürüklemek kapatıyor.

**Replay**

- Gösterilen 4 gün için 4 sütun var; sağda boşluk kalmıyor.

### Veri koruma
Revizyon 02 build'inde (`79a45e5`) kullanıcı ve görev oluşturuldu, kart sırası özelleştirildi, bir kart gizlendi. Ardından
aynı origin'de Revizyon 03 sunuldu. İki senaryoda da (bildirime dokunma, uygulamayı kapatıp açma) IndexedDB verisi
birebir aynı kaldı. "Yeni sürüm hazır" bildirimi 7 saniye sonra hâlâ ekrandaydı. Hata yok.

### Kontrast (bağımsız hesap)

| Öğe | Eski | Revizyon 03 | Son hal |
|---|---|---|---|
| Seçili gün hapı, koyu tema | 9,8–11,4:1 (neon, koyu yazı) | 5,6–8,4:1 (mavi, beyaz yazı) | **8,5–9,9:1 (neon)** |
| Seçili gün hapı, açık tema | 3,67:1 (Revizyon 02 sonrası) | 5,6–8,4:1 | **5,6–8,4:1 (ChatGPT'nin hali)** |
| "Şu an" etiketi, açık tema | 3,67:1 | 5,25:1 | 5,25:1 |
| "Şu an" etiketi, koyu tema | — | 9,62:1 | 9,62:1 |

## 4. Bilinen davranışlar ve sınırlamalar

- **Silme sonrası odak:** Editörü açan öğe silindiğinde odak `body`'ye düşüyor. Hata değil ama klavye kullanıcısı için
  ideal değil. Bir sonraki revizyonda listede bir sonraki öğeye taşınabilir.
- **Kısa aralık düğmesi 28 px:** Önerilen 44 px'in altında. Üstteki kartta aynı aralıklar için büyük düğmeler var.
- **Bugün ilk boş aralık uzaksa** (ör. akşam) açılışta ekranda olmayabilir. Kartta ve kendi saatinde yine erişilebilir.
- **Tarayıcı tarih/saat alanları** (ör. "02:00 PM"): Bu alanlar uygulamanın dilini değil, tarayıcı veya cihazın dilini
  izliyor. Test ortamındaki Chromium İngilizce çalıştığı için ekran görüntülerinde AM/PM görünüyor. Türkçe bir telefonda
  24 saat biçiminde görünmesi beklenir, ancak bunu gerçek cihazda doğrulamadım.
- Revizyon 02'deki sınırlamalar değişmedi: gece yarısını geçen etkinlikler, saatsiz işler ve harici takvimler hesaba katılmıyor; Replay dakika yuvarlaması.

## 5. Yapılmadı / doğrulanamadı (başarılı sayılmamalı)

- Fiziksel iPhone/Android ve Safari/WebKit testi. Mobil klavyenin autofocus ile açılma davranışı gerçek cihazda doğrulanmadı.
- APK'nın emülatörde veya cihazda çalıştırılması. Ortamda emülatör yok, yalnızca derleme ve imza doğrulandı.
- Ekran okuyucuyla (VoiceOver/TalkBack) manuel test. ARIA öznitelikleri otomatik olarak kontrol edildi.
- Lighthouse ve gerçek GPU'da FPS ölçümü.
- Release (AAB) imzası.

## 6. Teslimat

- `daylen-source-rev03-verified.zip`: eksiksiz kaynak.
- `daylen-chatgpt-lite-rev03.zip`: ChatGPT için hafif paket.
- `daylen-rev03-ekran-goruntuleri.zip`: 48 matris ekranı ve akış ekranları.
- `daylen-dist-rev03.zip`: production web build.
- `daylen-rev03-debug.apk`: Android debug APK.
- Bu rapor.
