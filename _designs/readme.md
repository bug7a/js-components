# _designs: taslak tasarımlar

Bu klasörde **yalnızca taslak tasarımlar** durur (2026-10-30). Bir taslak, bir bileşenin bütün görünüşlerini ve
bütün durumlarını yan yana gösteren sade bir sayfadır. basic.js Designer'da açılıp gözle düzenlenir; sonra değişiklikler
bileşene aktarılır. Amaç: tasarım yüzeyi basit ve kolay değişir kalsın, bileşenin kodundan ayrı dursun.

## Bir taslak nasıl olur

- **Arkasında bileşen yoktur.** Sayfa bileşenin dosyasını yüklemez; her parça düz basic.js nesneleriyle çizilir
  (`Box`, `Label`, `Icon`, `HGroup` / `VGroup`). Designer'da her parça tek tek seçilebilir, rengi, kenarı, boyutu
  değiştirilebilir.
- **Yan yana bir ızgara:** satırlarda durumlar, sütunlarda stil paketleri. Her satırın başında ne olduğunu söyleyen
  bir Label, her sütunun üstünde paketin adı.
- **Bütün durumlar:** normal, fare üstünde (hover), basılı, klavye odağı, kapalı, bekliyor, hata, boş, dolu... Bir
  düğme için: basınca nasıl, fare üstüne gelince nasıl. Hareketli durumlar (hover, basma, dönen saat) o anın durgun
  bir görüntüsü olarak çizilir.
- **Değerler sayfanın başında:** paketlerin renkleri ve ölçüleri düz nesnelerde (`LOOKS`, `STATES`...). Bunlar
  bileşenin paketlerinden kopyadır.
- **Adı bileşenin dosyasının adıdır:** `comp/smart-button.js` → `_designs/smart-button.htm`.
- Sayfa kaynağı yükler: `../basic/basic.css`, `../basic/basic.js` (bileşen yok).

## Açmak

- VS Code: dosyaya sağ tık → **Open in basic.js Designer** (eklenti: `_basic-designer/vscode-extension/basic-designer-0.0.9-alpha.vsix`,
  alfa).
- Tarayıcı (Live Server, port 5505):
  `http://127.0.0.1:5505/_basic-designer/index.htm?page=_designs/smart-button.htm`

## Değişiklikleri bileşene aktarmak

1. Taslakta değiştir (renk, kenar, boyut, yazı...).
2. Designer'da **Send to AI** / **Copy prompt**; prompt'a "bileşene aktar" diye not ekle.
3. Yapay zeka her değişen değeri geldiği pakete yazar (`XxxDefaults.style` ya da `Xxx.styles.<paket>`). Bir değer
   bir satırı çizen yardımcı fonksiyondan geliyorsa (designer "All N from this line" der), hangi pakete ait olduğu
   sayfanın başındaki nesnelerden bulunur.

## Güncel tutmak

Bu klasör ara sıra kullanılır: taslaklar **her bileşen değişikliğinde güncellenmez**. Bir taslak kullanılmadan önce
(ya da istenince) kopya değerleri bileşenden tazelenir.

## Taslaklar

| Dosya | Bileşen | İçinde |
|---|---|---|
| `item-list.htm` | `comp/item-list.js` (ItemList) | yeni `light` / `dark` tasarımı (2026-11-08): beyaz kutu, ince çizgi, 10 px köşe, 56 px düz satırlar, fare altında yumuşak gri, seçili satır vurgu renginin tonu ve dolu işaret; her temada bütün liste (5 satır: Strawberry seçili, Apple fare altında) kendi sayfasında; iki temanın çizim satırları ayrı (designer'ın "All N from this line"ı bir temada kalır). Bileşende (2026-11-09): `light` (eski adı `modern`) ve `dark` paketleri bu tasarım, aynı resim; taslakta olmayanlar (arama kutusu, bölüm, odak, boş liste, kutucuklar) tokenlardan. Eski `modern` / `dark` taslakları `__archive/item-list-drafts-old-2026-11-09/`'da |
| `progress-bar.htm` | `comp/progress-bar.js` (ProgressBar) | light ve dark yeni tasarım (2026-11-08): 10 px kenarsız yuvarlak ray, vurgu renginde çubuk, ikinci parça %35 vurgu, 2 px gri sınır çizgisi, 14 px başlık, 13 px değer (eski `light` / `classic`'in yerine; bileşende `dark` yok; 2026-11-09'dan beri bileşende: `light` varsayılan ve yeni `dark` bu tasarım, aynı resim; yalnız hareketli şeritler ve belirsiz çubuk durgun karelerden farklı); modern ve ozden paketlerin kopyası (modern taslakla aynıydı, değişmedi); her paket kendi sayfasının renginde bir kartta (satırlar aynı yükseklikte), 15 durum (başlık ve değer, sağda değer, değersiz, boş, dolu, iki parça, çizgiler, sınırlar, sınır yazısı, başarı, hata, belirsiz, başka ana renk, koyu ray) |
| `smart-button.htm` | `comp/smart-button.js` (SmartButton) | ozden–4, classic; dört içerik, hover, basılı, odak, kapalı, bekliyor (saat, noktalar), "Sure?" balonu, "Sure?" yazılı düğme |
| `smart-button-colors.htm` | `comp/smart-button.js` (SmartButton) | durumların renkleri (2026-10-31; seçilenler bileşende: v26.11'den beri `SmartButton.tones.cyan` / `orange` / `yellow` / `green` / `blue`): silme, ana işlem, uyarı, başarı, vazgeç, bilgi; her satırda düzenlenecek SEÇİLEN düğme (normal, hover, basılı, kapalı) ve depoda bugün kullanılan aday renkler (nereden geldikleriyle) |
| `smart-button-dark.htm` | `comp/smart-button.js` (SmartButton) | `ozdenDark` – `ozden4Dark` (2026-10-31; bileşende `SmartButton.styles`, `SmartButton.createDarkTemplate`); smart-button.htm'nin bütün durumları, iki koyu zeminde (#1A1A19 kart, #000 sayfa) |
| `smart-button2-dark-tones.htm` | `comp/smart-button.js` (SmartButton v26.11; taslak yapılırken adı `smart-button2.js`) | koyu sayfanın tone'ları (2026-11-04; SEÇİLENLER aynı gün kullanıcının onayıyla bileşende: `SmartButton.tones.cyanDark` ... `blueDark`): her renk için düzenlenecek SEÇİLEN düğme (normal, hover, basılı, kapalı) ve dört aday (rengin koyu kartın üstünde %35'i ve %55'i, koyu uygulamaların rengi, açık tone; yazılarının kontrastıyla); `ozdenDark` kalıbı: açık kalıbın sayıları beyazla (kenar White(0.35), 2 px alt çizgi White(0.2)) |
| `ozden-design-system.htm` | (bileşen değil: ozden stili bir bütün olarak) | 2026-11-01: renkler (nötr, durum, vurgu, koyu), yazı ölçüleri, köşe / kenar / gölge / boşluk, SmartButton ozden ... ozden4 ve durum renkleri (hover, basılı, odak, kapalı, bekliyor, ask), TextField / SearchInput / SelectBox ozden, CheckBox / RadioButton (classic), pill Tabs, ProgressBar ozden, saat, Tooltip, ask balonu, Notice, Dialog ozden, ActionButton ozden, ItemList ozden, ozdenDark parçaları; değerler sayfanın başında (`COLORS`, `TYPE_SCALE`, `BUTTON`...), bileşenlerin ozden paketlerinden kopya |
| `minimal-theme.htm` | (bileşen değil: yeni bir tema, Python arayüzü için) | 2026-11-07: `minimal` ve `minimalDark` paketlerinin tasarımı (bileşenler bu paketleri aldı; değerler tasarımın kendisi: `MINIMAL`, `MINIMAL_DARK`, `SIZE` ve bileşen başına bir nesne). Küçük (28 px kontrol, 13 px yazı), dolgu ve gölge yok: bileşen pencerenin zeminini alır, her durum bir çizgidir. Bileşen başına bir kart, satırlarda durumlar, sütunlarda iki paket: Tokens, SmartButton (line, primary, danger, quiet, ikon; normal, hover, basılı, odak, kapalı, bekliyor), TextField / PasswordField / TextAreaField, SearchInput, SelectBox (açık liste), CheckBox / RadioButton / Toggle, Slider / RangeSlider, ProgressBar, ItemList (10 durum, boş liste, bütün liste), Tabs, Stepper, SmartTable, TreeView, MenuBar / ToolBar / StatusBar, Tooltip / ContextMenu / Dialog / Toast; aynı gün eklenenler: DatePicker (açık takvim), TimePicker (açık sütunlar), ColorPicker (açık palet), FilePicker (bırakma alanı, dosya satırları), Accordion, SliderField, StepBar (klavye halkası dairede), TagInput (öneriler), Splitter, SidePanel / LoadingScreen / GraphBox |
| `toggle.htm` | `comp/toggle.js` (Toggle) | yeni `light` / `dark` tasarımı (2026-11-08; kitin yeni genel görünümü, tokenlar sayfanın başında): 52 × 30 düz hap ray, açıkken vurgu rengi, açık ve kapalıda aynı boy beyaz topuz (yumuşak gölge), 12 px işaretler (topuzdakiler koyu); 13 durum (kapalı, açık, fare üstünde ×2, klavye odağı, pasif ×2, rayda ve topuzda işaretler, ON / OFF, basılı). Bileşende (2026-11-09): `light` ve `dark` bu tasarım, aynı resim (işaretli rayın köşelerinde en fazla 29/255 kenar yumuşatma farkı); eski varsayılan `modern`'in adı `ozden`, eski `dark`'ın adı `ozdenDark` (varsayılan `ozden`); fare üstü ve pasif görünümü bileşenin sabitleri |
| `search-input.htm` | `comp/search-input.js` (SearchInput) | yeni `light` / `dark` tasarımı (2026-11-08): 44 px beyaz alan, tek ince çizgi, 10 px köşe, 15 px yazı, çizgi arama ikonu, yumuşak yuvarlak temizle düğmesi, yazarken 2 px vurgu kenarı; 6 durum (boş, yazılı, yazarken, fare üstünde animated, yazarken animated, uzun yazı). Bileşende (2026-11-09): `light` (eski `light`'ın yerine) ve yeni `dark` bu tasarım, aynı resim; yalnızca tarayıcının kendi imleci (1 px solda, 2 px uzun) ve uzun yazının temizle düğmesi altındaki soluk ucu farklı |
| `slider-field.htm` | `comp/slider-field.js` (SliderField) | yeni `light` / `dark` tasarımı (2026-11-08): sakin gri alan, 44 px, 6 px köşe (alan ve dolgu; 10 çok yuvarlaktı: kullanıcı), vurgu tonunda dolgu, vurgu renginde 4 × 18 tutamak, kalın değer, adım noktaları; klavye odağı vurgu kenarı ve iç halka; 10 durum (normal, birimli, ondalıklı, fare üstünde, sürüklerken, odak, yazarken, en küçük, en büyük, pasif). Bileşende (2026-11-09): `light` (varsayılan) ve `dark` bu tasarım, aynı resim (sürükleme ve yazma durumları denenmedi; bir satırda tek nokta yazı genişliği tahmininden). Kullanıcının isteğiyle tutamak artık varsayılan olarak yazıların üstüne gelmiyor (`fill.aroundLabel`, `beforeValue` 1): taslağın "en küçük" durumu bu yüzden farklı, etiket dolgunun içinde |
| `text-field.htm` | `comp/text-field.js` (TextField) | yeni `light` / `dark` tasarımı (2026-11-08): başlık alanın üstünde (13 px kalın), 44 px beyaz alan, tek ince çizgi, 8 px köşe, alt çizgi yok, 15 px yazı; fare altında koyu kenar, yazarken vurgu kenarı; zorunlu: küçük gri işaret, geçersiz: uyarı işareti ve rengi kenarda, ipucu beyaz balonda; 8 durum (boş, değerli, fare üstünde, yazarken, zorunlu, geçersiz, açıklamalı, birimli). Bileşende (2026-11-09): `light` (varsayılan) ve `dark` bu tasarım; eski `light` / `dark`'ın adı `modern` / `modernDark`. Fark: `leftPadding` / `rightPadding` 15 / 45 (taslağın 14 / 44'ü 1 px çizginin içinden), işaret 1 px yukarıda, birim 1 px sağda ve aşağıda (yerleri bileşende sabit), ipucu balonunun işarete uzaklığı Tooltip'in |
| `smart-button-light-dark.htm` | `comp/smart-button.js` (SmartButton) | yeni `light` / `dark` şablonları (2026-11-08; ozden şablonları `smart-button.htm` ve `smart-button-dark.htm`'de): 40 px, 8 px köşe, beyaz yüz ve tek ince çizgi, 15 px kalın yazı, 20 px çizgi ikon; ana işlem vurgu renginde, silme tehlike renginde (tone); fare altında yumuşak gri ve koyu çizgi, basılı küçülür ve koyulaşır, klavye odağı halkası, pasif gri; saat ve noktalar vurgu renginde; ask tehlike renginde balonuyla; 16 durum (ikon + yazı, yalnız yazı, yalnız ikon, ikon üstte, fare üstünde, basılı, odak, pasif, saat, noktalar, ana işlem ×3, silme, ask balonlu, ask yazılı). Tokenlar sayfanın başında (bütün yeni light / dark taslaklarıyla aynı) |
| `ozden-db.htm` | (bileşen değil: Ozden DB'nin ana penceresi, `__projects/ozden-db`, Tauri) | 2026-12-05: MySQL editörünün minimal ve minimalDark pencereleri, beş ekran: tablo (ağaçta seçili tablo, WHERE alanı, fare altında satır, yazılan hücre, kaydedilmemiş iki değişiklik sarı, NULL soluk ve eğik, sayfalar), SQL (renkli sorgu, imlecin satırı, sonuç ve süresi, Run ⌘↵), sunucu hatası (dalgalı çizgi, Error 1054), yeni bağlantı (pencerenin üstünde Dialog, Host + Port, Keychain, Test geçti), ilk açılış (kesik çizgili boş durum). Değerler `minimal-theme.htm`'nin kopyası; uygulamanın kendi tokenları (değişiklik sarısı, bağlı yeşili, pencere çerçevesi) temaların sonunda. 2026-12-08: üçüncü sütun `colorDark`, uygulamada henüz olmayan renkli koyu tema (Buğra'nın isteği, karar bekliyor): minimalDark'ın zemini ve çizgileri, MinimalAccent ile mavi vurgu (`ink` #7AB8FF, üstündeki yazı koyu), renk yalnız anlamı olan yerde (`meaning`: sayı turuncu, tarih camgöbeği, JSON pembe, birincil anahtar altın, ağaçta veritabanı mor); sarı / yeşil / kırmızı yalnız durum için. Sütunun üstünde her rengin ne dediğini gösteren bir kart. İlk iki sütun aynı kaldı (renkleri `getMeaningColor` ile, `meaning`'i olmayan temada eskisi). Aynı gün, Buğra'nın bir quiz'de seçtiği zemin (gece mavisi, orta, yan panel bir ton koyu): zemin #161B27, yan panel #121722, başlık çubuğu #1E2433 (`sideGround` yalnız bu temada); bütün yazı ve anlam renkleri üç zeminde okunur (en düşük: soluk yazı başlık çubuğunda 4.67:1); kartın başında üç zemin rengi. Aynı gün, gece mavisi kalarak dördüncü sütun `colorWarm` (Buğra'nın ikinci quiz'i: sıcak kahve, orta, yan panel bir ton koyu): `colorDark`'ın bütün renkleri, yalnız zemin #201B15, yan panel #1A1611, başlık çubuğu #2A241C (en düşük: soluk yazı başlık çubuğunda 4.65:1; sayının turuncusu ve anahtarın altını zeminin tonuna yakın, mavidekinden az ayrışır); kart her temada kendi zemin adını ve değerlerini yazar (`groundName`) |

## Yeni bir taslak

Yapay zekaya "X'in taslak tasarımını yap" demek yeter. Örnek olarak `smart-button.htm`'ye bakılır: başta değerler ve
durumlar, `start()` içinde ızgara, her hücreyi çizen kısa fonksiyonlar.
