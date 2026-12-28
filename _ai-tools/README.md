# _ai-tools: the helper scripts of the AI sessions

The scripts that make the work of an AI session in this repository easier, whatever the tool (Claude Code reads
`CLAUDE.md`; Codex, Cursor, GitHub Copilot... read `AGENTS.md`, which sends them to `CLAUDE.md` and here): they are for
the sessions, not for the pages of the kit. A tool that people use too goes into the repository (`test/`, the root). In
git since 2026-11-08, so a session has them wherever the repository is (another computer, a session in the cloud).

- **Small:** only scripts and this README. What a script makes (a version of a file, a picture, a log) goes into the
  scratchpad of the session (a temporary folder outside the repository), never here; `.gitignore` of this folder keeps
  everything else out.
- **A script** has the house header (`# Bismillah`, its name and version, the license block) and its usage at the top.
- **Run from the root** of the repository.

| Script | What it does |
|---|---|
| `commit-files.sh` | A commit of the given files only, made in a temporary index: the sessions that work at the same time share one index, and a `git add` of one went into the commit of another. `file=version` commits a version of a file (HEAD with only my lines), `--delete` takes a file out, `--dry-run` shows the diff. A shared file (`CLAUDE.md`, `context/repo-map.md`, `_designs/readme.md` by lines; `index/catalog.js`, `test/behavior/*.js`, `test/behavior-test.htm`, `test/components-test.htm` by blocks) with more than one change is not committed whole: it lists the changes and stops (exit 2); `--mine <file>` when all are mine. `CLAUDE.md` ("Commit") says when. |
| `version-of.py` | The version of a file to commit with `./_ai-tools/commit-files.sh` (`file=version`): HEAD with only my changes of the folder's file (`--with "a text of my lines"` or `--lines A-B`). It lists every change as "mine" or "left" and checks that all the changes give the folder's file again. In a shared doc (`CLAUDE.md`, `context/repo-map.md`, `_designs/readme.md`) every changed line is a change of its own, also two side by side (`--by-line`: in any file); a block in which n lines became m stays one change. |
| `edit_text.py` | Text edits that never miss in silence: `replace(text, old, new, count)` and `replace_word(...)` stop when the count is not right; `load()` / `save()` keep the line ends (CRLF stays CRLF). A module for a python3 script. |
| `cut-sheet.py` | A sheet of pictures drawn by Codex (one call, several pictures on a transparent ground) cut into one picture each: found by their alpha (parts closer than `--join` px are one picture), named in reading order, each fitted into 441 px on a transparent 512 x 512 (as the pictures of `assets/`); `--preview` shows them on a light and on a dark ground; `--ground auto`: a sheet drawn on a flat magenta (Gemini draws no transparency) is made transparent first, its soft edges without a magenta rim. `--ground light`: a sheet on a white or near-white ground (a JPEG of another model) is made transparent, the closed gaps between stems and leaves too. It needs numpy, Pillow and scipy. |
| `wait-for-limit.py` | Waits without using Claude until the 5-hour limit that stopped the open Claude Code sessions of this computer is reset, lists them and ends; the session that started it in the background is woken by that and tells them to go on (`SendMessage`). `--skip` my own session, `--once` the state of every open session now, `--margin 1200` a spare copy. It keeps the Mac awake only while it waits for a reset. Python 3 alone. |
| `session-archive.py` | The old session records of Claude Code and Codex, moved to winpc and read there (`C:\bugra\oturum-arsivi`). To look at an old job: `search "word" ["other word"]` (the sessions that hold all the words), `list`, `show <id> --find "word"`, `restore <id>` (back in its place, for `claude --resume`; `--to <folder>`: the raw record, a long tool result is cut in the searched text). `archive` only lists what is older than 7 days; `archive --go` moves it (`--home .claude-is`: only the sessions of that folder; there are `.claude`, `.claude-is`, `.codex`), only when the user asks: a session is deleted here after its archive was opened and compared and the copy on winpc has the same sha256; open sessions and the memory folders stay. Python 3.14 or newer on the Mac. |
| `winpc-window.sh` | A real window of a program on winpc (the Windows computer of the user, `ssh winpc`): it runs the program in the session of the user through a scheduled task (over SSH there is no desktop) and brings back a picture of only its window and a log (its place, the middle of the screen, a window left behind). The program closes itself (`--exit-wait`: how long it may play, a window check: 120); `--until-drawn 30`: the picture waits until something is seen in the window (a page of WebView2 comes seconds after it, a picture at a fixed time was white now and then), and the log says how long it was empty; what it printed comes back; the task is removed. Several sessions may use it at once (each run has its own folder and task). Its PowerShell runs under `conhost --headless`, so no terminal window shows on the screen. The person may be at winpc, with a game on one monitor or a film on the other: it opens the window on the monitor nobody uses and leaves the keyboard where it is (the program gets `WINPC_SCREEN` and `WINPC_QUIET`; one that does not read them is moved there). When a full-screen program covers every monitor, it starts nothing and ends with exit code 3 (`--force`: opens it anyway). No picture when the window is gone or covered at that moment (the copy of the screen would show the windows of the person). Bash and ssh only. |
| `winpc-run.sh` | A PowerShell script run on winpc and what it printed brought back, with its exit code: a file (`check.ps1 args...`), `-` (the script from stdin: a quoted heredoc needs no escaping) or `-c 'one line'`. It is copied into the home folder there, run with `-File` and deleted. WHY: PowerShell written into an ssh command breaks on its quotes (`$_`, nested `"..."`), and a script sent into `powershell -Command -` loses the lines of its multi-line blocks without a word. The copy gets a UTF-8 BOM and the output comes as UTF-8 (a Turkish letter came out as "?"); the warning of ssh about its key exchange is left out. Bash and ssh only. |
| `figma-logo.py` | A logo exported from Figma as SVG made ready for the pages: the PNG drawing inside made 256 px with 256 colors (`--png`, `--colors`: about 25 KB a logo, not 270), `--crop` cuts its 535 x 310 frame to the drawing (a header), `--mark` gives the drawing alone in a square (a favicon). It measures the paths, the shapes and the seen pixels of the pictures, and stops on a `<text>` (export with "Outline text" on) or a transform. It needs numpy and Pillow. |
| `indexnow-ping.py` | Tells Bing, Yandex, Seznam and Naver (IndexNow) which pages of bug7a.github.io changed: the addresses of the live sitemaps listed in its `robots.txt`, `--since YYYY-MM-DD` by their `<lastmod>`, `--all`, `--only <site>` (only the addresses of one site, Ex: `ozden-db`), `--dry-run`; never `/claude/` (a private page). `--check` names a public GitHub Pages site of bug7a with no sitemap in that `robots.txt` (a search engine would not find it; the old ones are in `OLD_SITES_WITHOUT_SITEMAP`). Python 3 alone; `--check` needs `gh`. |

```bash
python3 _ai-tools/version-of.py test/behavior-test.htm --with "SmartTable: a click on a row" -o /tmp/x/behavior-test.htm
./_ai-tools/commit-files.sh -F message.txt comp/smart-table.js test/behavior-test.htm=/tmp/x/behavior-test.htm
```

```python
import sys; sys.path.insert(0, "_ai-tools")
from edit_text import load, save, replace
text = replace(load("comp/form.js"), "onSendClick: function(json) {},", "onSendClick: function(self, json) {},")
save("comp/form.js", text)
```

## In another repository

The scripts work in any git repository as they are (Apache 2.0, as the whole repository): copy this folder into its root
and run them from there (bash 3.2 or newer, python3). `commit-files.sh` and `version-of.py` are for a folder in which
more than one AI session works at the same time; `edit_text.py`, `cut-sheet.py` and `figma-logo.py` help in any project.
Only two scripts name files of this repository: the shared files in `SHARED_DOCS` and `sharedKind()` of
`commit-files.sh` and in `DOCS_BY_LINE` of `version-of.py`, and the hint about a test page at the end of
`commit-files.sh`. Put the shared files of the other repository there; a name it does not have changes nothing.
