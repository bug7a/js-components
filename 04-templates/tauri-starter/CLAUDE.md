# CLAUDE.md: Tauri Starter (`ozdenui-tauri-template`)

The rules and the commands of this folder. Why a decision was made, with its date, is in `plan.md` (Turkish, the
newest entries at the end). The rules of the js-components repository (`../../CLAUDE.md`) and of Bugra hold here too.
This file is private: `_make-repo.sh` writes a one-line `CLAUDE.md` (`@AGENTS.md`) into the public repository.

## What this is

- **Tauri Starter** v0.1.0: a desktop app template, Tauri 2 with a basic.js page (`ui/`, no npm) and a Rust side
  (`src-tauri/`). Three examples, the three patterns: a command (`files.rs`), events (`sizes.rs`), a plugin
  (`tauri-plugin-dialog`, `Backend.chooseFolder`).
- The public repository `bug7a/ozdenui-tauri-template` (a GitHub template repository), its site and the handbook page
  on GitHub Pages (`https://bug7a.github.io/ozdenui-tauri-template/`), and the npm template
  `npm create basicjs@latest my-app -- --template tauri`. A new release of any of them is asked of Bugra first.
- Public since 2026-11-30: `bug7a/ozdenui-tauri-template` is made by `_make-repo.sh`; the source is this folder, in the
  js-components repository (its `src-tauri/target/` stays out of git).
- Its site and the web page of the handbook are in `../../__projects/basicjs-everywhere/webpage-tauri/`.

## Names

- "OzdenUI for Tauri" is the site and the project; "Tauri Starter" is the app of the template.
- "A community template: not an official project of Tauri" stays in the README and the footer of the site.
- No other back-side language than Rust is mentioned in the documents or on the site.

## Layout

- `ui/`: `index.html`, `backend.js` (the only file that calls Rust; sample answers for a browser), `app.js`,
  `sizes.js`, `theme.js` (the light and the dark look), the copies `basic/` and `comp/components.min.js` (`comp/_sources.txt`).
- `src-tauri/`: `src/main.rs`, `files.rs`, `sizes.rs`, `theme.rs` (opens the window in the color of the page),
  `check.rs` (the window check), `tests/project.rs`, `examples/make-icons.rs`, `app-icon.svg` (edge to edge),
  `tauri.conf.json`, `capabilities/default.json`, `icons/`.
- `checks/window-check.js`, `.github/workflows/` (`tests.yml`, `build.yml`, `try-deb.yml`), `handbook/` (English,
  `turkce/`), `images/app.png` (the picture of the README), `README.md`, `AGENTS.md` (the rules for the AI assistant of
  a user), `LICENSE`, `NOTICE`.
- Private: `plan.md`, this file, `_make-repo.sh`, `_check-release.py`, `_notes*.md`, `hata-rapor*.md` (reports of faults).

## Commands

```sh
cd src-tauri && cargo test                                  # 16 tests on macOS and Linux, 15 on Windows
cd src-tauri && cargo run --features window-check           # the real window: 26 PASS lines on macOS, 23 on Windows
cd src-tauri && cargo fmt --check && cargo clippy --all-targets --features window-check -- -D warnings
cd src-tauri && cargo run --example make-icons               # the files of icons/ from app-icon.svg
python3 _check-release.py                                   # all of it before a release (--quick: no Rust)
./_make-repo.sh --list                                      # what the public repository would get
./_make-repo.sh --with-site                                 # the repository and the site (docs/) in the clone
./_make-repo.sh --with-site --push                          # then commit + push in the clone (the message: the last commit here)
./_make-standalone.sh 04-templates/tauri-starter/ui --in-place   # (repository root) basic/ and comp/ again
```

A component into `components.min.js`: its line in `ui/index.html` under the one of `components.min.js`
(`<script src="../../../comp/tooltip.js" ...>`), then `_make-standalone.sh ... --in-place`; out of it: its line in
`ui/comp/_sources.txt` deleted, then the same command. Run it before the app: Tauri serves only `ui/`.

The site, from `../../__projects/basicjs-everywhere/webpage-tauri/`: `tools/update-handbook.sh` (the chapters of the
handbook page, after a change here), `tools/make-images.sh` (its pictures, from the real window on macOS).

Windows: `ssh winpc` (the rules of `bugra-rules.md`); a real window through `../../_ai-tools/winpc-window.sh`. Linux is
tried only by the workflows of the public repository.

## Rules

- Every code file starts with `Bismillah`, then `name - Tauri Starter v0.1 (OzdenUI for Tauri)`, and ends its header
  with the license block (`_check-release.py` checks it).
- A change of the handbook: both languages, then `tools/update-handbook.sh` of the site.
- A change of a pattern, of a rule of the page or of a command: `AGENTS.md` (short: about 150 lines), the README, the
  handbook and the site, in the same job.
- A new feature of the page gets a step in `checks/window-check.js`; a new command, its test in `src/`.
- A window check opens in front of the user: say so in a line before it runs. Never run `cargo tauri dev` for a check
  (it stays open).
- Numbers in the documents carry their date and computer; a new measure changes the README, the handbook and the
  site (`js/config.js`, FACTS) together.
