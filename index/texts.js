/* Bismillah */

/*

JS Components Website - Texts - v26.09

- Sitedeki bütün yazılar. İki dilde de aynı anahtarlar bulunmalıdır.
  Bileşen açıklamaları index/catalog.js içindedir.
- All the copy of the site. Both languages must have the same keys.
  The component descriptions are in index/catalog.js.

Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const TEXTS = {

    en: {
        htmlLang: "en",
        pageTitle: "OzdenUI – UI components for basic.js",
        pageDescription: "Plain JavaScript UI components built with basic.js. Every component with a live example and its code.",
        languageButton: "TR",
        languageHint: "Türkçe",

        // HEADER
        navGithub: "GitHub",
        navHandbook: "Handbook",

        // HERO
        eyebrow: "BUILT ON BASIC.JS",
        heroTitle: "UI components written in plain JavaScript",
        heroLead: "Every component below is a live example page: open one to use it and read its code side by side. Layout, style and behavior are together, in plain JavaScript.",
        statComponents: "components",
        statSamples: "live examples",
        statDependencies: "dependencies",
        statLicense: "license",
        startProject: "Start a project:",
        startCommandHint: "Copy the command. It makes a folder with basic.js, every component and the rules for AI coding tools (Node.js 18 or newer; npm only copies the files).",
        commandCopied: "The command is copied.",

        // TOOLBAR
        searchPlaceholder: "Search components",
        allCategories: "All",
        noResult: "No component matches your search.",
        clearSearch: "Clear the search",

        // FEATURED
        featuredTitle: "Featured",
        featuredNote: "Our picks to start with",

        // CARD
        examples: "examples",
        openExample: "Open the example",

        // DETAIL
        back: "All components",
        liveExample: "Live example",
        exampleShort: "Example",
        code: "Code",
        reload: "Reload",
        openInNewTab: "Open in a new tab",
        copy: "Copy",
        copied: "The code is copied.",
        copyFailed: "The code could not be copied.",
        lines: "lines",
        loadingCode: "Loading the code…",
        codeError: "The file could not be read:",
        fileProtocol: "The code can not be read when the page is opened as a file (file://). Open this folder with a web server, for example VS Code Live Server.",
        sampleError: "The example page could not be loaded.",
        dragToResize: "Drag to resize, double click to reset",

        // NOTICE
        fileNotice: "This page is opened as a file (file://). The previews and the code need a web server: open it with VS Code Live Server.",

        // FOOTER
        madeWithTitle: "Made with OzdenUI",
        madeWithNote: "A real app: its whole window is made of these components",
        madeWithKind: "Desktop app · macOS, Windows, Linux · free",
        madeWithText: "A small database editor with defaults that keep your data safe. Its window is a page written with basic.js and the OzdenUI components in their minimal look, light and dark; the work with the database is done in Rust (Tauri, as in OzdenUI for Tauri).",
        madeWithUses: "{count} components in its window, among them:",
        madeWithMore: "+{count} more",
        madeWithDemo: "Live demo",
        madeWithDemoHint: "The website of Ozden DB, with a live demo of its real window",
        madeWithSource: "Source code",
        madeWithAlt: "Ozden DB: the rows of a table; a changed cell, a deleted row and a new row wait for Save",

        footerText: "basic.js and the components are open source (Apache 2.0).",
        footerMade: "This site is built with basic.js and the components it shows.",
        footerHelp: "Developed with the help of Claude Code (Anthropic).",
    },

    tr: {
        htmlLang: "tr",
        pageTitle: "OzdenUI – basic.js arayüz bileşenleri",
        pageDescription: "basic.js ile, saf JavaScript ile yazılmış arayüz bileşenleri. Her bileşen, çalışan örneği ve koduyla.",
        languageButton: "EN",
        languageHint: "English",

        // HEADER
        navGithub: "GitHub",
        navHandbook: "El kitabı",

        // HERO
        eyebrow: "BASIC.JS ÜZERİNE KURULU",
        heroTitle: "Saf JavaScript ile yazılmış arayüz bileşenleri",
        heroLead: "Aşağıdaki her bileşen çalışan bir örnek sayfadır: birini açın, kullanın ve kodunu yan tarafta okuyun. Düzen, stil ve davranış bir arada, saf JavaScript ile.",
        statComponents: "bileşen",
        statSamples: "canlı örnek",
        statDependencies: "bağımlılık",
        statLicense: "lisans",
        startProject: "Bir proje başlatın:",
        startCommandHint: "Komutu kopyalayın. basic.js, bütün bileşenler ve yapay zekâ kodlama araçlarının kurallarıyla bir klasör oluşturur (Node.js 18 veya üstü; npm yalnızca dosyaları kopyalar).",
        commandCopied: "Komut kopyalandı.",

        // TOOLBAR
        searchPlaceholder: "Bileşen ara",
        allCategories: "Tümü",
        noResult: "Aramanıza uyan bir bileşen yok.",
        clearSearch: "Aramayı temizle",

        // FEATURED
        featuredTitle: "Öne çıkanlar",
        featuredNote: "Başlamak için seçtiklerimiz",

        // CARD
        examples: "örnek",
        openExample: "Örneği aç",

        // DETAIL
        back: "Tüm bileşenler",
        liveExample: "Canlı örnek",
        exampleShort: "Örnek",
        code: "Kod",
        reload: "Yeniden yükle",
        openInNewTab: "Yeni sekmede aç",
        copy: "Kopyala",
        copied: "Kod kopyalandı.",
        copyFailed: "Kod kopyalanamadı.",
        lines: "satır",
        loadingCode: "Kod yükleniyor…",
        codeError: "Dosya okunamadı:",
        fileProtocol: "Sayfa dosya olarak (file://) açıldığında kod okunamaz. Bu klasörü bir web sunucusu ile açın, örneğin VS Code Live Server.",
        sampleError: "Örnek sayfa yüklenemedi.",
        dragToResize: "Boyutlamak için sürükleyin, sıfırlamak için çift tıklayın",

        // NOTICE
        fileNotice: "Bu sayfa dosya olarak (file://) açıldı. Önizlemeler ve kodlar için bir web sunucusu gerekir: VS Code Live Server ile açın.",

        // FOOTER
        madeWithTitle: "OzdenUI ile yapıldı",
        madeWithNote: "Gerçek bir uygulama: bütün penceresi bu bileşenlerden",
        madeWithKind: "Masaüstü uygulaması · macOS, Windows, Linux · ücretsiz",
        madeWithText: "Verinizi koruyan varsayılanlarıyla küçük bir veritabanı editörü. Penceresi basic.js ve OzdenUI bileşenlerinin minimal görünümüyle (açık ve koyu) yazılmış bir sayfa; veritabanıyla yapılan iş Rust'ta (Tauri, OzdenUI for Tauri'deki gibi).",
        madeWithUses: "Penceresindeki {count} bileşenden bazıları:",
        madeWithMore: "+{count} tane daha",
        madeWithDemo: "Canlı demo",
        madeWithDemoHint: "Ozden DB'nin sitesi, gerçek penceresinin canlı demosuyla",
        madeWithSource: "Kaynak kodu",
        madeWithAlt: "Ozden DB: bir tablonun satırları; değişen bir hücre, silinen bir satır ve yeni bir satır Save'i bekliyor",

        footerText: "basic.js ve bileşenler açık kaynaktır (Apache 2.0).",
        footerMade: "Bu site, basic.js ve gösterdiği bileşenlerle yapılmıştır.",
        footerHelp: "Claude Code (Anthropic) yardımıyla geliştirildi.",
    },

};
