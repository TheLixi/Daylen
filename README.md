<p align="center">
  <img src="public/logo.svg" width="72" height="72" alt="Daylen logo" />
</p>

<h1 align="center">Daylen</h1>
<p align="center"><b>Make every day yours.</b><br/>Daha az düşün. Daha çok yaşa.</p>
<p align="center">Personal Productivity & Life Management · <b>Lixi Development</b></p>

---

Daylen; görevleri, planlayıcıyı, alışkanlıkları, hedef/projeleri, odak (Pomodoro) zamanlayıcısını,
notları ve içgörüleri tek bir **local-first** PWA'da toplayan kişisel yaşam yönetimi uygulamasıdır.
Tüm veriler cihazdaki IndexedDB'de tutulur; hesap, sunucu veya ücretli API gerekmez.

Proje iki parçadan oluşur:

| Yol     | İçerik                                                                 |
| ------- | ---------------------------------------------------------------------- |
| `/`     | Tanıtım sitesi (landing page): 3D cam hero, telefon önizlemeleri, bento özellikler, SEO/OG |
| `/app/` | Kurulabilir PWA: Bugün, Görevler, Planlayıcı, Alışkanlıklar, Projeler, Odak, Notlar, İçgörüler, Profil |

## İçindekiler

- [Özellikler](#özellikler)
- [Teknoloji](#teknoloji)
- [Kurulum ve geliştirme](#kurulum-ve-geliştirme)
- [Production build](#production-build)
- [Testler](#testler)
- [Cloudflare Pages'e yayınlama](#cloudflare-pagese-yayınlama)
- [Capacitor ile Android / iOS](#capacitor-ile-android--ios)
- [Mimari](#mimari)
- [Veri, yedekleme ve şema sürümleri](#veri-yedekleme-ve-şema-sürümleri)
- [Bilinen sınırlamalar ve eksikler](#bilinen-sınırlamalar-ve-eksikler)
- [Doğrulama raporu](#doğrulama-raporu)

## Özellikler

**Açılış ve onboarding**
- Animasyonlu splash (logo çizilir, güneş ufuktan doğar).
- React Three Fiber ile özgün **cam "zaman sarmalı"** (transmission materyali, kromatik sapma, Lightformer stüdyo ışığı, post-processing'siz hafif parıltı, yavaş dönüş, imleç paralaksı).
- Performans: telefonlarda three.js'in yerleşik transmission malzemesi (yarım çözünürlüklü kırılma tamponu), masaüstünde
  drei MeshTransmissionMaterial; piksel yoğunluğu PerformanceMonitor ile kare hızına göre düşer, yetmezse hafif malzemeye
  geçilir. Sahne giriş animasyonlarından sonra yüklenir ve ilk kareler çizilince belirerek gelir (yükleme sırasında
  yalnızca yumuşak bir ışık görünür). QA için `?gl=high|low` ve `?glass=full|lite` parametreleri.
- Düşük performanslı cihazlar, yazılım GPU'su, veri tasarrufu modu ve "azaltılmış hareket" için hafif **SVG/CSS cam alternatifi**.
- 5 adımlı, atlanabilir onboarding: ad, kullanım amacı (dashboard kart düzenini belirler), tema + dil, hazır ekranı; yedek dosyasından geri yükleme.

**Bugün (dashboard)**
- Saate göre karşılama, tarih, bildirim merkezi (rozetli), komut menüsü kısayolu.
- **Günün odağı**: yerel verilerden şeffaf kurallarla hesaplanır (öncelik, gecikme, bugün bitiyor mu, devam ediyor mu). Yapay zekâ gibi gösterilmez.
- Asimetrik Bento Grid: bugünkü görevler, devam eden (kalan planlı süre), bu hafta tamamlanan, sıradaki etkinlikler, alışkanlık özeti (ilerleme halkası), hedefler, haftalık grafik (Recharts), hızlı erişim.
- Kartlar sürükle-bırak ile sıralanabilir, gizlenebilir. Tüm sayılar gerçek verilerden gelir.

**Görevler**
- Oluşturma/düzenleme/silme (geri al destekli), öncelik, kategori, etiket, alt görevler (sıralanabilir), son tarih, planlayıcıda zaman bloğu, tekrar (günlük/haftalık+günler/aylık, aralıklı).
- Sürükle-bırak sıralama, arama, öncelik/kategori filtreleri, Bugün/Yaklaşan/Tümü/Arşiv görünümleri.
- Animasyonlu tamamlama (halka dolar, tik çizilir, parçacık patlaması, üstü çizilir), tamamlanan arşivi ve geri yükleme.
- Mobilde premium bottom sheet (tutamaç, aşağı kaydırarak kapatma), masaüstünde cam modal.

**Planlayıcı**
- Yatay kaydırılabilir tarih seçici (yaylı seçim hapı), dikey 24 saat zaman çizelgesi.
- Gerçek zamanı gösteren neon çizgi, boş alana dokunarak etkinlik oluşturma.
- **Sürükle-bırak taşıma** (fare: sürükle; dokunmatik: basılı tut + sürükle, 15 dk'ya yapışır).
- **Süre uzatma/kısaltma:** her bloğun alt kenarındaki tutamacı sürükle (dokunmatikte basılı tutmaya gerek yok;
  en az 15 dk, 15 dk adımlarla). Klavyeyle: tutamaca odaklan, ↑/↓ ile 15'er dakika.
- **Tekrarlayan etkinlikler:** günlük / haftalık (birden fazla gün seçilebilir) / aylık, "her N" aralığı ve isteğe bağlı
  bitiş tarihi. Ayın 29–31'ine kurulan aylık seriler kısa aylarda son güne düşer.
- Bir serinin tek tekrarı açıldığında **"Yalnızca bu" / "Tüm seri"** seçimi: yalnızca bu tekrarı düzenlemek veya silmek
  onu seriden ayırır (seri o tarihi istisna olarak tutar); geri alınabilir. Bir tekrarı sürükleyerek taşımak ya da
  süresini değiştirmek de yalnızca o günü etkiler.
- Çakışan öğeler yan yana sütunlara yerleşir ve uyarı ikonu alır.
- Gün / Hafta / Ay görünümleri; görev zaman blokları ile etkinlikler tek çizelgede; saatsiz görevler ayrı şeritte.

**Alışkanlıklar**
- Simge, renk, planlı günler, günlük hedef (çoklu sayaç), isteğe bağlı hatırlatıcı.
- Haftalık görünüm (geçmiş günleri işaretleme) ve aylık aktivite ısı haritası, ilerleme halkaları.
- Suçluluk yaratmayan dil: "zincir kırıldı" yok; dinlenme günleri sayılmaz, bugün henüz yapılmadıysa oran düşmez.

**Hedefler ve projeler**
- Kısa/uzun vadeli hedefler ve projeler, kilometre taşları (tarihli), projeye bağlı görevler.
- Kilometre taşı + görevlerden hesaplanan ilerleme yüzdesi, animasyonlu çubuk ve halkalar, kalan gün, tamamlanan arşivi.

**Odak (Pomodoro)**
- Özelleştirilebilir odak/kısa/uzun mola, uzun mola sıklığı, molaları otomatik başlatma.
- Zaman damgası tabanlı zamanlayıcı (sekme arka planda olsa da doğru kalır, sayfalar arasında devam eder).
- Neon halka + tik göstergeli kadran, tam ekran odak modu, Web Audio ile sentezlenmiş isteğe bağlı ses, görev seçimi, oturum geçmişi (yarıda bırakılanlar işaretlenir). `Space` ile başlat/duraklat.

**Notlar**
- Hızlı not, otomatik kaydetme (debounce + çıkışta flush), boş notları otomatik temizleme.
- Güvenli Markdown (innerHTML yok): başlıklar, kalın/italik/üstü çizili, kod, alıntı, listeler, **tıklanabilir `- [ ]` kontrol listeleri**, yalnızca http/https/mailto bağlantılar.
- Sabitleme, kategori, etiket, arama; masaüstünde iki panelli düzen.

**İçgörüler**
- Haftalık/aylık: tamamlanan görev, odak süresi (önceki döneme göre değişim), alışkanlık oranı, hedef ilerlemesi.
- Animasyonlu alan grafiği, kategoriye göre dağılım, alışkanlık ve hedef ilerlemeleri, en verimli gün. Veri yoksa dürüst boş durum.

**Navigasyon ve genel**
- Mobil: havada duran kapsül alt navigasyon (Bugün, Planlayıcı, Projeler, Profil), paylaşımlı layout ile kayan aktif gösterge, bağımsız neon **+** butonu ve hızlı ekleme menüsü (görev, etkinlik, not, alışkanlık, hedef, odak).
- Masaüstü: daraltılabilir premium kenar çubuğu.
- **Ctrl+K / ⌘K** global arama ve komut menüsü (gezinme, oluşturma, tema/dil değiştirme, görev/not/etkinlik/hedef/alışkanlık araması).
- Bildirim merkezi (gecikmiş görevler, bugün bitenler, yaklaşan etkinlikler, bekleyen alışkanlıklar, yedek hatırlatması) ve uygulama açıkken cihaz bildirimleri.
- Toast bildirimleri (geri al eylemli), onay diyalogları, hata sınırı (error boundary), iskelet yükleme, animasyonlu boş durumlar.

**Profil ve ayarlar**
- Ad, avatar rengi/emoji, Türkçe/İngilizce, koyu/açık/sistem tema, animasyon tercihi (tam/azaltılmış/sistem), haftanın ilk günü, bildirim tercihleri, kategori yönetimi.
- JSON dışa/içe aktarma, yerel yedekler (son 7, günlük otomatik), yedekten geri yükleme, yazarak onaylanan tam sıfırlama, uygulamayı yükle (destekleyen tarayıcılarda), onboarding'i yeniden göster, hakkında + Lixi Development imzası.

**Motion design**
- Motion (Framer Motion) ile spring tabanlı mikro etkileşimler, kademeli (stagger) girişler, paylaşımlı layout geçişleri, sayfa geçişleri, animasyonlu sayılar, grafik animasyonları, bottom sheet fizikleri, tema geçişi.
- `prefers-reduced-motion` + uygulama içi tercih: `MotionConfig` ve CSS ile tüm animasyonlar kısılır; 3D sahne yerine statik SVG kullanılır.

## Teknoloji

| Alan            | Seçim |
| --------------- | ----- |
| UI              | React 19, TypeScript, Vite 8 (multi-page: landing + app) |
| Stil            | Tailwind CSS 4 (CSS değişkenli tasarım token'ları, açık/koyu tema) |
| Animasyon       | Motion (`motion/react`) |
| 3D              | Three.js, @react-three/fiber, @react-three/drei |
| Durum           | Zustand |
| Depolama        | IndexedDB (`idb`) |
| Grafikler       | Recharts |
| İkonlar         | Lucide |
| Yazı tipi       | Geist Variable (self-hosted, çevrim dışı çalışır) |
| PWA             | vite-plugin-pwa (Workbox) |
| Test            | Vitest (birim) + Playwright (e2e smoke betiği) |

## Kurulum ve geliştirme

Gereksinim: **Node.js 20.19+** (22 LTS önerilir).

```bash
npm install
npm run dev
```

- Landing page: http://localhost:5173/
- Uygulama: http://localhost:5173/app/

Geliştirme sunucusu `/app/*` derin bağlantılarını uygulama kabuğuna yönlendirir (Cloudflare'deki `_redirects` kuralıyla aynı davranış).
Service worker yalnızca production build'de kaydolur.

Faydalı komutlar:

| Komut | Açıklama |
| --- | --- |
| `npm run typecheck` | TypeScript denetimi |
| `npm test` | Vitest birim testleri |
| `npm run build` | Tip denetimi + production build (`dist/`) |
| `npm run preview` | Build'i yerelde sunar (http://localhost:4173) |
| `npm run test:e2e` | Playwright smoke testi (preview çalışırken) |
| `npm run icons` | PNG uygulama ikonlarını ve OG görselini SVG'den yeniden üretir (Playwright gerekir) |
| `npm run build:native` | Capacitor için `dist-native/` üretir |

## Production build

```bash
npm run build      # tsc --noEmit && vite build
npm run preview    # isteğe bağlı yerel kontrol
```

Çıktı `dist/` klasörüdür: `index.html` (landing), `app/index.html` (PWA), `sw.js`, `manifest.webmanifest`,
ikonlar, `_redirects`, `_headers`, `robots.txt`, `sitemap.xml`, `og.png`.

> Not: Three.js sahnesi ayrı ve tembel yüklenen bir chunk'tır (`GlassScene-*.js`). Yalnızca güçlü cihazlarda ve
> hero ekrandayken indirilir; diğer sayfalar ve düşük güçlü cihazlar bu maliyeti ödemez.

## Testler

```bash
npm test
```

Kapsanan kritik mantık (`src/**/*.test.ts`, 40 test):
- Tarih yardımcıları (ay/yıl geçişleri, hafta başlangıcı, ay ızgarası)
- Tekrarlayan görev kuralları (günlük/haftalık/aylık, gecikmeli tamamlama, kısa aylar)
- Tekrarlayan etkinlik açılımı (`occursOn`: aralık, hafta günleri, ay sonu, bitiş tarihi, istisnalar) ve `nextOccurrence` ile tutarlılığı
- Şema geçişi v1 → v2 (eski yedeklerdeki etkinliklere tekrar alanları eklenir)
- Gün görev seçimi, zaman çizelgesi çakışma yerleşimi, alışkanlık oranı ve seri hesabı, hedef ilerlemesi, günün odağı kuralları
- Markdown ayrıştırıcı (güvensiz bağlantıların elenmesi, kontrol listesi değiştirme)
- Yedek dosyası doğrulama/şema geçişi ve ayar normalizasyonu
- Store eylemleri (tekrarlayan görev tamamlama, alışkanlık sayacı, proje silmede görev bağlantısı, kategori silme, geri al,
  serinin tek tekrarını ayırma/silme/geri alma)

E2E smoke (gerçek tarayıcı, iPhone 13 görünümü): onboarding, görev oluşturma/tamamlama, alışkanlık işaretleme,
yeniden yüklemede verinin korunması (IndexedDB), planlayıcıda zaman bloğu, günlük tekrarlayan etkinliğin ertesi gün
görünmesi, dokunmatik süre uzatmanın yalnızca o tekrarı ayırması, çalışma zamanı hatası olmaması.

```bash
npm i -D playwright && npx playwright install chromium   # ilk sefer
npm run build && npm run preview                          # terminal 1
npm run test:e2e                                          # terminal 2
```

## Telefonda önizleme (artifact / gömülü kare)

`npm run build:artifact` uygulamanın gömülü bir sayfada (ör. claude.ai Artifact) çalışan sürümünü `dist-artifact/`
içine üretir: göreli URL'ler, bellek içi yönlendirme (adres çubuğu değişmez), service worker yok. Bu modda
JSON dışa aktarma (indirme), bildirimler ve çevrim dışı kullanım çalışmaz; IndexedDB engelliyse uygulama veriyi
yalnızca oturum boyunca bellekte tutar ve bunu bir bildirimle söyler.

## Cloudflare Pages'e yayınlama

**Git entegrasyonu ile (önerilen)**

1. Cloudflare Dashboard → *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → bu repo.
2. Build ayarları:
   - Framework preset: `None` (veya `Vite`)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION = 22`
3. *Save and Deploy*.

**Wrangler CLI ile**

```bash
npm run build
npx wrangler pages deploy dist --project-name daylen
```

`public/_redirects` dosyası `/app/*` isteklerini uygulama kabuğuna yönlendirir; `public/_headers` statik varlıklar için
uzun önbellek ve güvenlik başlıklarını ayarlar. Kendi alan adını kullanacaksan `index.html` içindeki
`canonical`, `og:image`, `twitter:image` adreslerini ve `public/robots.txt` + `public/sitemap.xml` dosyalarını güncelle
(şu an `https://daylen.app` varsayılmıştır).

## Capacitor ile Android / iOS

Android projesi (`android/`) repoda hazır ve derlenmiş durumda: Capacitor 9, AGP 9.4.1, Gradle 9.9.3, JDK 21,
compileSdk/targetSdk 36, minSdk 26 (Android 8.0+). Uygulama kimliği `com.lixidevelopment.daylen`.

> Not: `@capacitor/cli` 9.0.0'ın Android şablonu AGP 8.13 / Gradle 8.14 ile geliyor, oysa Capacitor 9 kütüphaneleri
> (core, filesystem, share, haptics, app) AGP 9.4.1 ve minSdk 26 için yayımlanmış. Şablon bunlarla hizalandı
> (`android/build.gradle`, `variables.gradle`, `gradle-wrapper.properties`, `app/build.gradle`'daki AGP 9 DSL değişiklikleri).

**Native entegrasyonlar** (`src/lib/native.ts`, web'de hiçbiri yüklenmez):
- Android geri tuşu: önce açık sayfa/komut menüsü/hızlı ekleme/onay kapanır, sonra geçmişte geri gidilir, ana ekranda uygulama küçülür.
- JSON dışa aktarma: WebView `<a download>` desteklemediği için dosya önbelleğe yazılıp sistem paylaşım menüsü açılır
  (`@capacitor/filesystem` + `@capacitor/share`). İçe aktarma normal dosya seçiciyle çalışır.
- Dokunsal geri bildirim `@capacitor/haptics` ile; sistem çubuğu simge rengi temaya göre değişir (SystemBars),
  kenardan kenara (edge-to-edge) görünüm ve `env(safe-area-inset-*)` boşlukları `viewport-fit=cover` ile.
- Daylen ikonları (klasik, yuvarlak, adaptive) ve koyu açılış ekranı: `npm run android:assets` (Playwright gerekir).

**APK derleme (debug, telefona doğrudan kurulabilir)**

Gereksinimler: JDK 21, Android SDK (platform 36, build-tools 36, platform-tools). Android Studio kuruluysa bunlar hazırdır;
değilse `ANDROID_HOME` ile SDK yolunu göster ya da `android/local.properties` içine `sdk.dir=/sdk/yolu` yaz.

```bash
npm install
npm run android:apk
# çıktı: android/app/build/outputs/apk/debug/app-debug.apk
```

Telefona kurulum: APK'yı telefona at ve aç (bilinmeyen kaynaklardan yüklemeye izin ver) ya da USB hata ayıklama açıkken
`adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

**Mağaza için imzalı sürüm (release AAB/APK)**

Debug APK, herkese açık bir debug anahtarıyla imzalıdır; Google Play'e yüklenemez. Kendi anahtarını bir kez oluştur ve
**güvenli bir yerde sakla** (kaybedersen uygulamayı güncelleyemezsin; repoya ekleme):

```bash
keytool -genkey -v -keystore daylen-release.jks -alias daylen -keyalg RSA -keysize 2048 -validity 10000
npm run android:sync
cd android
./gradlew bundleRelease     # Play Store için AAB: app/build/outputs/bundle/release/
./gradlew assembleRelease   # imzasız release APK: app/build/outputs/apk/release/
```

İmzalamayı Android Studio'da *Build → Generate Signed App Bundle / APK* ile yapabilir ya da `android/app/build.gradle`
içine `signingConfigs` ekleyip şifreleri ortam değişkenlerinden okuyabilirsin. Her yeni sürümde `versionCode` değerini artır.

**Web değişikliklerinden sonra:** `npm run android:sync` (web build + `dist-native` + `cap sync`).

**iOS:** macOS + Xcode gerekir: `npm i @capacitor/ios && npx cap add ios && npm run build:native && npx cap sync ios && npx cap open ios`.

## Mimari

```
src/
├─ app/            Uygulama girişi, kabuk (route'lar, sayfa geçişleri), tema/hatırlatıcı efektleri, PWA kaydı
├─ landing/        Tanıtım sitesi (hero, telefon önizlemeleri, bento, scroll efektleri, TR/EN metinler)
├─ brand/          SVG logo bileşenleri
├─ three/          R3F cam sahnesi, SVG alternatifi ve performans kademesine göre seçim yapan GlassHero
├─ components/
│  ├─ ui/          Button, Sheet, SegmentedControl, Switch, Field, ProgressRing/Bar, AnimatedNumber,
│  │               TaskCheck, Toaster, ConfirmHost, EmptyState, Skeleton, Markdown, PageHeader...
│  └─ layout/      BottomNav + FAB, Sidebar, QuickAdd, CommandPalette, NotificationCenter
├─ features/       today, tasks, planner, habits, projects, focus, notes, insights, profile, onboarding, sheets
├─ store/          useStore (Zustand domain store + eylemler), useUI (sheet/toast/onay), persist (IndexedDB senkronu)
├─ data/           types, defaults, schema (sürüm + migration + yedek doğrulama), storage/ (adapter arayüzü + IndexedDB)
├─ lib/            date, recurrence, stats, focusEngine, markdown, notifications, sound, device, hooks, motion
├─ i18n/           tr.ts (varsayılan, anahtar tipi kaynağı), en.ts (tip güvenli), useT()
└─ styles/         Tailwind 4 + tasarım token'ları (koyu/açık), cam/neon bileşen sınıfları, reduced-motion
```

**Veri akışı.** UI yalnızca Zustand store ile konuşur. `store/persist.ts` store'a abone olur ve her koleksiyonu
**referans karşılaştırmasıyla diff'ler**; yalnızca değişen kayıtlar IndexedDB'ye yazılır, silinenler silinir.
Yazmalar sıralı bir kuyrukta yapılır ve sayfa gizlendiğinde flush edilir.

**Gelecekteki entegrasyonlar için hazırlık.**
- `data/storage/adapter.ts` → `StorageAdapter` arayüzü. Supabase/bulut senkronu bu arayüzü uygulayan ya da IndexedDB
  adapter'ını saran bir katman olarak eklenebilir; her kayıtta `id`, `createdAt`, `updatedAt` mevcuttur
  (çakışma çözümü için son yazan kazanır ya da alan bazlı birleştirme kurulabilir).
- Kullanıcı hesapları için `Settings` tek bir kayıt olarak saklanır; hesap kimliği eklemek şema migration'ı ile yapılır.
- Yapay zekâ: `lib/focusEngine.ts` bugün kural tabanlıdır ve saf bir fonksiyondur; aynı imzayla bir LLM destekli
  öneri servisi (sunucu tarafında, API anahtarı istemciye gömülmeden) takılabilir.
- Capacitor: yukarıdaki bölüm.

## Veri, yedekleme ve şema sürümleri

- Veritabanı: IndexedDB `daylen`; her koleksiyon (`tasks`, `events`, `habits`, `goals`, `notes`, `sessions`,
  `categories`) ayrı object store; ayarlar ve şema sürümü `meta` store'unda; yerel yedekler `backups` store'unda.
- `data/schema.ts` → `SCHEMA_VERSION` (şu an **2**) ve `migrations` tablosu. v1 → v2 geçişi etkinliklere
  `recurrence` ve `exceptions` alanlarını ekler; mevcut kurulumlar ilk açılışta, eski JSON yedekleri içe aktarılırken otomatik yükseltilir. Veri yapısı değiştiğinde sürümü artırıp bir
  migration fonksiyonu ekle; yükleme sırasında ve JSON içe aktarmada otomatik çalışır.
- İçe aktarma doğrulanır (uygulama kimliği, sürüm, kayıt kimlikleri); hatalı dosyalar anlaşılır bir mesajla reddedilir,
  daha yeni sürüm yedekleri içe alınmaz. İçe aktarma ve geri yüklemeden önce otomatik yerel yedek alınır.
- Günde bir otomatik yerel yedek (veri varsa), son 7 yedek saklanır.

## Bilinen sınırlamalar ve eksikler

Dürüst bir liste — bu sürümde **olmayan** ya da kısmi olanlar:

- **Arka plan bildirimleri yok.** Cihaz bildirimleri yalnızca uygulama/sekme açıkken tetiklenir. Kapalıyken push için
  sunucu (Web Push) veya Capacitor Local Notifications gerekir.
- **Planlayıcı:** taşıma ve süre değiştirme yalnızca Gün görünümünde. Saatsiz görevleri zaman çizelgesine sürükleyip
  bırakmak yok. Hafta görünümü saat ızgarası değil, gün kartlarından oluşan bir ajandadır.
- **Tekrarlayan etkinlikler:** "bu ve sonraki tekrarlar" seçeneği yok (yalnızca "bu" veya "tüm seri"). Bir seriyi
  "Tüm seri" ile düzenlemek, önceden ayrılmış tekil tekrarları değiştirmez. Tekrarlayan görevler ise tamamlandıkça bir
  sonraki görevi oluşturur (seri olarak takvimde önceden gösterilmez).
- **Bulut senkronizasyonu / hesaplar / yapay zekâ** yok (mimari hazır, entegrasyon yapılmadı). "Günün odağı" kural tabanlıdır.
- **Dokunsal geri bildirim** Vibration API ile sınırlı (Android Chrome); iOS Safari desteklemez.
- Liste öğelerinde kaydırarak tamamlama/silme (swipe action) yok; bottom sheet'te aşağı kaydırarak kapatma var.
- Dashboard kart düzeni ayarlardan değil, Bugün ekranındaki "Kartları düzenle"den yapılır.
- Landing page'deki telefon önizlemeleri tanıtım amaçlı örnek içerik gösterir (uygulamanın kendisinde örnek/sahte veri yoktur).
- 3D sahne WebGL2/WebGL ve donanım hızlandırma gerektirir; yazılım GPU'sunda bilinçli olarak SVG alternatifine düşer.
- Ekran okuyucu ile kapsamlı manuel erişilebilirlik denetimi yapılmadı (rol/etiketler, klavye ile gezinme, odak halkaları ve
  kontrast için temel önlemler alındı).

## Doğrulama raporu

> **Revizyon 03 (Aralık 2026):** [`DAYLEN-REVISION-03-VERIFICATION.md`](DAYLEN-REVISION-03-VERIFICATION.md)
> (typecheck 0 hata, Vitest 63/63, e2e smoke 13/13, etkileşim 57/57, akış 46/46 — `npm run test:e2e:flow`).
>
> **Revizyon 02 (Aralık 2026):** [`DAYLEN-REVISION-02-VERIFICATION.md`](DAYLEN-REVISION-02-VERIFICATION.md)
> (typecheck 0 hata, Vitest 59/59, e2e smoke 13/13, etkileşim testi 57/57, `npm run test:e2e:interactions`).
>
> **Orbit revizyonu (Aralık 2026):** güncel test sonuçları, düzeltmeler ve sınırlamalar için
> [`DAYLEN-REVISION-VERIFICATION.md`](DAYLEN-REVISION-VERIFICATION.md) dosyasına bakın
> (typecheck 0 hata, Vitest 54/54, e2e smoke 13/13, eski sürümden güncelleme testi, Android debug APK).
> Aşağıdaki tablo ilk teslimata aittir.

Bu teslimatta gerçekten çalıştırılanlar:

| Kontrol | Sonuç |
| --- | --- |
| `npm install` | ✅ başarılı |
| `npm run typecheck` (TypeScript 7) | ✅ 0 hata |
| `npm run build` | ✅ başarılı (landing + app + service worker) |
| `npm test` (Vitest) | ✅ 6 dosya, 40 test geçti |
| `npm run test:e2e` (Playwright, Chromium, iPhone 13 görünümü) | ✅ geçti |
| Çevrim dışı: SW kontrolü + internetsiz `/app/planner` derin bağlantısı | ✅ çalıştı (Chromium) |
| Planlayıcıda fare ile sürükle-bırak taşıma | ✅ çalıştı (Chromium) |
| Süre uzatma: fare, dokunmatik (CDP touch olayları) ve klavye (↑/↓) | ✅ çalıştı (Chromium) |
| Tekrarlayan etkinlik: haftalık seri (Salı+Perşembe), "Yalnızca bu" düzenleme, tek tekrarı silme, ay görünümü işaretleri | ✅ çalıştı (Chromium) |
| Görsel kontrol: mobil (390px) tüm modüller, masaüstü (1440px) Bugün/Planlayıcı/Hafta, açık tema, landing | ✅ ekran görüntüleriyle incelendi |
| `npm run build:native` (dist-native üretimi) | ✅ çalıştı |
| Android debug APK (`./gradlew assembleDebug`, AGP 9.4.1 / Gradle 9.9.3 / JDK 21) | ✅ derlendi; `aapt2` ve `apksigner` ile doğrulandı (paket, sürüm, SDK seviyeleri, izinler, ikon, debug imzası) |
| APK'daki web paketinin kökten (`/`) sunulduğunda çalışması (Pixel 7 görünümü) | ✅ onboarding + gezinme hatasız |

Çalıştırılamayanlar (raporlanmıyor): APK'nın gerçek Android cihazda veya emülatörde çalıştırılması (ortamda emülatör/KVM yok;
geri tuşu, paylaşım menüsü, haptik ve kenardan kenara görünüm bu yüzden cihazda doğrulanmadı), iOS derlemesi (Xcode yok),
Safari/Firefox testi, Cloudflare Pages'e gerçek dağıtım, gerçek GPU'da 3D sahnenin FPS ölçümü
(headless ortamda yazılım WebGL ile render edildi; performans kademesi bu yüzden SVG'ye düşer).

---

<p align="center">© Lixi Development · <i>Make every day yours.</i></p>
