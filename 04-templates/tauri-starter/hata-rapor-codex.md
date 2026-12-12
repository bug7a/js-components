# Tauri Starter hata raporu

10 Aralık 2026 · Sürüm `0.1.0` · İncelenen çalışma ağacı `90e6f16`

Beş hata doğrulandı. En yüksek öncelik, şablon kopyalama aracının yanlış hedefte dosya silebilmesi ve Sizes’ın eksik ölçümü tamamlanmış gibi sunması.

**Durum, 12 Aralık 2026:** beşi de eski kodda yeniden görüldü ve düzeltildi (`plan.md`, 2026-12-12). Aşağısı raporun ilk hâli; satır numaraları eski koda göre.

## P1 — Öncelikli düzeltmeler

### 1. Şablon kopyalama aracı ilgisiz bir Git deposunun dosyalarını silebiliyor

- **Doğrulama.** Ayrı bir geçici Git deposu oluşturup içine `project-notes.txt` ekledim. `_make-repo.sh --list` bu depoyu geçerli hedef kabul etti ve `*deleting project-notes.txt` yazdı. Dosya önizlemeden sonra yerindeydi.
- **Neden.** Betik hedefin doğru şablon deposu olduğunu doğrulamıyor. Doğrudan verilen hedefte `.git` dizininin veya `src-tauri/tauri.conf.json` dosyasının varlığı yeterli. Normal çalıştırmada aynı hedefe `rsync --delete` uygulandığı için kaynakta bulunmayan dosyalar silme kapsamına giriyor. Takip edilmeyen dosyaların Git’ten geri alınabilecek bir kopyası olmayabilir. [_make-repo.sh, hedef kontrolü](_make-repo.sh#L73) · [_make-repo.sh, kopyalama seçenekleri](_make-repo.sh#L94)
- **Düzeltme.** Yeni hedefte boş klasöre yazmaya izin ver. Dolu bir hedef için bunun şablonun bilinen deposu veya daha önce betiğin ürettiği bir kopya olduğunu doğrula. Silmeyi aracın yönettiği dosyalarla sınırla. Yanlış hedef testinde hem takip edilen hem takip edilmeyen bir dosyanın yerinde kaldığını kontrol et.

### 2. Sizes okunamayan klasörü boş, eksik ölçümü tamamlanmış gösteriyor

- **Doğrulama.** macOS’ta özgün Rust ölçüm döngüsünü geçici dosyalarla çalıştırdım. Ölçülecek kök klasör yokken `measure-done`, `files=0`, `bytes=0`, `stopped=false` döndü. Kök okunabilirken alt klasöre erişim engellendiğinde alt klasör için `0 bytes`, toplam için de yalnızca okunabilen `1` dosya ve `3` bayt yayımlandı. Arayüz `stopped=false` durumunda “Measured by Rust” yazıyor.
- **Neden.** Kök dizinin `read_dir` hatası boş bir yinelemeye dönüşüyor. Alt dizin okuma hataları da atlanıyor. Olay verisinde hatayı veya eksik ölçümü bildirecek bir alan bulunmadığı için arayüz boş klasör ile okunamayan klasörü ayıramıyor. [sizes.rs, kök döngüsü](src-tauri/src/sizes.rs#L109) · [sizes.rs, sonuç olayı](src-tauri/src/sizes.rs#L133) · [sizes.rs, alt dizin okuması](src-tauri/src/sizes.rs#L151) · [sizes.js, sonuç metni](ui/sizes.js#L91)
- **Düzeltme.** Kök okunamadığında ölçümü hata ile bitir. Alt dizin atlandığında ölçümü kısmi olarak işaretle ve sorunlu klasörün boyutunu bilinmiyor olarak göster. Gerçekten boş bir klasör başarıyla `0 bytes` döndürmeye devam etmeli.

### 3. Ölçüm başlatılamadığında Sizes düğmesi Stop durumunda kalıyor

- **Doğrulama.** JavaScript’te `measure_folder` çağrısının reddedildiği bir Tauri köprüsü yanıtı verildi. Toast gösterildikten sonra düğme `Stop` olarak kaldı ve etkin iş numarası temizlenmedi. İki tıklama daha yapıldığında yeni ölçüm yerine iki `stop_measure` çağrısı gönderildi.
- **Neden.** `Sizes.start` etkin işi ve düğmeyi çağrıdan önce ayarlıyor. Hata yolu yalnızca toast gösteriyor. Aynı klasörde kalan kullanıcı için arayüzü sıfırlayacak `measure-done` olayı hiç gelmiyor. [sizes.js, tıklama ve başlatma](ui/sizes.js#L45) · [sizes.js, normal bitiş](ui/sizes.js#L91) · [backend.js, Tauri çağrısı](ui/backend.js#L57)
- **Düzeltme.** Başlatma çağrısı reddedildiğinde iş numarası hâlâ etkin işe aitse onu temizle, düğmeyi `Sizes` durumuna döndür ve ölçüme özgü bir hata göster. Hata sonrasındaki ilk tıklama yeni ölçüm başlatabilmeli.

## P2 — Örnek akışların doğruluk hataları

### 4. Hidden files seçeneği bekleyen klasör geçişini iptal ediyor

- **Doğrulama.** `/old/child` açılırken liste yanıtı bekletildi. Ardından **Hidden files** açıldı. İkinci istek `/old/child` yerine `/old` için gönderildi. İki yanıt tamamlandığında kullanıcı `/old` klasöründe kaldı.
- **Neden.** `currentFolder` son gösterilen klasörü tutuyor. Gizli dosyalar değiştirilince bu klasör yeniden isteniyor ve istek sayacı bekleyen gezinme yanıtını geçersiz kılıyor. [app.js, istek sırası](ui/app.js#L236) · [app.js, gizli dosya değişikliği](ui/app.js#L397)
- **Düzeltme.** Bekleyen gezinmenin hedefini son gösterilen klasörden ayrı tut. Görünürlük ayarı değiştiğinde bekleyen hedefi yeni ayarla yeniden iste. Hedef yanıtından sonra seçilen klasör ve gizli dosya ayarı birlikte uygulanmalı.

### 5. Tarayıcı demosunda Sizes ekranda görünen dosyaları saymıyor

- **Doğrulama.** Tarayıcının örnek veri yolunda **Open...** ile gelen `Invoices` klasöründe iki dosya listelendi. Toplamları `175.550` bayttı. Aynı klasörde Sizes, `0 bytes in 0 files` sonucunu verdi.
- **Neden.** Örnek ölçüm, seçilen klasördeki doğrudan dosyaları dışarıda bırakarak yalnızca alt klasör satırlarını alıyor. `Invoices` içinde alt klasör olmadığı için ilk adımda sıfır toplamla bitiyor. [backend.js, örnek klasör ve dosyalar](ui/backend.js#L80) · [backend.js, örnek ölçüm](ui/backend.js#L156)
- **Düzeltme.** Örnek ölçümün toplamlarını listede kullanılan dosya boyutlarından üret. Alt klasör içeriklerini aynı örnek ağaçtan topla. `Invoices` için beklenen sonuç iki dosya ve `175.550` bayt.

## Doğrulama kapsamı

Beş hedefli senaryo çalıştırıldı. Kopyalama betiği yalnızca `--list` ile ayrı bir geçici hedefe karşı denendi. Rust ölçümü, dosya sistemi kodu korunarak Tauri olay göndericisinin yerine bir kayıt işleviyle macOS’ta sınandı. JavaScript senaryoları Node.js’te, gecikme ve çağrı hatası kontrollü bir köprüyle çalıştırıldı. Yerel Tauri penceresi, Windows/Linux, tam test paketi ve yayın iş akışları çalıştırılmadı.
