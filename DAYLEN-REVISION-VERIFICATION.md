# Daylen — Orbit revizyonu: doğrulama ve stabilizasyon raporu
Lixi Development · 2 Aralık 2026

Bu rapor, ChatGPT'nin hazırladığı **Daylen Orbit** UI/UX revizyonunun (`DAYLEN-REVISION.md`) mevcut kaynak koda
entegrasyonunu, doğrulamasını ve yapılan düzeltmeleri kapsar. Burada "geçti" olarak yazılan her test bu ortamda
gerçekten çalıştırılmıştır. Çalıştırılmayanlar ayrıca "Yapılmadı" bölümünde listelenmiştir.

## 1. Entegrasyon

ChatGPT paketindeki 12 değiştirilmiş/yeni dosya mevcut depoya birebir uygulandı. Paketteki eksikler (PNG ikonlar,
OG görseli, Gradle wrapper JAR, `package-lock.json`) depoda zaten mevcut olduğu için **hiçbir varlık kaybolmadı**.

ChatGPT'nin eklediği özelliklerin **hiçbiri kaldırılmadı veya yeniden yazılmadı**:

- 24 saatlik Orbit kartı. Çakışan bloklar iç halkada gösterilir, toplam süre birleşim olarak hesaplanır.
- Satırlar mevcut görev/etkinlik panelini açar. Tekrarlayan etkinliklerde "yalnızca bu" kapsamı korunur.
- Boş durum ve "Etkinlik ekle" butonu.
- `dashboardOrder` ile eski kart sırasının korunması.
- Alt navigasyon okunabilirliği (11px etiket, `text-muted`).
- Neon kart parlamasının yumuşatılması ve sheen animasyonunun tek sefer çalışması.
- `.label` 12px.

## 2. Bu turda yapılan düzeltmeler

| # | Sorun | Düzeltme | Dosya |
|---|---|---|---|
| 1 | Mobilde Orbit listesi `max-h-[240px] overflow-y-auto` ile **sayfa içinde ikinci bir kaydırma alanı** oluşturuyordu. 6+ etkinlikte parmakla kaydırma sayfa yerine listeye takılıyordu. | Mobilde liste tam yükseklikte akar. İç kaydırma yalnızca masaüstünde (`md:max-h-[264px] md:overflow-y-auto md:overscroll-contain`). | `src/features/today/OrbitCard.tsx` |
| 2 | **PWA güncelleme bildirimi 5,2 sn sonra kayboluyordu.** Kaçıran kullanıcı, uygulamayı tamamen kapatana kadar eski sürümde kalıyordu (Orbit dahil yeni hiçbir şey görünmüyordu). | Toast'a `persistent` seçeneği eklendi. "Yeni sürüm hazır → Güncelle" artık kullanıcı dokunana veya kapatana kadar kalır. Arka arkaya gelen kısa toast'lar onu ekrandan itemez. | `src/store/useUI.ts`, `src/app/pwa.ts` |
| 3 | Toast'taki "Güncelle" ve kapat butonları mobilde çok küçüktü (~24px). Kapat butonunun erişilebilirlik etiketi İngilizce sabitti (`close`). | Butonlar en az 36px dokunma alanı aldı. Etiket `common.close` ile TR/EN oldu ("Kapat"/"Close"). | `src/components/ui/Feedback.tsx` |
| 4 | `dashboardOrder` (kullanıcı verisini koruyan kritik fonksiyon) test edilmemişti. | 5 birim testi eklendi: eski sıra, özel sıra, eksik kartlar, tekrar eden/bilinmeyen kimlikler, boş sıra. | `src/features/today/dashboardOrder.test.ts` |
| 5 | Toast davranışı için test yoktu. | 2 birim testi eklendi: kalıcı toast'ın kalması ve itilmemesi. | `src/store/useUI.test.ts` |
| 6 | E2E smoke testi Orbit'i kapsamıyordu. | 3 yeni kontrol eklendi: boş durum, zamanlı görevin Orbit'te görünmesi, satıra dokununca panelin açılması. | `e2e/smoke.cjs` |

Not: `orbit-card` CSS sınıfı hiçbir yerde tanımlı değil. Zararsız bir stil kancası olarak bırakıldı (ikinci revizyonda
kullanılabilir).

## 3. Çalıştırılan testler ve sonuçları

| Test | Komut / yöntem | Sonuç |
|---|---|---|
| TypeScript tip denetimi | `npm run typecheck` (`tsc --noEmit`) | **Geçti**, 0 hata |
| Birim testleri | `npm test` (Vitest) | **Geçti**: 10 dosya, **54/54** test. Önceki 43 + Orbit matematiği 4 + `dashboardOrder` 5 + toast 2. |
| Production build | `npm run build` | **Geçti**: PWA precache 64 dosya |
| E2E smoke (Chromium, iPhone 13, TR) | `node e2e/smoke.cjs` | **Geçti**: **13/13** kontrol, çalışma zamanı hatası yok |
| Orbit görsel/etkileşim testi | Playwright, gerçekçi örnek veri, 4 varyant | **Geçti**: aşağıda |
| Orbit uç durumları | Playwright, çakışan, gece yarısı ve boş gün | **Geçti**: aşağıda |
| Eski sürümden güncelleme (veri koruma) | Playwright, kalıcı profil, aynı origin'de eski → yeni build | **Geçti**: aşağıda |
| Android debug APK | `npm run android:sync` + `./gradlew assembleDebug` | **Derleme geçti** (`BUILD SUCCESSFUL`). APK: `com.lixidevelopment.daylen` 1.0.0, minSdk 26, targetSdk 36, 8,5 MB. `apksigner verify` (debug imza) geçti. APK'daki web paketi, production build ile aynı hash'e sahip (`app-BTe4nbDM.js`) ve Orbit'i içeriyor. Native kabukta service worker yok (beklenen). |

### Orbit görsel/etkileşim testi (4 varyant)
Varyantlar: iPhone 13 EN koyu, Pixel 7 TR açık, masaüstü 1440px EN koyu, masaüstü TR açık. Hepsinde:

- Orbit kartı bulundu ve 6 zaman bloğu listelendi.
- Dokunmatik cihazlarda `tap`, masaüstünde tıklama ile tekrarlayan "Günlük toplantı" satırı açıldı. Etkinlik paneli "Yalnızca bu" kapsamıyla geldi.
- Kayıtlı kart sırası değişmedi (`focus,stats,next,habits,goals,weekly,quick`). Orbit yalnızca ekranda araya eklendi, veritabanına zorla yazılmadı.
- Hiç çalışma zamanı/konsol hatası olmadı.

Ekran görüntüleri incelendi: açık ve koyu temada kontrast, TR/EN metinler, neon mavi kimlik ve logo korunuyor.

### Uç durumlar

- **Çakışma ve gece yarısı:** 00:00–02:00, 11:30–12:45 (iki etkinlikle çakışıyor) ve 23:00–23:59 eklendi. Çakışan blok iç halkada çizildi. Toplam **9sa 14dk** gösterildi; bu, elle hesaplanan birleşim süresiyle (554 dk) birebir aynı. Yatay taşma yok.
- **Boş gün:** "Bugün için zamanlı plan yok" ve "Etkinlik ekle" gösterildi. Butona dokununca etkinlik paneli açıldı.

### Güncelleme yolu (mevcut kullanıcı verisi)
1. Eski sürüm (`4a97ac2`, Orbit'siz) derlendi ve sunuldu.
2. Kullanıcı onboarding yaptı ve 15:00–16:00 görevini ekledi.
3. Kart sırası özelleştirildi (`quick,next,focus,…`) ve `weekly` gizlendi.
4. Aynı origin'de yeni build sunuldu. İki senaryo test edildi:
   - **"Güncelle"ye dokunma:** yeni service worker devraldı.
   - **Bildirimi kaçırıp uygulamayı kapatıp açma:** yeni sürüm açılışta aktif oldu.

Her iki senaryoda:

- IndexedDB verisi (isim, görev, kart sırası, gizli kartlar) güncellemeden önceki haliyle **birebir aynı** kaldı.
- Orbit, kullanıcının özel sırasında "Sıradaki"nin hemen ardından göründü.
- Gizli kart gizli kaldı ve eski görev Orbit'te listelendi.
- Hata yok.

## 4. Yapılmadı / doğrulanamadı (başarılı sayılmamalı)

- **Gerçek cihaz testi yapılmadı:** fiziksel iPhone (Safari/PWA) ve fiziksel Android. Testler Chromium cihaz emülasyonuyla yapıldı.
- **APK'nın emülatörde veya cihazda çalıştırılması yapılmadı.** Bu ortamda Android emülatörü yok, yalnızca derleme doğrulandı.
- **iOS/WebKit tarayıcı testi yapılmadı.** Yalnızca Chromium kullanıldı.
- **Performans ölçümü** (Lighthouse, FPS profili) bu revizyon için yapılmadı. Orbit statik SVG olduğundan ek animasyon yükü yok.
- **Ekran okuyucu ile manuel erişilebilirlik testi yapılmadı.** Halka `aria-hidden`; aynı bilgi buton listesinde erişilebilir.

## 5. Bilinen sınırlamalar

1. **Bu güncellemeye özel:** halihazırda eski sürümü kullananlar bu sefer eski (5,2 sn'lik) bildirimi görecek. Kaçırırlarsa yeni sürüm uygulama tamamen kapatılıp açılınca devreye girer (test edildi). Kalıcı bildirim bir sonraki güncellemeden itibaren geçerli.
2. "Saat atanmamış N görev" sayısı, geçmiş tarihli ama saatli gecikmiş görevleri de sayar (bunlar bugünün halkasında yer almadığı için). Metin ikinci revizyonda "halkada olmayan" olarak netleştirilebilir.
3. Çok sayıda etkinliği olan günlerde mobilde Orbit listesi uzun olur. Bilinçli tercih: iç içe kaydırma yerine sayfa akışı. İkinci revizyonda "ilk 5 + tümünü gör" düşünülebilir.
4. Gece yarısını geçen etkinlikler gün sonunda (24:00) kesilir. Ertesi günün halkasında devamı gösterilmez.
5. Orbit yayları giriş animasyonu içermiyor. Kart, panodaki diğer kartlarla aynı motion varyantıyla belirir.
6. Orbit'in merkezi saat göstergesi dakikada bir güncellenir (`useNow`).

## 6. Teslimat dosyaları

- `daylen-source-orbit-verified.zip`: eksiksiz kaynak kod. İkonlar, OG görseli, Gradle wrapper ve `package-lock.json` dahil. `node_modules`, `dist`, Android build çıktıları ve film render medyası hariç.
- `daylen-dist-orbit.zip`: production web build (`dist/`, Cloudflare Pages'e doğrudan yüklenebilir).
- `daylen-orbit-debug.apk`: Android debug APK (debug imzalı; Play Store için release imzası gerekir).
- Bu rapor.

## 7. Yeniden üretmek için

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run preview          # ayrı terminalde
node e2e/smoke.cjs       # Playwright + Chromium gerekir
npm run android:apk      # Android SDK gerekir
```
