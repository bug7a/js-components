/* Bismillah */

/*

sizes.js - Tauri Starter v0.1 (OzdenUI for Tauri)

THE SECOND EXAMPLE: a long job in Rust that sends events to the page (src-tauri/src/sizes.rs).
"Sizes" measures every folder of the open folder in a thread of Rust. The page listens to its events:
"measure-folder" gives a folder row its size, "measure-progress" counts the files in the status bar,
"measure-done" ends it. "Stop" stops the job; opening another folder stops it too.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-tauri-template/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Sizes = {};

Sizes.ICON = lineIcon('<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/>');
Sizes.STOP_ICON = lineIcon('<rect x="7" y="7" width="10" height="10" rx="1.5"/>');

Sizes.lastJob = 0;
Sizes.job = 0; // the number of the running job (0: none). WHY: an event of an old job is not shown
Sizes.measured = new Map(); // path -> bytes: a measured folder keeps its size when its rows are made again
Sizes.button = null;

// SMART BUTTON: "Sizes", "Stop" while Rust measures (in the top bar)
Sizes.createButton = function () {
    Sizes.button = SmartButton({ labelText: "Sizes", iconFile: Sizes.ICON, onClick: Sizes.onClick });
};

// The events of Rust: listened to once, when the page starts
Sizes.listen = function () {
    Backend.listen("measure-progress", Sizes.showProgress);
    Backend.listen("measure-folder", Sizes.showFolderSize);
    Backend.listen("measure-done", Sizes.showDone);
};

Sizes.onClick = function () {
    if (Sizes.job) {
        Backend.stopMeasure();
        return;
    }
    Sizes.start();
};

Sizes.start = function () {
    if (!currentFolder) return;
    Sizes.lastJob++;
    Sizes.job = Sizes.lastJob;
    Sizes.showRunning(1);
    lblSpeed.plainText = "Rust is measuring the folders...";
    Backend.measureFolder(currentFolder.path, Sizes.job).catch(showError);
};

// A new folder is opened: the measure of the old one stops (its sizes are not for these rows)
Sizes.stop = function () {
    if (!Sizes.job) return;
    Sizes.job = 0;
    Sizes.showRunning(0);
    Backend.stopMeasure();
};

// The size of a folder row: measured before, or not yet (NO_SIZE)
Sizes.sizeOf = function (path) {
    return Sizes.measured.has(path) ? Sizes.measured.get(path) : NO_SIZE;
};

// *** THE EVENTS OF RUST:

// { job, files, bytes }: the files counted so far
Sizes.showProgress = function (progress) {
    if (progress.job != Sizes.job) return;
    lblSpeed.plainText = "Measuring: " + countText(progress.files, "file") + ", " + formatSize(progress.bytes);
};

// { job, path, files, bytes }: a folder inside is measured
Sizes.showFolderSize = function (folderSize) {
    if (folderSize.job != Sizes.job) return;
    Sizes.measured.set(folderSize.path, folderSize.bytes);
    setRowSize(folderSize.path, folderSize.bytes);
};

// { job, files, bytes, millis, stopped }: the end
Sizes.showDone = function (done) {
    if (done.job != Sizes.job) return;
    Sizes.job = 0;
    Sizes.showRunning(0);
    const total = formatSize(done.bytes) + " in " + countText(done.files, "file") + " (" + formatMillis(done.millis) + ")";
    const measuredBy = Backend.isInApp() ? "Measured by Rust: " : "Measured (sample data): ";
    lblSpeed.plainText = (done.stopped ? "Stopped: " : measuredBy) + total;
};

Sizes.showRunning = function (isRunning) {
    Sizes.button.setLabelText(isRunning ? "Stop" : "Sizes");
    Sizes.button.setIcon(isRunning ? Sizes.STOP_ICON : Sizes.ICON);
    Sizes.button.setTone(isRunning ? "orange" : "");
};
