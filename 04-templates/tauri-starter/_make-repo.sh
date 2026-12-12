#!/bin/bash
# Bismillah
#
# _make-repo.sh - Tauri Starter v0.1 (OzdenUI for Tauri)
# Makes the content of the GitHub repository ozdenui-tauri-template from this folder, in a local clone of it. It
# commits and pushes only with --push. This folder keeps what stays private: plan.md, the notes, CLAUDE.md (the
# repository gets a CLAUDE.md of one line: @AGENTS.md).
#
# USAGE:
#   ./_make-repo.sh                   Writes into ~/Documents/GitHub/ozdenui-tauri-template (a clone of that repository).
#   ./_make-repo.sh ~/some/folder     Writes into the given folder (a clone, a folder written before, or a new one).
#   ./_make-repo.sh --list            Only shows what would change. Nothing is written.
#   ./_make-repo.sh --with-site       Also makes the site of webpage-tauri in docs/ (GitHub Pages from /docs) and its
#                                     llms.txt (from AGENTS.md): it needs node.
#   ./_make-repo.sh --with-site --push  Then commits the changes in the clone and pushes them. The message is the
#                                     subject of the last commit of this folder in js-components (commit the source
#                                     first); --message "text" gives another one.
#
# Started Date: November 2026
# Webpage: https://bug7a.github.io/ozdenui-tauri-template/
#
# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
# Licensed under the Apache License, Version 2.0
# SPDX-License-Identifier: Apache-2.0

set -euo pipefail
CALLER_FOLDER="$(pwd)"
cd "$(dirname "$0")" || exit 1

REPOSITORY_NAME="ozdenui-tauri-template"
TARGET="$HOME/Documents/GitHub/$REPOSITORY_NAME"
GITHUB_URL="https://github.com/bug7a/$REPOSITORY_NAME"
SITE_URL="https://bug7a.github.io/$REPOSITORY_NAME/"
JS_COMPONENTS="../.."
SITE_FOLDER="__projects/basicjs-everywhere/webpage-tauri"
IS_LIST=0
WITH_SITE=0
IS_DEFAULT_TARGET=1
IS_PUSH=0
MESSAGE=""
IS_MESSAGE_NEXT=0

for argument in "$@"; do
    if [ "$IS_MESSAGE_NEXT" = "1" ]; then
        MESSAGE="$argument"
        IS_MESSAGE_NEXT=0
        continue
    fi
    case "$argument" in
        --list) IS_LIST=1 ;;
        --with-site) WITH_SITE=1 ;;
        --push) IS_PUSH=1 ;;
        --message) IS_MESSAGE_NEXT=1 ;;
        -*) echo "Unknown option: $argument" >&2; exit 1 ;;
        *) TARGET="$argument"; IS_DEFAULT_TARGET=0 ;;
    esac
done

if [ "$IS_PUSH" = "1" ] && [ "$IS_LIST" = "1" ]; then
    echo "--push and --list do not go together." >&2
    exit 1
fi

# WHY: a relative path is read from the folder of the caller, not from this one
case "$TARGET" in
    /*) ;;
    *) TARGET="$CALLER_FOLDER/$TARGET" ;;
esac
case "$TARGET/" in
    "$(pwd)/"*) echo "The target is inside this folder: $TARGET" >&2; exit 1 ;;
esac

# WHY: --delete below clears the folder: the default one must be the clone of the repository, and a folder given by
#      hand a clone, a folder this script wrote before or a new one (a mistyped path, Ex: ~/Documents, would lose
#      everything in it).
if [ "$IS_DEFAULT_TARGET" = "1" ]; then
    if [ ! -d "$TARGET/.git" ]; then
        echo "Not a git clone: $TARGET" >&2
        echo "Make the repository $REPOSITORY_NAME first (GitHub Desktop: File > New repository, its folder under" >&2
        echo "Documents/GitHub), or give a new folder: ./_make-repo.sh ~/some/new-folder" >&2
        exit 1
    fi
elif [ -e "$TARGET" ] && [ ! -d "$TARGET/.git" ] && [ ! -f "$TARGET/src-tauri/tauri.conf.json" ] \
    && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
    echo "Not a clone of $REPOSITORY_NAME and not empty: $TARGET (its files would be deleted)." >&2
    echo "Give a clone or a new folder." >&2
    exit 1
fi

if [ "$IS_LIST" = "1" ] && [ ! -d "$TARGET" ]; then
    echo "$TARGET does not exist yet: every file would be new."
fi

RSYNC_OPTIONS="-a --delete"
[ "$IS_LIST" = "1" ] && RSYNC_OPTIONS="-ani --delete"
[ "$IS_LIST" = "0" ] && mkdir -p "$TARGET"

# WHY --exclude /docs and /CLAUDE.md: they are written below; WHY .git: the history of the clone stays.
# shellcheck disable=SC2086
rsync $RSYNC_OPTIONS \
    --exclude ".git" --exclude "/docs" --exclude ".DS_Store" --exclude "Thumbs.db" \
    --exclude "/plan.md" --exclude "/_notes*.md" --exclude "/hata-rapor*.md" --exclude "/_make-repo.sh" --exclude "/_check-release.py" \
    --exclude "/CLAUDE.md" --exclude "/src-tauri/target" --exclude "/src-tauri/gen" \
    ./ "$TARGET/"

[ "$IS_LIST" = "1" ] && exit 0

# Claude Code reads CLAUDE.md, the other tools AGENTS.md: one text for both
echo "@AGENTS.md" > "$TARGET/CLAUDE.md"

if [ "$WITH_SITE" = "1" ]; then
    (cd "$JS_COMPONENTS" && ./_make-standalone.sh "$SITE_FOLDER" --out "$TARGET/docs" --no-api)
    # The values of the publishing day: the address of the site (the main page) and of GitHub (the handbook page)
    sed -i.bak -e "s#siteURL: \"\"#siteURL: \"$SITE_URL\"#" "$TARGET/docs/js/config.js"
    sed -i.bak \
        -e "s#githubURL: \"\"#githubURL: \"$GITHUB_URL\"#" \
        -e "s#siteURL: \"\"#siteURL: \"${SITE_URL}handbook/\"#" \
        "$TARGET/docs/handbook/js/config.js"
    rm -f "$TARGET/docs/js/config.js.bak" "$TARGET/docs/handbook/js/config.js.bak"
    # WHY: GitHub Pages runs Jekyll, which turns a Markdown file into a page; the handbook page reads the .md files
    #      themselves with fetch. .nojekyll publishes the folder as it is.
    touch "$TARGET/docs/.nojekyll"
    rm -rf "$TARGET/docs/tools" "$TARGET/docs/plan.md"
    # llms.txt of the site: what an AI assistant with no access to the files reads. It is made from AGENTS.md, so
    # the two never differ.
    {
        echo "# OzdenUI for Tauri (Tauri Starter)"
        echo
        echo "> A desktop app template: Tauri 2, a page written with basic.js in plain JavaScript (no npm, no build step for the page) and a Rust side. Start: $GITHUB_URL/generate or npm create basicjs@latest my-app -- --template tauri."
        echo
        echo "- [The handbook, chapter by chapter (Markdown)](${SITE_URL}handbook/english/README.md)"
        echo "- [The README](${GITHUB_URL}/blob/main/README.md)"
        echo "- [The code of the template](${GITHUB_URL})"
        echo
        sed -e '1s/^# /## /' -e '2,$s/^## /### /' AGENTS.md
    } > "$TARGET/docs/llms.txt"
fi

if [ "$IS_PUSH" = "0" ]; then
    echo "Written: $TARGET. Nothing is committed (--push commits and pushes)."
    exit 0
fi

if [ ! -d "$TARGET/.git" ]; then
    echo "Written: $TARGET, but it is not a git clone: nothing is pushed." >&2
    exit 1
fi
if [ -z "$MESSAGE" ]; then
    MESSAGE="$(git log -1 --format=%s -- . 2>/dev/null || true)"
fi
if [ -z "$MESSAGE" ]; then
    echo "Written: $TARGET. No message for the commit: give --message \"text\"." >&2
    exit 1
fi
git -C "$TARGET" add -A
if git -C "$TARGET" diff --cached --quiet; then
    echo "Written: $TARGET. Nothing changed: nothing to push."
    exit 0
fi
git -C "$TARGET" commit -q -m "$MESSAGE"
git -C "$TARGET" push -q
echo "Written, committed and pushed: $TARGET ($(git -C "$TARGET" log -1 --format='%h %s'))"
