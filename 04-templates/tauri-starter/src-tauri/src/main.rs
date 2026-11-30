// Bismillah
//
// main.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// A desktop app with a Rust side and a basic.js interface. The window shows ui/index.html; its code calls the
// commands of this program: files.rs (the page asks, Rust answers) and sizes.rs (a long job that sends events to
// the page). The folder dialog of the page comes from a plugin of Tauri (tauri-plugin-dialog).
//
// Started Date: November 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

// WHY: no console window next to the app on Windows (the release build)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "window-check")]
mod check;
mod files;
mod sizes;

fn main() {
    let builder = tauri::Builder::default()
        // A plugin of Tauri brings its own Rust code and its own JavaScript (window.__TAURI__.dialog in the page).
        // "cargo tauri add dialog" wrote this line, the line of Cargo.toml and "dialog:default" in capabilities/
        // (made narrower there: "dialog:allow-open", as the page only opens folders).
        .plugin(tauri_plugin_dialog::init())
        // The state of the jobs of sizes.rs: a command gets it as State<sizes::Measure>
        .manage(sizes::Measure::default())
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            files::list_folder,
            sizes::measure_folder,
            sizes::stop_measure
        ]);

    // cargo run --features window-check: the page is played in its real window, then the app closes (check.rs)
    #[cfg(feature = "window-check")]
    let builder = check::add_to(builder);

    builder
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
