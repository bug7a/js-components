# OzdenUI: plan

Sonraya bırakılan işler. Hiçbiri zorunlu değil; biri istenince buradan alınır, bitince silinir (öyküsü
`context/repo-map.md`'ye ve commit mesajına gider). Alt projelerin planı kendi klasöründe (`04-templates/tauri-starter/plan.md`).

## Klavye odağı (2026-12-17)

Bitenler: odağı hiç göstermeyen ve çok zayıf gösteren bileşenler düzeltildi (`context/repo-map.md`, "The keyboard focus of
the whole kit is seen"). Renkler: açık sayfada `#3D7A6B`, koyuda `#65A293`, `minimal` ailesinde mürekkep rengi.

Ölçmek için: `node test/focus-rings.js --keyboard <sayfa>` (sayfa yazılmazsa 143 örneğin hepsi; uzun sürer). Araç 2,8'in
altına WEAK diyor. İşten sonra: `node test/focus-rings.js <sayfa>` (tıklama iz bırakmamalı) ve
`node test/compare-pages.js --picture-only` (duran görünüm aynı kalmalı).

### 1. Sınıra yakın olanlar (kontrast 2 - 2,8): küçük iş

Odak görünüyor ama hafif. Çoğu yalnız renk değişikliği.

| Bileşen | Paket | Ölçülen | Bugünkü renk |
|---|---|---|---|
| ChatView (Send düğmesi, mesaj alanı) | `light`, `dark` | 2,1 - 2,7 | `light`: `rgba(61, 122, 107, 0.6)` |
| Stepper, TagInput, RichTextEditor, RadioButton, SliderField, SortableList | `modern` | 2,2 - 2,8 | `cadetblue` |
| TextField ve ondan türeyenler, TextAreaField | `ozden` | 2,3 | `focusBackBorderColor: Black(0.4)` |
| TextField | `modern` | 2,7 | `focusLineColor: "#65A293"` (alt çizgi) |
| StepBar | `minimal` ailesi | 2,5 | `colors.focus` |
| ImageView, MenuBar, ToolBar, StatusBar, MarkdownView | `light` | 2,5 - 2,7 | `rgba(63, 141, 148, 0.8)` (beşinde de aynı) |
| PeriodBar | varsayılan | 2,6 | `rgba(64, 165, 175, 0.9)` |
| ItemList | `gallery` | 2,6 | kendi rengi |
| ActionButton | `classic` | 2,7 | tarayıcının kendi halkası, bileşen renk vermiyor (`box.btnAction`) |
| GraphBox | varsayılan | 2,7 | `rgba(42, 120, 214, 0.7)` |

- TextField'ın odağı tıklayınca da görünür (yazı alanında klavye ile fare ayrılmıyor): `ozden` ve `modern`'in değişmesi
  fareyle kullananın da gördüğü bir değişiklik olur.
- Değeri düşük çıkan ama resimde rahat seçilenler, iş gerekmiyor: RadioButton `light` / `minimal`, RangeSlider `minimal`,
  SmartButton'ın koyu sayfadaki açık tonları.
- `02-comp-examples/gallery-styled.htm`: metin alanları 1,7. Açık rengi sayfa kendisi veriyor (`focusBackBorderColor`).

### 2. Tab'ın hiç uğramadığı bileşenler: büyük iş

LeftMenu, TinySelect ve HoldToConfirmButton yalnız fareyle kullanılıyor: kodlarında `tabIndex`, `role`, `aria` ve tuş
dinleyicisi yok.

| Bileşen | Gereken |
|---|---|
| `comp/left-menu.js` | Satırlar arasında ok tuşları (listede tek satır Tab sırasında), Enter / Space, alt menüyü açma ve kapama |
| `comp/tiny-select.js` | Enter / Space / aşağı ok ile açma, oklarla gezme, Enter ile seçme, Escape ile kapama. Model: `comp/select-box.js` |
| `comp/hold-to-confirm-button.js` | Space / Enter basılı tutulunca dolma, bırakınca vazgeçme, Escape ile iptal |

Her birine davranış testi (`test/behavior/`) ve görünen bir odak halkası da girer.

### 3. Fazladan Tab durağı: küçük iş

Chrome, içinde odak alan bir şey olmayan ve kaydırılan kutuyu kendisi Tab sırasına koyuyor. Bu yüzden Tab, bileşenin
kendisinden sonra bir kez de orada duruyor ve halkanın yalnız bir kenarı görünüyor.

- DataTable: `box.scrollBox` (satırların alanı). Bileşen tuşları zaten kendisi dinliyor.
- PageControl: `pageScroll: 1` iken kaydırılan sayfa.
- Olası çözüm (denenmedi): o kutuya `tabIndex = -1`. Ok tuşlarıyla kaydırmanın hâlâ çalıştığı ölçülmeli.
