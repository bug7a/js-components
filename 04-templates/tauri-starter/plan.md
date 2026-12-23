# Tauri Starter: plan

2026-11-30 · **Yayında (v0.1.0):** https://github.com/bug7a/ozdenui-tauri-template (şablon repo, kopyayı
`_make-repo.sh` yazar), site https://bug7a.github.io/ozdenui-tauri-template/, Release v0.1.0 (macOS, Windows, Linux).
npm `create-basicjs` 0.1.6 (`--template tauri`, 2026-11-30). Kaynak bu klasör, js-components'ta
git'te. Genel plan: `__projects/basicjs-everywhere/plan.md` (3. bölüm). Kurallar ve komutlar: `CLAUDE.md`.

## Şimdiki durum

- Üç örnek = üç kalıp: klasör listesi (komut, `invoke`), "Sizes" (Rust'tan olaylar, durum), "Open..." (eklenti:
  `tauri-plugin-dialog`, Rust kodu yok).
- macOS (Apple Silicon) ve Windows 11'de denendi (2026-11-20): `cargo fmt`, clippy (`-D warnings`), 9 test, pencere
  denetimi (macOS 17, Windows 15 adım), sürüm derlemesi. 2026-11-27: 10 test (yeni proje testi, aşağıda). Linux: GitHub Actions'ta
  (2026-11-30, ilk çalışma: testler + pencere denetimi 17 adım, derleme).
- Belgeler: `README.md`, `AGENTS.md` (yapay zeka asistanı), `handbook/` (11 bölüm, İngilizce + `turkce/`),
  `LICENSE`, `NOTICE`; site ve el kitabı sayfası `__projects/basicjs-everywhere/webpage-tauri/`.
- Araçlar: `_make-repo.sh` (genel repo, `--with-site`: `docs/` ve `llms.txt`), `_check-release.py` (yayın öncesi
  denetim), npm `--template tauri` (`_make-npm.sh`, yayınlanmadı).

## Python kütüphanesi ile farkı (2026-11-04)

İkisi de masaüstünde bir pencere açar, ama kitleleri ve çıktıları farklı:

| | Tauri şablonu | Python kütüphanesi (`basicjs`) |
|---|---|---|
| Arayüzü kim, hangi dille yazar | JavaScript bilen, doğrudan basic.js ile | Python bilen, Python koduyla (nesneler köprüden yaratılır) |
| basic.js'in ne kadarı | Hepsi: her nesne, her bileşen | Köprüye bağlananlar (13 bileşen sınıfı + genel yol) |
| Arka taraf | Rust (bilgisayara dokunan işler) | Python'un kendisi |
| Çıktı | Kurulabilir uygulama, Tauri'nin kendi komutuyla (`cargo tauri build`): `.app`/`.dmg`, `.exe`/`.msi`, `.deb`; 3,5 MB | Bir Python programı; ayrı bir araçla tek başına çalışan bir uygulama da olur (pywebview'in yolu: PyInstaller, py2app, Nuitka; kurulum dosyası için Inno Setup, NSIS ya da Briefcase). Python'un kendisi de içine girer: daha büyük. `basicjs` ile denenmedi. |
| Kimin için | JavaScript bilen; uygulamasını küçük bir dosyayla dağıtmak isteyen | Python bilen; kendi aracı için de, dağıtmak için de (paketleme denenince) |

Sonuç: biri öbürünün yerini tutmuyor. **Ama sitelerde karıştırılmazlar (kullanıcı, 2026-11-04):** Python'un kendi
sitesi var (`__projects/basicjs-everywhere/webpage-python/`); Tauri şablonu orada geçmez, Python da
Tauri'nin tanıtıldığı yerde geçmez.

## Yapılabilecekler (öneriler, sıralı)

1. **Rust yazmadan bir eklenti örneği:** Tauri'nin resmî eklentisiyle dosya seçme penceresi (`tauri-plugin-dialog`),
   JavaScript'ten (`window.__TAURI__`). Önce npm'siz çalıştığı denenir. basic.js kullananlar için Rust engelini en çok
   bu düşürür.
2. **Ayrı repo (kopya olarak):** kaynak bu depoda kalır; bir betik (`_make-tauri-repo.sh`, mobil şablonlardaki
   `_make-template-repo.sh` gibi) hazır kopyayı ayrı bir GitHub reposuna yazar. Adı
   `basicjs-tauri-template` (kullanıcı, 2026-11-05). Faydaları:
   - GitHub'ın "Use this template" düğmesi.
   - GitHub Actions (`tauri-action`) ile Mac, Windows, Linux derlemesi: Windows/Linux denemesi kendiliğinden olur;
     Releases'ta hazır indirmeler (Rust kurmadan denemek için).
   - Repoyu kullanıcı açar, push kullanıcıdan.
3. **`create-basicjs`'e şablon:** `npm create basicjs@latest my-app -- --template tauri`.
4. **Sitede bir bölüm:** basic.js sitesi ve el kitabında "Masaüstü uygulaması (Tauri)" bölümü: ekran görüntüsü, üç
   komut, bağlantı. Python ile karıştırılmaz. Ayrı bir site yapılmaz: az ziyaret alır, bakım ister.
5. **awesome-tauri:** Tauri topluluğunun listesindeki şablonlar bölümüne bir PR (yayından sonra).

## Yayın öncesi eksikler

Hepsi 2026-11-20'de tamamlandı: eklenti örneği, `LICENSE` / `NOTICE`, README resmi (gerçek pencere), Windows'ta
deneme, iş akışları (`tests.yml`, `build.yml`). Kalan, yayının kendisi: repo, GitHub Pages, ilk etiket (`v0.1.0`),
npm, ve Linux'un ilk sonucu (iş akışlarının ilk çalışması).

## Kullanıcının kararları

1. Ayrı repo mu (2), yalnızca `create-basicjs` mi (3), yoksa ikisi birden mi? (Site ikisini birden gösteriyor:
   biri bırakılırsa sitenin üst kısmı, "Dört adım" ve "Yayınlayın" bölümleri değişir.)
2. Repo adı. **Cevap (2026-11-05, öneri 1A):** `bug7a/basicjs-tauri-template`, sitenin adı "basic.js for Tauri"
   (bir gün "basic.js Desktop" / `basicjs-desktop-app-template` idi; neden: `webpage-tauri/plan.md`, notlar).
3. basic.js sitesindeki bölüm ne zaman (şablon yayınlanınca)? (Şablonun kendi sitesi yapıldı: aşağıdaki notlar.)
4. Demo uygulamasının adı. **Kapandı (2026-11-05):** "Tauri Starter" kalır; yeni adla ("basic.js for Tauri")
   uyuşuyor.

## Notlar

- 2026-11-04: plan yazıldı; Python ile farkı ve öneriler.
- 2026-11-04 (kullanıcı): Python'un kendi sitesi var; Tauri ile ortak bir "Masaüstü" bölümü yapılmaz.
- 2026-11-04 (kullanıcı): sitesi `__projects/basicjs-everywhere/webpage-tauri/` (ilk sürüm için yazıldı). Sitenin
  vaat ettiği ve şablonda henüz olmayanlar (repo, npm şablonu, Actions, eklenti örneği, LICENSE, Windows / Linux
  denemesi, gerçek ekran görüntüleri) orada, `plan.md`'de bir tablo. "Ayrı bir site yapılmaz" önerisinin (4. madde)
  yerini bu aldı.
- 2026-11-04 (kullanıcı, öneri 2A): repo adı `basicjs-desktop-app-template`, sitenin markası "basic.js Desktop".
- 2026-11-04 (kullanıcı): şablon ve sitesi yalnızca Rust'ı anlatır (Tauri'nin resmî yolu). Başka dillerin yolları
  (sidecar, PyTauri gibi topluluk bağları) anlatılmaz; sitenin sorularına "Yalnızca Rust mı?" eklenmedi.
- 2026-11-04 (kullanıcı sordu): karşılaştırma tablosundaki "Python: kendi işi için, çalıştıranda Python gerekir"
  yanlıştı: bir pywebview uygulaması da paketlenip kurulum dosyasıyla dağıtılabilir. Fark dağıtılıp dağıtılamaması
  değil; boyut ve tek resmî komut. Tablo düzeltildi.
- 2026-11-04 (kullanıcı, öneri 1C): Python paketi `basicjs` kalır; "basicjs-desktop" bu şablonun adıyla çakışacağı
  için alınmadı. Bu şablonun adı değişebilir: `basicjs-tauri-template` beğenildi, karar sonra.
- 2026-11-05 (kullanıcı, öneri 1A): repo `basicjs-tauri-template`, sitenin adı "basic.js for Tauri", npm
  `--template tauri`, betik `_make-tauri-repo.sh` (nedenleri `webpage-tauri/plan.md`'de). README'ye "resmî bir Tauri
  projesi değil" satırı eklendi.
- 2026-11-05 (kullanıcı): `ui/basic/` ve `ui/comp/components.min.js` yenilendi (`./_make-standalone.sh
  04-templates/tauri-starter/ui --in-place`): basic.js v26.11.05 ve `comp/` incelemesinin düzeltmeleri (SmartTable'ın
  Türkçe filtresi, SmartButton'un sorusu, açılır parçaların katmanı...). Sayfa tarayıcı modunda hatasız açılıyor.
- 2026-11-05 (kullanıcı sordu): yeni bir bileşen nasıl eklenir, `readme.md`'ye yazıldı: satır `components.min.js`'in
  altına (üstte olursa ikinci bir `components.min.js` satırı olur), betik `cargo tauri dev`'den önce (Tauri yalnızca
  `ui/`'yi sunar), depo dışında ikon klasörü ve yolu. Bir kopyada `tooltip.js` ile denendi.
- 2026-11-05 (kullanıcı, öneri 1): `_make-standalone.sh` üstteki satırı da tek satıra indiriyor (bileşen dosyada
  başa geçer); readme'deki "altına yaz" uyarısı kaldırıldı.
- 2026-11-05 (kullanıcı, öneri 1A): bir bileşeni çıkarmak için `ui/comp/_sources.txt`'ten satırı silinir, betik
  yeniden çalıştırılır (sayfa değişmez). Dosyanın ilk satırı bunu söylüyor; yalnızca yerinde (`--in-place`) ve tek
  dosyalı projelerde geçerli. Yenilemede SmartTable'ın filtre renkleri (06:18 commit'i) de kopyaya girdi.
- 2026-11-05 (kullanıcı, öneri 1): aynı yol her bileşeni ayrı dosyada olan yerinde projelerde de geçerli: satır
  silinince betik `<script>` satırını bütün sayfalardan kaldırır. Kaynağı olmayan bir satır (yazım hatası) betiği bir
  şey yazmadan durdurur.
- 2026-11-20 (kullanıcı: "ilk tam sürüm için yeterli olgunluğa ulaştır", örnek `ozdenui-python`):
  - Eklenti örneği (`cargo tauri add dialog` üç yeri kendisi yazdı: `Cargo.toml`, `main.rs`, `capabilities/`),
    pencere denetimi (`cargo run --features window-check`, `src/check.rs` + `checks/window-check.js`), proje testleri
    (`tests/project.rs`), iki iş akışı, `LICENSE` / `NOTICE`.
  - Windows 11'de (winpc) fmt, clippy, 9 test, pencere denetimi (15 adım: HTML etiketi adlı klasörün iki adımı Windows'ta yok; gerçek CSP ile) ve `cargo tauri build`
    (2 dk 14 sn; exe 3,6 MB, setup.exe 1,4 MB, msi 1,9 MB). macOS: temiz derleme 2 dk 7 sn, app 3,6 MB, dmg 1,7 MB.
  - Belgeler: `readme.md` yerine `README.md`, yeni `AGENTS.md` (Claude Code genel repoda bir satırlık
    `CLAUDE.md` ile okur: `@AGENTS.md`), özel `CLAUDE.md` (genel repoya girmez), el kitabı (11 bölüm, iki dil).
  - Betik adı `_make-repo.sh` oldu (2026-11-05'te `_make-tauri-repo.sh` denmişti): klasörün içinde, `ozdenui-python`
    ile aynı ad ve seçenekler.
  - README ve sitenin resimleri gerçek macOS penceresinden, örnek bir ev klasörüyle:
    `webpage-tauri/tools/make-images.sh` (eski tarayıcı betiği `__archive/`'de).
  - Denenemeyenler: Linux (yalnızca iş akışı), iş akışlarının kendisi (repo yok; actionlint indirilemedi).
- 2026-11-27 (kullanıcı: "yarım kalan işe devam et"; 2026-11-20'deki yardımcılar harcama sınırına takılmıştı, geçici
  klasör de silinmişti): el kitabı (11 bölüm, iki dil), sitenin el kitabı sayfası ve ana sayfa yardımcılarla yazıldı.
  Yazarların gerçek pencerede bulduğu ve şablona işlenenler:
  - `ui/index.html` içine yazılmış bir `<script>` (kodlu ya da web adresli) uygulamada çalışıyor: Tauri derlerken
    satır içine hash, `script[src^='http']`'ye nonce ekliyor (tauri-utils `html.rs`). Politikayı kapatmak
    (`dangerousDisableAssetCspModification`) Tauri'nin kendi betiklerinin hash'lerini de alır: denenmedi, seçilmedi.
    Yerine proje testi `the_pages_load_scripts_only_from_the_files_of_the_app` (iki durumda başarısız, yorumdakini
    atlıyor: denendi). `cargo test` artık 10 (6 + 4).
  - Pencere denetimi kendi eklentisi oldu (`check.rs`): `Builder::setup` / `on_page_load` tek kalıyordu, `main.rs`'e
    yazılan bir `.setup()` denetim altında çalışmıyordu (kanıtlandı, düzeldi). Eklentinin `js_init_script`'i sayfanın
    hatalarını ilk satırdan tutuyor: eksik bir betik dosyası eskiden ALL PASS diyordu, şimdi FAIL (kanıtlandı).
    Betik yalnızca "main" penceresinde çalışır; erken duran denetim sayfa hatalarını da yazar.
  - `build.yml`: etiket ile sürüm farklıyken mesaj eski sürümün etiketini öneriyordu; düzeldi.
  - `src-tauri/icons/icon.png` arşive (`tauri.conf.json` beş dosyayı adlandırıyor).
  - Windows'ta pencere denetimi 15 adım (16 değil: son satır sayılmıştı). Değişikliklerden sonra Windows 11'de
    yeniden: fmt, clippy (`-D warnings`), 10 test, pencere denetimi 15 PASS + ALL PASS (2026-11-27).
- 2026-11-27 (kullanıcı, öneri 4): pencereye `"theme": "Light"` (sayfa yalnız açık renkli; koyu bir Mac'te başlık
  çubuğu koyu kalıyordu) ve yetenek dosyasında `dialog:default` yerine yalnızca `dialog:allow-open` (sayfa yalnız
  klasör açıyor; `cargo tauri add dialog` `dialog:default` yazar, o kaydetme ve mesaj pencerelerine de izin verir).
  README, site ve el kitabı (2, 6, 7, 8. bölümler, iki dil) buna göre.
- 2026-11-30 (kullanıcı): projenin adı "OzdenUI for Tauri" oldu ("basic.js for Tauri" idi): NOTICE, README'nin başlığı ve
  girişi, CLAUDE.md, dosya başlıkları ve `_check-release.py` (`HEADER_NAME`). Uygulamanın adı "Tauri Starter" ve repo
  `bug7a/basicjs-tauri-template` aynı kaldı. Neden ve site: `__projects/basicjs-everywhere/webpage-tauri/plan.md`.
- 2026-11-30 (kullanıcı: "yayınla", kararlar verilmiş): repo adı `bug7a/ozdenui-tauri-template` oldu (`basicjs-tauri-template`
  hiç açılmadı; her yerde değişti, eski adlar yalnızca bu notlarda). Repo açık, "Use this template", Pages `main /docs`,
  konu etiketleri. Kaynak js-components'ın `.gitignore`'undan çıktı (`src-tauri/target/` ve `gen/` dışarıda).
  - CI'nin ilk çalışması: Linux'ta `every_command_of_rust_is_in_generate_handler` kırmızı. Neden: `read_dir`'in sırası
    Linux'ta başka; `main.rs`'teki yorum ("write it with #[tauri::command]") sonraki dosyanın ilk `fn`'ini (`check.rs`'in
    `add_to`'su) komut sandırıyordu. Düzeldi: dosyalar sıralı okunur, Rust kodu yorumsuz okunur. Sonra üç sistem yeşil.
  - `v0.1.0` etiketi: dört derleme yeşil, Release'te 9 dosya (dmg x2, app.tar.gz x2, setup.exe, msi, AppImage, deb,
    rpm). `build.yml` taslak bırakır; sitenin indirme düğmesi `releases/latest`'e gittiği için taslak yayınlandı.
  - npm: `create-basicjs` 0.1.6, `_dist/create-basicjs/bin` ile boş bir klasörde `--template tauri` yazdı, içinde
    `cargo tauri build` (app 3,42 MiB, dmg 1,62 MiB) ve 10 test geçti. `npm publish`: kullanıcı tarayıcıda onayladı, 0.1.6 yayında.
  - `_make-repo.sh --push` (öneri 1): kopyayı yazdıktan sonra commit + push; mesaj klasörün son commit'i ya da `--message`.
- 2026-12-07 (kullanıcı, Ozden DB `plan.md` "Daha sonra" 8): Ozden DB'nin üç dersi şablonda.
  `[profile.dev.package."*"] debug = false` (`src-tauri/Cargo.toml`): temiz bir dev + sürüm derlemesiyle `target/`
  1,8 GB (dev 1,0 GB, Apple M1, 2026-12-07; önce 3,2 GB), dev derlemesi 1 dk 16 sn, sürüm 2 dk 48 sn; 10 test geçti.
  `.github/workflows/try-deb.yml` (elle): bir yayının `.deb`'i temiz Ubuntu 24.04 ve 22.04'te kurulur ve 15 sn sonra
  hâlâ çalışır; Ozden DB'de denenmiş dosyanın aynısı, şablonun yayın deposunda henüz koşmadı (yayın kopyası Buğra
  deyince). Şifre deposu (`keyring`) Linux'ta kendi iş parçacığında: şablonda kullanılmıyor, bu yüzden kod değil
  belge (handbook 11 "Commands", AGENTS.md 10. hata). Handbook 02, 10, 11 (iki dil), README, AGENTS.md, sitenin
  handbook kopyası (`update-handbook.sh`).
  - Yayında (2026-12-07, Buğra: "Evet, güncelle", öbür oturumun kit değişiklikleri commit'lenince): `_make-repo.sh
    --with-site --push`, yayın deposunda `a12de8d`. Site kitin o günkü haliyle (woff2 fontlar, hareket yardımcıları,
    geç gelen fontu izleyen kaydırma çubuğu). `try-deb.yml` yayın deposunda ilk kez koştu (`-f from=v0.1.0`): v0.1.0'ın
    `.deb`'i temiz Ubuntu 24.04 ve 22.04'te kuruldu, 15 sn sonra çalışıyordu; Tests ve Pages da yeşil.
- 2026-12-12 (Buğra, Ozden DB'nin CI işinden): `tests.yml` macOS'ta pencere kontrolünden önce zamanlayıcıların toplu
  çalışmasını kapatır (`sysctl kern.timer.coalescing_enabled=0`). Ozden DB'nin kontrolü GitHub'ın macOS makinesinde 30
  denemenin 22'sinde takılıyordu, bu ayarla 48 denemenin hiçbirinde; şablonda takılma görülmedi, önlem. Yayın deposuna
  yalnız bu dosya gitti (`_make-repo.sh --push`, sitesiz). 8 Aralık koşusunun düşmesi bizden değil: GitHub macOS makinesi
  bulamadı, iş hiç başlamadı. `_make-repo.sh` artık `hata-rapor*.md` dosyalarını yayına almaz.
- 2026-12-12 (Buğra: "Öneri 1 yap"): `hata-rapor-codex.md`'deki beş hata önce eski kodda görüldü, sonra düzeltildi.
  - `_make-repo.sh`: yalnız üç hedefe yazar: origin'i `ozdenui-tauri-template` olan klon, kendi yazdığı kopya
    (`.tauri-starter-copy` işareti) ya da boş klasör. Klonda git'te olmayan ve silinecek bir dosya varsa listeleyip durur.
  - Sizes: okunamayan klasör `–`, içinde okunamayan olan `≥ 48 MB`, durum çubuğu sayısını söyler; açık klasör okunamazsa
    "Not measured" (`skipped` ve `error` olaylarda). Ölçüm başlamazsa düğme yeniden Sizes olur.
  - Hidden files yoldaki klasörü iptal etmez (`waitingPath`). Tarayıcı örneği listedeki dosyaları sayar.
  - 12 test (Windows 11), pencere kontrolü 21 satır (Windows 18): macOS ve Windows'ta ALL PASS.
  - Yayında (2026-12-12, Buğra: "öneri 1 yap"): `_make-repo.sh --with-site --push`, yayın deposunda `c3b372d`. Tests
    Linux'ta da yeşil (12 test, pencere kontrolü ALL PASS), Pages yeşil; sitenin basic.js'i v26.12.09 oldu.
    `hata-rapor-codex.md`'nin içi boşaltıldı (Buğra istedi); raporun metni git'te: `b623806`.
- 2026-12-16 (Buğra: "1 uygula"): `AGENTS.md`'ye başka bileşen eklemenin iki kuralı. README ve handbook 3. bölüm söylüyordu,
  yapay zekânın okuduğu dosya söylemiyordu: türeyen bileşen ondan türediği dosyayı da ister (önce `text-field.js`, sonra
  `password-field.js`; geçici bir kopyada denendi: onsuz "TextField is not defined") ve bileşen en az yazıldığı sürüm
  kadar yeni bir basic.js ister (`basic.min.js`, `basic.min.css`, `scroll-bar.min.js` birlikte alınır). Belgelerdeki
  "basic.js v26.11.10" yazıları kalktı (kopya v26.12.16 idi): sürüm `basic.version`'dan okunur, kit yenilenince eskimez.
- 2026-12-16 (Buğra: "1, 2A, 3 uygula"): boş `hata-rapor-codex.md` silindi; raporun metni git'te: `b623806`.
- 2026-12-23 (Buğra: "şablona ekle ve depoda yayınla"; Ozden Files'ın Windows simgesi küçüktü): üç uygulamada sonradan
  tek tek düzeltilen üç sorun şablonda baştan çözülü.
  - **Simge.** `cargo tauri icon` her dosyayı aynı resimden yapıyor; macOS boşluğuyla çizilen simge Windows'ta 48 pikselin
    40'ını dolduruyordu. `app-icon.svg` artık kenardan kenara, `src-tauri/examples/make-icons.rs`
    (`cargo run --example make-icons`) boşluğu yalnız `icon.icns`'e ekliyor. Python değil Rust: şablonu kullanan herkeste
    var ve belgeler yalnız Rust ile JavaScript'ten söz ediyor. `bundle.icon`'da ilk PNG 128 px (Linux'ta pencerenin simgesi).
  - **Koyu temada beyaz açılış.** Şablonda koyu görünüm yok, bu yüzden kendisinde görünmüyordu; ama pencereye renk veren
    bir şey de, handbook 7'nin koyu tarifinde bunun sözü de yoktu. `src/theme.rs` pencereyi kendisi yapıyor
    (`"create": false`), temasıyla ve sayfanın rengiyle; seçilen temayı (`Backend.setTheme`) ayar klasöründe tutuyor
    (`localStorage`'ı Rust pencereden önce okuyamaz). İki yeni proje testi: pencerenin rengi sayfada var mı, `main.rs`'te
    tek `.setup(...)` var mı (ikincisi birincinin yerine geçer, pencere hiç açılmaz).
  - **Windows'ta konsol.** Derlenmiş uygulamada hiç yoktu; çift tıklanan geliştirme derlemesi kendi konsolunu açıyordu,
    artık kapatıyor (`close_own_console`). Terminalden başlatınca yazılar yerinde.
  - README, AGENTS.md, handbook 2, 5, 7, 9, 10, 11 (iki dil), sitenin sayıları ve dosya ağacı.

  - Ölçüm (winpc, sistem koyu temada, sayfası koyu yapılmış iki deneme derlemesi, pencerenin rengi ilk andan okundu): eski
    şablon 1,9 sn beyaz, yenisi ilk bakışta sayfanın renginde (sistem, açık, koyu: üçü de). Çift tıklanan derlemede kalan
    konsol 1'den 0'a indi. macOS'ta açılışın ilk anı kaydedilmedi.
- 2026-12-23 (Buğra: "Önerilerinin hepsini yap"): şablonun artık koyu görünümü ve tema düğmesi var.
  - **Tema.** Üst barın sağındaki düğme: System, Light, Dark (`ui/theme.js`). `"theme": "Light"` kalktı, pencere sistemi
    izler; seçimi Rust tutar. Görünüm değişince sayfa baştan yüklenir (`Theme.drawAgain()`), açık klasör yeniden açılır:
    bileşenlerin çoğunda sonradan stil değiştirme yok, renkler tek yerde sorulur. Yükleme bir kez istenir: iki
    `reload()` art arda gelince ilki yarıda kesiliyor, pencere kontrolü sayfayı betikleri yüklenmeden yakalıyordu.
  - **Pencere** sistemin görünümü uygulama açıkken değişince de rengini alır (`follow_the_look`). En küçük genişlik
    760'tan 820'ye çıktı: düğme yolun yerini alıyordu.
  - **Pencere kontrolü** son adımda öteki görünümü menüden seçer ve yeni sayfada sürer (`runInNewLook`): macOS'ta 26,
    Windows'ta 23 satır. winpc'de ALL PASS.
  - Kitin kopyaları yenilendi (Breadcrumbs `dark` 19 Aralık'ta geldi). SmartTable'da "Nothing here" yazısı ilk satırların
    üstünde soluyordu, artık hemen gizleniyor (kitte düzeltildi).
  - Handbook 7 "Light and dark" yeniden yazıldı, tek görünümlü uygulamanın yolu da orada; o yol ve 3 ile 6'nın değişen
    tarifleri winpc'de kopyalarda denendi. Sitenin ve README'nin resimleri eski: macOS'ta iki sürüm derlemesi ister
    (`make-images.sh`), Mac meşguldü.
