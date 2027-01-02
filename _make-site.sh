#!/bin/bash
# Bismillah
#
# Makes the catalog site (https://bug7a.github.io/js-components/) from this repository.
# v26.12 - Bugra Ozden
#
# The site is the branch gh-pages of the clone of js-components: only the files the catalog uses (index.htm,
# index/, the samples and the files they load), as this repository has them in its last commit (HEAD: a file
# changed and not committed does not go). This script writes them into the clone:
#   - every file the site has is written again from HEAD;
#   - a file the catalog or a page of the site loads and the site does not have yet is added (a new sample, a new
#     component, a picture), also the files those load;
#   - a file of the site that is not in this repository any more (a renamed sample) is deleted;
#   - sitemap.xml (only in the site) gets today in its <lastmod> when something changed.
# It never commits or pushes. After it: look at the changes, commit them in the clone with the commit of this
# repository in the message ("from js-components <commit>"), push gh-pages, then tell the search engines:
#   python3 _ai-tools/indexnow-ping.py --since <today>
#
# USAGE:
#   ./_make-site.sh                 Writes into the default clone (TARGET below).
#   ./_make-site.sh ~/some/clone    Writes into the given clone.
#   ./_make-site.sh --list          Only shows what would change. Nothing is written.
#
# It needs git and python3.

set -euo pipefail
cd "$(dirname "$0")" || exit 1   # the repo root

# *** SETTINGS:

TARGET="$HOME/Documents/GitHub/js-components"
BRANCH="gh-pages"
REPOSITORY_NAME="js-components"
SITE_ONLY="sitemap.xml"   # files of the site that are not made here (kept as they are)
CATALOG_FILES="index.htm index/catalog.js index/config.js index/home.js index/detail.js index/site.js"   # where the catalog names its pages

# *** PRIVATE FUNCTIONS:

fail() {
    echo "$1" >&2
    exit 1
}

# WHY: files are written and deleted there: it must be the clone of the site, on its branch, with nothing of
# another job in it.
checkTarget() {
    [ -d "$TARGET/.git" ] || fail "Not a git clone: $TARGET"
    local remote branch
    remote="$(git -C "$TARGET" remote get-url origin 2>/dev/null || true)"
    case "$remote" in
        *"/$REPOSITORY_NAME"|*"/$REPOSITORY_NAME.git") ;;
        *) fail "This clone is not $REPOSITORY_NAME: $remote" ;;
    esac
    branch="$(git -C "$TARGET" rev-parse --abbrev-ref HEAD)"
    [ "$branch" = "$BRANCH" ] || fail "The clone is on $branch, not $BRANCH: git -C \"$TARGET\" checkout $BRANCH"
    [ -z "$(git -C "$TARGET" status --porcelain)" ] || fail "The clone has changes that are not committed: $TARGET"
}

# *** MAIN:

isListOnly=0
for arg in "$@"; do
    case "$arg" in
        --list) isListOnly=1 ;;
        -h|--help) sed -n '3,24p' "$0"; exit 0 ;;
        -*) fail "Unknown option: $arg" ;;
        *) TARGET="$arg" ;;
    esac
done

checkTarget

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# The files of the site: what it has now, and what the catalog and its pages load (followed file by file).
python3 -I - "$TARGET" "$WORK" "$SITE_ONLY" $CATALOG_FILES <<'PYTHON'
import os, re, subprocess, sys

target, work, site_only = sys.argv[1], sys.argv[2], sys.argv[3].split()
catalog_files = sys.argv[4:]

def git_files(folder, *args):
    out = subprocess.check_output(["git", "-C", folder, *args, "-z"])
    return set(name for name in out.decode("utf-8").split("\0") if name)

repo_files = git_files(".", "ls-tree", "-r", "--name-only", "HEAD")
site_files = git_files(target, "ls-files") - set(site_only)

# A path in quotes ("../comp/x.js", 'assets/a.png') or after src= / href=.
REF = re.compile(r'''(?:src|href)\s*=\s*["']([^"'#?]+)["']|["']((?:\.\.?/)?[\w./-]+\.(?:js|css|png|jpg|jpeg|svg|webp|gif|json|htm|html|woff2|ttf|mp3|mp4|wav|txt|csv))["']''')
TEXT_FILES = (".htm", ".html", ".js", ".css")

def refs_of(name):
    with open(name, encoding="utf-8", errors="ignore") as f:
        text = f.read()
    for match in REF.finditer(text):
        ref = match.group(1) or match.group(2)
        if "://" in ref or ref.startswith(("data:", "mailto:", "javascript:", "/")):
            continue
        # WHY: the catalog names its pages from the root ("02-comp-examples/x.htm"); a page from its own folder.
        for base in (os.path.dirname(name), ""):
            path = os.path.normpath(os.path.join(base, ref))
            if path in repo_files:
                yield path

wanted = set(name for name in site_files if name in repo_files) | set(catalog_files)
todo = list(wanted)
while todo:
    name = todo.pop()
    if not name.endswith(TEXT_FILES) or not os.path.exists(name):
        continue
    for path in refs_of(name):
        if path not in wanted:
            wanted.add(path)
            todo.append(path)

def write_list(file_name, names):
    with open(os.path.join(work, file_name), "w", encoding="utf-8") as f:
        f.write("".join(name + "\0" for name in sorted(names)))

# The blobs of HEAD and of the clone (it has no changes: its index is its files)
def blobs(folder, *args):
    out = subprocess.check_output(["git", "-C", folder, *args, "-z"]).decode("utf-8")
    result = {}
    for line in filter(None, out.split("\0")):
        info, name = line.split("\t", 1)
        result[name] = info.split()[-1] if args[0] == "ls-tree" else info.split()[1]
    return result

repo_blobs = blobs(".", "ls-tree", "-r", "HEAD")
site_blobs = blobs(target, "ls-files", "-s")

write_list("copy", wanted)
write_list("changed", [name for name in wanted & site_files if repo_blobs.get(name) != site_blobs.get(name)])
write_list("added", wanted - site_files)
write_list("removed", site_files - repo_files)
PYTHON

printList() {
    local title="$1" file="$2"
    [ -s "$file" ] || return 0
    echo "$title:"
    tr '\0' '\n' < "$file" | sed 's/^/  /'
}

printList "Changed" "$WORK/changed"
printList "New in the site" "$WORK/added"
printList "Deleted from the site (not in this repository any more)" "$WORK/removed"

if [ "$isListOnly" = 1 ]; then
    echo "(--list: nothing is written)"
    exit 0
fi

# Write the files of HEAD into the clone. WHY tar: git archive keeps the names with spaces as they are.
tr '\0' '\n' < "$WORK/copy" | tr '\n' '\0' | xargs -0 git archive HEAD -o "$WORK/site.tar" --
tar -xf "$WORK/site.tar" -C "$TARGET"
if [ -s "$WORK/removed" ]; then
    (cd "$TARGET" && xargs -0 git rm -q -- < "$WORK/removed")
fi

if [ -z "$(git -C "$TARGET" status --porcelain)" ]; then
    echo "The site is the same as HEAD: nothing changed."
    exit 0
fi

# sitemap.xml: the day of the change
today="$(date +%Y-%m-%d)"
if [ -f "$TARGET/sitemap.xml" ]; then
    python3 -I - "$TARGET/sitemap.xml" "$today" <<'PYTHON'
import re, sys
path, today = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as f:
    text = f.read()
with open(path, "w", encoding="utf-8") as f:
    f.write(re.sub(r"<lastmod>[^<]*</lastmod>", "<lastmod>" + today + "</lastmod>", text))
PYTHON
fi

count="$(git -C "$TARGET" status --porcelain | wc -l | tr -d ' ')"
commit="$(git rev-parse --short HEAD)"
echo "$count files changed in $TARGET (from js-components $commit)."
echo "Next: commit there (\"Catalog: ... (from js-components $commit)\"), git push origin $BRANCH,"
echo "      then python3 _ai-tools/indexnow-ping.py --since $today"
