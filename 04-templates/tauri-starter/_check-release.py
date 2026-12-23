# Bismillah
#
# _check-release.py - Tauri Starter v0.1 (OzdenUI for Tauri)
# Everything that must be true before a release, in one run: the header of every code file, the files named by the
# documents are there, the two languages of the handbook have the same chapters, the versions agree, then the Rust
# checks (cargo fmt, clippy, cargo test, the window check). The exit code is 0 when nothing failed.
#
# USAGE:
#   python3 _check-release.py            all of it (the window check opens the real window for a few seconds)
#   python3 _check-release.py --quick    without the Rust checks
#
# Started Date: November 2026
# Webpage: https://bug7a.github.io/ozdenui-tauri-template/
#
# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
# Licensed under the Apache License, Version 2.0
# SPDX-License-Identifier: Apache-2.0

import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = ROOT.parent.parent / "__projects" / "basicjs-everywhere" / "webpage-tauri"
HEADER_NAME = "Tauri Starter v0.1 (OzdenUI for Tauri)"
LICENSE_LINES = [
    "Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)",
    "Licensed under the Apache License, Version 2.0",
    "SPDX-License-Identifier: Apache-2.0",
]
HEADER_LINES = 40  # the header is in the first lines of a file
CODE_FOLDERS = ["ui", "src-tauri/src", "src-tauri/tests", "src-tauri/examples", "checks", ".github/workflows"]
CODE_EXTENSIONS = {".js", ".rs", ".yml", ".sh", ".py"}
# WHY: copies made by _make-standalone.sh keep the headers of their sources
COPIED_FOLDERS = {"ui/basic", "ui/comp"}
DOCUMENTS = ["README.md", "AGENTS.md"]
# A path of the template in backticks: `ui/backend.js`, `src-tauri/src/files.rs`
PATH_PATTERN = re.compile(r"`((?:ui|src-tauri|checks|handbook|images|\.github)/[A-Za-z0-9_./-]+)`")
MAX_LINE = 120

failures = []


def fail(text):
    failures.append(text)
    print("FAIL " + text)


def relative(path):
    return path.relative_to(ROOT).as_posix()


def code_files():
    files = [ROOT / "src-tauri" / "build.rs", ROOT / "_make-repo.sh", ROOT / "_check-release.py"]
    for folder in CODE_FOLDERS:
        for path in sorted((ROOT / folder).rglob("*")):
            is_copy = any(relative(path).startswith(copied + "/") for copied in COPIED_FOLDERS)
            if path.is_file() and path.suffix in CODE_EXTENSIONS and not is_copy:
                files.append(path)
    return files


def check_headers():
    for path in code_files():
        lines = path.read_text(encoding="utf-8").splitlines()[:HEADER_LINES]
        head = "\n".join(lines)
        # WHY the first lines: a script starts with #!/bin/bash, then Bismillah
        if not any("Bismillah" in line for line in lines[:2]):
            fail(f"{relative(path)}: Bismillah is not on its first line")
        if f"{path.name} - {HEADER_NAME}" not in head:
            fail(f"{relative(path)}: its header does not say \"{path.name} - {HEADER_NAME}\"")
        for line in LICENSE_LINES:
            if line not in head:
                fail(f"{relative(path)}: the license block has no \"{line}\"")


def markdown_files():
    files = [ROOT / name for name in DOCUMENTS]
    files += sorted((ROOT / "handbook").rglob("*.md"))
    return files


def check_documents():
    for path in markdown_files():
        text = path.read_text(encoding="utf-8")
        for number, line in enumerate(text.splitlines(), 1):
            # WHY not these: a row of a table, a command, a badge, the address or the text of a picture can not be cut
            can_be_cut = not line.startswith(("|", "[![")) and "sudo apt" not in line and "alt=" not in line and "src=" not in line
            if len(line) > MAX_LINE and can_be_cut:
                fail(f"{relative(path)}:{number}: a line of {len(line)} characters (at most {MAX_LINE})")
        for named in PATH_PATTERN.findall(text):
            # WHY src-tauri/target/: the build output of cargo, never in git (there only after a build)
            if "*" in named or "<" in named or named.endswith("...") or named.startswith("src-tauri/target"):
                continue
            if not (ROOT / named).exists() and not (ROOT / named.rstrip("/")).exists():
                fail(f"{relative(path)}: names `{named}`, which is not in the template")
        if "python" in text.lower():
            fail(f"{relative(path)}: names Python (the documents speak only of Rust and JavaScript)")


def check_handbook_languages():
    english = {path.name for path in (ROOT / "handbook").glob("*.md")}
    turkish = {path.name for path in (ROOT / "handbook" / "turkce").glob("*.md")}
    if not english:
        fail("handbook/ has no chapter")
    for name in sorted(english - turkish):
        fail(f"handbook/turkce/{name} is missing")
    for name in sorted(turkish - english):
        fail(f"handbook/{name} is missing (it is in turkce/)")


def version_of_cargo():
    text = (ROOT / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")
    return re.search(r'^version = "([^"]+)"', text, re.MULTILINE).group(1)


def check_versions():
    version = version_of_cargo()
    short_version = ".".join(version.split(".")[:2])
    if f"v{short_version} " not in HEADER_NAME + " ":
        fail(f"the headers say {HEADER_NAME}, the version of Cargo.toml is {version}")
    site_configs = [SITE / "js" / "config.js", SITE / "handbook" / "js" / "config.js"]
    for config in site_configs:
        if not config.exists():
            print(f"     (not checked: {config} is not there)")
            continue
        if f'version: "{version}"' not in config.read_text(encoding="utf-8"):
            fail(f"{config.relative_to(SITE.parent)}: its version is not {version}")


def run(command, folder, text):
    print(f"     {text}: {' '.join(command)}")
    result = subprocess.run(command, cwd=folder, capture_output=True, text=True)
    if result.returncode != 0:
        print(result.stdout[-3000:] + result.stderr[-3000:])
        fail(f"{text} (exit code {result.returncode})")
    return result


def check_rust():
    folder = ROOT / "src-tauri"
    cargo = os.path.expanduser("~/.cargo/bin/cargo")
    if not os.path.exists(cargo):
        cargo = "cargo"
    run([cargo, "fmt", "--check"], folder, "the format")
    run([cargo, "clippy", "--all-targets", "--features", "window-check", "--", "-D", "warnings"], folder, "clippy")
    tests = run([cargo, "test"], folder, "the tests")
    passed = sum(int(count) for count in re.findall(r"test result: ok\. (\d+) passed", tests.stdout))
    print(f"     {passed} tests passed")
    print("     The window check opens the real window for a few seconds.")
    check = run([cargo, "run", "--features", "window-check"], folder, "the window check")
    if "WINDOW CHECK: ALL PASS" not in check.stdout:
        fail("the window check did not say ALL PASS")
    else:
        print("     " + str(check.stdout.count("\nPASS ") + check.stdout.startswith("PASS ")) + " window check steps")


def main():
    is_quick = "--quick" in sys.argv
    check_headers()
    check_documents()
    check_handbook_languages()
    check_versions()
    if not is_quick:
        check_rust()
    if failures:
        print(f"RELEASE CHECK: {len(failures)} FAILED")
        return 1
    print("RELEASE CHECK: ALL PASS" + (" (without Rust: --quick)" if is_quick else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
