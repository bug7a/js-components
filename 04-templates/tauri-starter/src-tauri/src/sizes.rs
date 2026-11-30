// Bismillah
//
// sizes.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// THE SECOND EXAMPLE: a long job in Rust that tells the page how it goes, with events.
// The page starts it (ui/sizes.js):
//   window.__TAURI__.core.invoke("measure_folder", { path: "/Users/me", job: 1 })
// and listens to its events (job: the number the page gave, so it knows the events of its last job):
//   "measure-progress"  { job, files, bytes }                   at most every PROGRESS_INTERVAL
//   "measure-folder"    { job, path, files, bytes }             a folder inside is measured (its row shows its size)
//   "measure-done"      { job, files, bytes, millis, stopped }  the end
// invoke("stop_measure") stops it.
//
// Started Date: November 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State};

// WHY: a big folder has a million files; an event for each would flood the page
const PROGRESS_INTERVAL: Duration = Duration::from_millis(100);

/// The running job: kept by Tauri (.manage() in main.rs), every command can read it
#[derive(Default)]
pub struct Measure {
    stop_flag: Mutex<Option<Arc<AtomicBool>>>, // the stop flag of the running job
}

/// The files and the bytes counted
#[derive(Clone, Copy, Default)]
struct Total {
    files: u64,
    bytes: u64,
}

#[derive(Clone, Serialize)]
struct Progress {
    job: u32,
    files: u64,
    bytes: u64,
}

#[derive(Clone, Serialize)]
struct FolderSize {
    job: u32,
    path: String,
    files: u64,
    bytes: u64,
}

#[derive(Clone, Serialize)]
struct Done {
    job: u32,
    files: u64,
    bytes: u64,
    millis: f64,
    stopped: bool,
}

/// Starts to measure a folder and answers at once: the work goes on in a thread.
/// One job at a time: a job that is still running is stopped.
// WHY the page gives the job number: an event of a small folder can come before the answer of this command
#[tauri::command]
pub fn measure_folder(app: AppHandle, measure: State<Measure>, path: String, job: u32) {
    let stop = Arc::new(AtomicBool::new(false));

    let old_stop = measure.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }

    std::thread::spawn(move || run_job(&app, job, &PathBuf::from(path), &stop));
}

/// Stops the running job. Its "measure-done" event comes with stopped: true.
#[tauri::command]
pub fn stop_measure(measure: State<Measure>) {
    if let Some(stop) = measure.stop_flag.lock().unwrap().as_ref() {
        stop.store(true, Ordering::SeqCst);
    }
}

fn run_job(app: &AppHandle, job: u32, folder: &Path, stop: &AtomicBool) {
    let started = Instant::now();
    let mut total = Total::default();
    let mut last_progress = Instant::now();
    // WHY let _ =: an event can only fail when the window is closing; the job has nothing to do then
    let mut report = |total: &Total| {
        if last_progress.elapsed() < PROGRESS_INTERVAL {
            return;
        }
        last_progress = Instant::now();
        let progress = Progress {
            job,
            files: total.files,
            bytes: total.bytes,
        };
        let _ = app.emit("measure-progress", progress);
    };

    // WHY one by one: the page shows the size of every folder inside as soon as it is known
    for item in fs::read_dir(folder).into_iter().flatten().flatten() {
        if stop.load(Ordering::Relaxed) {
            break;
        }
        let Ok(kind) = item.file_type() else { continue };
        if !kind.is_dir() {
            add_file(&item, &mut total);
            continue;
        }
        let before = total;
        add_folder(&item.path(), &mut total, stop, &mut report);
        if stop.load(Ordering::Relaxed) {
            break;
        }
        let folder_size = FolderSize {
            job,
            path: item.path().display().to_string(),
            files: total.files - before.files,
            bytes: total.bytes - before.bytes,
        };
        let _ = app.emit("measure-folder", folder_size);
    }

    let done = Done {
        job,
        files: total.files,
        bytes: total.bytes,
        millis: started.elapsed().as_secs_f64() * 1000.0,
        stopped: stop.load(Ordering::Relaxed),
    };
    let _ = app.emit("measure-done", done);
}

/// Adds the files of a folder and of every folder in it. A link is counted as a file, not followed.
/// A folder that can not be read is skipped (Ex: no permission).
fn add_folder(
    folder: &Path,
    total: &mut Total,
    stop: &AtomicBool,
    report: &mut impl FnMut(&Total),
) {
    let mut folders = vec![folder.to_path_buf()];
    while let Some(next) = folders.pop() {
        if stop.load(Ordering::Relaxed) {
            return;
        }
        let Ok(items) = fs::read_dir(&next) else {
            continue;
        };
        for item in items.flatten() {
            match item.file_type() {
                Ok(kind) if kind.is_dir() => folders.push(item.path()),
                Ok(_) => add_file(&item, total),
                Err(_) => {}
            }
        }
        report(total);
    }
}

fn add_file(item: &fs::DirEntry, total: &mut Total) {
    // WHY DirEntry::metadata: it does not follow a link, so a link is not counted twice
    if let Ok(metadata) = item.metadata() {
        total.files += 1;
        total.bytes += metadata.len();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_files_of_every_folder_inside() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-sizes-{}", std::process::id()));
        fs::create_dir_all(folder.join("a/b")).unwrap();
        fs::write(folder.join("one.txt"), "12345").unwrap();
        fs::write(folder.join("a/two.txt"), "123").unwrap();
        fs::write(folder.join("a/b/three.txt"), "12").unwrap();

        let mut total = Total::default();
        let mut reports = 0;
        add_folder(&folder, &mut total, &AtomicBool::new(false), &mut |_| {
            reports += 1
        });
        assert_eq!(total.files, 3);
        assert_eq!(total.bytes, 10);
        assert_eq!(reports, 3); // one for each folder

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_stopped_job_counts_nothing_more() {
        let mut total = Total::default();
        add_folder(
            Path::new("/"),
            &mut total,
            &AtomicBool::new(true),
            &mut |_| {},
        );
        assert_eq!(total.files, 0);
    }
}
