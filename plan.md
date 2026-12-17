# OzdenUI: plan

Sonraya bırakılan işler. Hiçbiri zorunlu değil; biri istenince buradan alınır, bitince silinir (öyküsü
`context/repo-map.md`'ye ve commit mesajına gider). Alt projelerin planı kendi klasöründe (`04-templates/tauri-starter/plan.md`).

## Klavye odağı (2026-12-17)

Bitenler: odağı hiç göstermeyen, çok zayıf ve sınıra yakın gösteren bileşenler; DataTable ve PageControl'ün fazladan
Tab durağı (`context/repo-map.md`, "The keyboard focus of the whole kit is seen"). Renkler: açık sayfada `#3D7A6B`,
koyuda `#65A293`, `minimal` ailesinde mürekkep rengi, `modern`'de `#2F5F61`, turkuaz bileşenlerde `#3F8D94`.

Ölçmek için: `node test/focus-rings.js --keyboard <sayfa>` (sayfa yazılmazsa 143 örneğin hepsi; uzun sürer). Araç 2,8'in
altına WEAK diyor. İşten sonra: `node test/focus-rings.js <sayfa>` (tıklama iz bırakmamalı) ve
`node test/compare-pages.js --picture-only` (duran görünüm aynı kalmalı).

Bilerek bırakılanlar (araç düşük ölçüyor, resimde rahat seçiliyor; iş gerekmiyor): RadioButton `light` / `minimal`,
RangeSlider `minimal`, SmartButton'ın koyu sayfadaki açık tonları, sayfanın kendi dolgusunu verdiği CheckBox
(`gallery-styled.htm`), CodeEditor (yalnız imleç: bir yazı editöründe normal). `gallery-styled.htm`'deki metin alanları
1,7: açık rengi sayfa kendisi veriyor (`focusBackBorderColor`). MarkdownView'da iki satıra bölünen bir bağlantının halkası
satır sonunda kesiliyor (CUT).

### Tab'ın hiç uğramadığı bileşenler: büyük iş

LeftMenu, TinySelect ve HoldToConfirmButton yalnız fareyle kullanılıyor: kodlarında `tabIndex`, `role`, `aria` ve tuş
dinleyicisi yok.

| Bileşen | Gereken |
|---|---|
| `comp/left-menu.js` | Satırlar arasında ok tuşları (listede tek satır Tab sırasında), Enter / Space, alt menüyü açma ve kapama |
| `comp/tiny-select.js` | Enter / Space / aşağı ok ile açma, oklarla gezme, Enter ile seçme, Escape ile kapama. Model: `comp/select-box.js` |
| `comp/hold-to-confirm-button.js` | Space / Enter basılı tutulunca dolma, bırakınca vazgeçme, Escape ile iptal |

Her birine davranış testi (`test/behavior/`) ve görünen bir odak halkası da girer.
