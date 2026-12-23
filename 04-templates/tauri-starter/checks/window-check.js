/* Bismillah */

/*

window-check.js - Tauri Starter v0.1 (OzdenUI for Tauri)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) makes a small folder (window.CHECK.folder: "b-folder" with a file of 3 bytes in it,
"a-file.txt" of 5 bytes, ".hidden-file" and, not on Windows, a folder whose name is an HTML tag (window.CHECK.tagName)
and a folder in "b-folder" that can not be read (window.CHECK.hasLockedFolder)),
runs this script when the page is loaded, prints its lines and closes the app. The exit code is 0 when no line failed.
The errors of the page are kept by check.rs from its first line (window.CHECK_PAGE_ERRORS), also the ones of its load.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system: that waits for a person.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-tauri-template/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 10000; // ms: the longest wait for one step
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(names.length == 2, "the folder has two entries")
WindowCheck.expect = function (isTrue, text) {
    WindowCheck.lines.push((isTrue ? "PASS " : "FAIL ") + text);
    if (!isTrue) WindowCheck.failed++;
};

// Waits until isReady() is true. A step that never comes is a FAIL line, and the check goes on.
WindowCheck.until = function (isReady, text) {
    return new Promise(function (resolve) {
        const started = Date.now();
        const look = function () {
            if (isReady()) return resolve(true);
            if (Date.now() - started > WindowCheck.WAIT_LIMIT) {
                WindowCheck.expect(false, "waited " + (WindowCheck.WAIT_LIMIT / 1000) + " s for: " + text);
                return resolve(false);
            }
            setTimeout(look, WindowCheck.WAIT_STEP);
        };
        look();
    });
};

WindowCheck.namesOf = function (folder) {
    return folder.entries.map(function (entry) { return entry.name; }).join(", ");
};

WindowCheck.entryOf = function (name) {
    return currentFolder.entries.find(function (entry) { return entry.name == name; });
};

WindowCheck.tableShows = function (text) {
    return table.elem.textContent.includes(text);
};

WindowCheck.isShown = function (path) {
    return Boolean(currentFolder) && currentFolder.path == path;
};

WindowCheck.open = function (path) {
    openFolder(path);
    return WindowCheck.until(function () { return WindowCheck.isShown(path); }, "the folder " + path);
};

// A style that the code of the page makes (basic.js and the components do) must pass the security policy
WindowCheck.isCodeStyleApplied = function () {
    const style = document.createElement("style");
    style.textContent = ".window-check-probe { width: 7px; }";
    const probe = document.createElement("div");
    probe.className = "window-check-probe";
    document.head.appendChild(style);
    document.body.appendChild(probe);
    const isApplied = getComputedStyle(probe).width == "7px";
    style.remove();
    probe.remove();
    return isApplied;
};

// The security policy lets no text run as code (no 'unsafe-eval'): where it does, the policy is off
WindowCheck.canRunTextAsCode = function () {
    try {
        return new Function("return 1")() == 1;
    } catch (error) {
        return false;
    }
};

// WHY getAttribute: an icon that has no file yet (a row that is not filled) is not a broken picture
WindowCheck.pictures = function () {
    return Array.from(document.images).filter(function (image) {
        return Boolean(image.getAttribute("src"));
    });
};

WindowCheck.pictureCount = function () {
    return WindowCheck.pictures().length;
};

WindowCheck.brokenPictureCount = function () {
    return WindowCheck.pictures().filter(function (image) {
        return image.complete && image.naturalWidth == 0;
    }).length;
};

WindowCheck.run = async function () {

    const folderPath = CHECK.folder;

    // The page in the app
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    await WindowCheck.until(function () { return Boolean(currentFolder); }, "the home folder");
    WindowCheck.expect(Boolean(currentFolder) && currentFolder.crumbs.length > 0, "the home folder is listed by Rust");
    // The content security policy of tauri.conf.json (app.security.csp): it is on, and the page works with it
    WindowCheck.expect(!WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    WindowCheck.expect(WindowCheck.pictureCount() > 0 && WindowCheck.brokenPictureCount() == 0, "the icons are drawn (img-src of the security policy): " + WindowCheck.pictureCount() + " pictures, " + WindowCheck.brokenPictureCount() + " broken");

    // THE FIRST EXAMPLE: the page asks, Rust answers
    await WindowCheck.open(folderPath);
    const expectedNames = ["b-folder", "a-file.txt"];
    // WHY first: the folders come first, and "<" is before the letters
    if (CHECK.tagName) expectedNames.unshift(CHECK.tagName);
    WindowCheck.expect(WindowCheck.namesOf(currentFolder) == expectedNames.join(", "), "the folders come first, the hidden file is not listed: " + WindowCheck.namesOf(currentFolder));
    WindowCheck.expect(WindowCheck.entryOf("b-folder").isFolder === true && WindowCheck.entryOf("a-file.txt").size == 5, "an entry tells its kind and its size (isFolder, size)");
    // WHY a wait: the table draws its rows a moment after it gets them
    await WindowCheck.until(function () { return WindowCheck.tableShows("a-file.txt"); }, "the rows of the table");
    WindowCheck.expect(WindowCheck.tableShows("a-file.txt") && WindowCheck.tableShows("b-folder"), "the table shows the entries");

    chkHidden.setChecked(1);
    await WindowCheck.until(function () { return Boolean(WindowCheck.entryOf(".hidden-file")); }, "the hidden file");
    WindowCheck.expect(currentFolder.entries.length == expectedNames.length + 1, "Hidden files: the hidden file is listed too");

    const missingError = await Backend.listFolder(folderPath + "-missing", false).then(function () { return ""; }, String);
    WindowCheck.expect(missingError.includes("-missing"), "a folder that is not there is an error with a text: " + missingError);

    // A name is a text, never HTML: the table, the path and an error toast show the name of the tag folder
    if (CHECK.tagName) {
        const tagPath = WindowCheck.entryOf(CHECK.tagName).path;
        await WindowCheck.open(tagPath);
        showError(tagPath + ": an error of the check");
        WindowCheck.expect(crumbs.elem.textContent.includes(CHECK.tagName), "the path shows a name with a tag in it as it is written");
        WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a name with a tag in it does not become HTML (the table, the path, a toast)");
        await WindowCheck.open(folderPath);
    }

    // THE SECOND EXAMPLE: Rust sends events
    const insidePath = WindowCheck.entryOf("b-folder").path;
    Sizes.start();
    await WindowCheck.until(function () { return Sizes.job == 0 && Sizes.sizeOf(insidePath) != NO_SIZE; }, "the events of the measure");
    WindowCheck.expect(Sizes.sizeOf(insidePath) == 3, "Sizes: the events give the folder inside its size (3 bytes): " + Sizes.sizeOf(insidePath));
    WindowCheck.expect(lblSpeed.elem.textContent.includes("Measured by Rust"), "Sizes: the status bar tells the end: " + lblSpeed.elem.textContent);

    if (CHECK.hasLockedFolder) {
        const isSaid = WindowCheck.tableShows("≥ 3 bytes") && lblSpeed.elem.textContent.includes("1 folder could not be read");
        WindowCheck.expect(isSaid, "Sizes: a folder that could not be read is not counted as empty: " + lblSpeed.elem.textContent);
    }

    // A measure that fails ends: the button starts a new one. First an error of Rust, then a command that did not run.
    const measureFolder = Backend.measureFolder;
    Backend.measureFolder = function (path, job) { return measureFolder(path + "-missing", job); };
    Sizes.start();
    await WindowCheck.until(function () { return Sizes.job == 0; }, "the end of the measure of a missing folder");
    WindowCheck.expect(lblSpeed.elem.textContent == "Not measured", "Sizes: a folder that is not there is an error, not 0 bytes: " + lblSpeed.elem.textContent);
    Backend.measureFolder = function () { return Promise.reject("an error of the check"); };
    Sizes.start();
    await WindowCheck.until(function () { return Sizes.job == 0; }, "the end of a measure that did not start");
    WindowCheck.expect(Sizes.button.elem.textContent.includes("Sizes"), "Sizes: after a measure that did not start the button is Sizes again");
    Backend.measureFolder = measureFolder;

    // Hidden files is pressed before Rust answers: the folder on its way still opens
    openFolder(insidePath);
    chkHidden.setChecked(0);
    await WindowCheck.until(function () { return WindowCheck.isShown(insidePath); }, "the folder on its way");
    WindowCheck.expect(WindowCheck.isShown(insidePath), "Hidden files does not cancel the folder on its way");
    await WindowCheck.open(folderPath);

    // THE THIRD EXAMPLE: a plugin of Tauri (the dialog itself waits for a person: only its function is looked at)
    const dialog = window.__TAURI__.dialog;
    WindowCheck.expect(Boolean(dialog) && typeof dialog.open == "function", "the dialog plugin is in the page (window.__TAURI__.dialog.open)");

    openParent();
    await WindowCheck.until(function () { return !WindowCheck.isShown(folderPath); }, "the folder above");
    WindowCheck.expect(btnUp.enabled == 1 && currentFolder.entries.length > 0, "Up opens the folder above");

    // The theme (theme.rs): the window opens with the one of tauri.conf.json, and takes a choice at once
    const isDark = function () { return window.matchMedia("(prefers-color-scheme: dark)").matches; };
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "light" && !isDark(), "the window opens in the light look of the page: " + firstTheme);
    await Backend.setTheme("dark");
    await WindowCheck.until(isDark, "the dark look of the window");
    WindowCheck.expect(isDark() && await Backend.getTheme() == "dark", "a chosen theme is kept, and the page sees it");
    const themeError = await Backend.setTheme("blue").then(function () { return ""; }, String);
    WindowCheck.expect(themeError.includes("blue") && await Backend.getTheme() == "dark", "a theme that is not there is an error: " + themeError);

    WindowCheck.expect(WindowCheck.pageErrors.length == 0, "no error in the page" + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));

};

WindowCheck.run()
    .catch(function (error) {
        // WHY the errors of the page too: a mistake in a script shows here first as a name that is missing
        const pageErrors = WindowCheck.pageErrors.length ? " (errors of the page: " + WindowCheck.pageErrors.join(" | ") + ")" : "";
        WindowCheck.expect(false, "the check stopped: " + error + pageErrors);
    })
    .then(function () {
        window.__TAURI__.event.emit("check-done", { lines: WindowCheck.lines, failed: WindowCheck.failed });
    });
