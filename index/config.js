/* Bismillah */

/*

JS Components Website - Site Configuration - v26.09

- Tüm site ayarları bu dosyadadır. Metinler: index/texts.js  |  Bileşen listesi: index/catalog.js
- All site settings are in this file. Texts: index/texts.js  |  Component list: index/catalog.js

Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const CONFIG = {

    // *** BRAND:
    brandName: "OzdenUI",
    logoFile: "index/ozdenui-components.svg", // Header logo: OzdenUI COMPONENTS (360 x 130), relative to this page

    // *** PATHS:
    // Deponun kök klasörü, bu sayfaya göre. Örnek sayfalar ve bileşen kodları buradan okunur.
    // The repository root, relative to this page. Samples and component sources are read from it.
    rootPath: "./",

    // *** LINKS:
    githubURL: "https://github.com/bug7a/js-components",
    handbookURL: "https://bug7a.github.io/basic.js-handbook/",
    authorURL: "https://bug7a.github.io/", // the "Buğra Özden" link of the footer

    // *** PREVIEW CARDS:
    // Önizleme, örnek sayfayı bu ölçüde bir ekranda açıp kartın içine küçültür.
    // The preview opens the sample in a screen of this size and scales it down into the card.
    previewWidth: 760,
    previewHeight: 500,
    // Aynı anda yüklenen önizleme sayısı. (Hepsi birden yüklenirse sayfa açılışı yavaşlar.)
    // How many previews load at the same time.
    previewConcurrency: 3,
    // Ekrana bu kadar yaklaşan kart yüklenir. (px)
    // A card this close to the screen is loaded.
    previewLoadMargin: 300,
    // Ekrandan bu kadar uzaklaşan kartın sayfası kapatılır (bellek için). (px)
    // The page of a card this far from the screen is unloaded (memory).
    previewUnloadMargin: 1800,
    // Saniye. Bu sürede yüklenmeyen önizleme bırakılır, sıradaki başlar.
    previewTimeout: 15,

    // *** MADE WITH OZDENUI:
    // An app made with these components, on the home page over the family strip (HomeView.createMadeWith).
    madeWith: {
        name: "Ozden DB",
        pictureFile: "index/made-with/ozden-db.png", // the README picture of Ozden DB
        pictureWidth: 1100,
        pictureHeight: 700,
        logoFile: "index/made-with/ozden-db-logo.png",
        siteURL: "https://bug7a.github.io/ozden-db/", // its website, with a live demo of its real window
        sourceURL: "https://github.com/bug7a/ozden-db",
        // The components of its window (ui/comp/_sources.txt of Ozden DB); the first ones are shown
        components: [
            "data-table", "code-editor", "tree-view", "tabs", "dialog", "context-menu", "json-editor", "splitter",
            "status-bar", "select-box", "smart-button", "check-box", "search-input", "tooltip", "text-field",
            "text-area-field", "password-field", "scrolling-text", "loading-screen",
        ],
    },

    // *** DETAIL VIEW:
    // Canlı örneğin genişliği (ekranın yüzdesi). Aradaki çizgi sürüklenerek değiştirilebilir.
    splitRatio: 0.5,
    splitMin: 0.25,
    splitMax: 0.75,
    // Bu genişliğin altında ekran bölünmez: örnek ve kod, bir düğme ile sırayla gösterilir.
    splitBreakpoint: 900,

    // *** LANGUAGE:
    defaultLanguage: "en", // "tr", "en"
    languageStorageKey: "wjc_lang",

    // *** SEO:
    // The published address of this page (ex: "https://bug7a.github.io/basic.js/"). "": not known yet.
    // With it, the page adds its canonical, hreflang (?lang=tr / ?lang=en) and og:url links.
    // Also write it into og:image in index.htm: link previews do not run JavaScript.
    siteURL: "https://bug7a.github.io/js-components/",
    ogImage: "index/og-image.jpg", // The link preview picture (1200 x 630), relative to this page
    splitStorageKey: "wjc_split",

    // *** BEHAVIOR:
    resizeDelay: 120,

};
