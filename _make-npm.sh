#!/bin/bash

# Bismillah
#
# Makes the npm package create-basicjs in _dist/create-basicjs/ (2026-11-02, the user): _npm/create-basicjs/, the
# starter (./_make-starter.sh) and the mobile templates with their paths for the root of a project, and the desktop
# app of 04-templates/tauri-starter as a whole project of its own (its _make-repo.sh).
# It never publishes. To publish, raise the version in _npm/create-basicjs/package.json, run this, then (from this
# folder: bin/verify-package.js stops a publish from _npm/create-basicjs/):
#   cd _dist/create-basicjs && npm publish --access public

set -e

REPO="$(cd "$(dirname "$0")" && pwd)"
OUT="$REPO/_dist/create-basicjs"

rm -rf "$OUT"
mkdir -p "$OUT/payload"
cp -R "$REPO/_npm/create-basicjs/." "$OUT/"
"$REPO/_make-starter.sh" --out "$OUT/payload/starter"

node - "$REPO" "$OUT" <<'NODE'
const fs = require("fs"), path = require("path");
const repo = process.argv[2], out = process.argv[3];
const starter = path.join(out, "payload", "starter");
// from: its folder; levels: how many "../" go from its pages to the root of the repository
const TEMPLATES = [
    { name: "starter", from: "04-templates/mobile-app-template/starter", levels: 3 },
    { name: "classic", from: "04-templates/mobile-app-template/classic", levels: 3 },
    { name: "shop", from: "04-templates/mobile-app-template/shop", levels: 3 },
    { name: "booking", from: "04-templates/mobile-app-template/booking", levels: 3 },
    { name: "coffee-shop", from: "04-templates/mobile-app-template/coffee-shop", levels: 3 },
    { name: "panel", from: "04-templates/ozden-panel", levels: 2 },
    { name: "forms", from: "04-templates/web-forms", levels: 2 },
];
const NOT_IN_A_TEMPLATE = /^(\.DS_Store|delete-.*|basic)$/; // forms/basic/ only says where the library is
const TEXT_FILE = /\.(js|htm|css)$/;
const DEMO_EMAIL = "demo@example.com";

// The readme of a template speaks from the repository (../shop, _make-standalone.sh): in a project those are not there
// WHY it stops on a path that is left: an AI tool follows it and looks for files nobody has
const NATIVE_APP = "For Android and iOS (Capacitor or Cordova): run `node _basic/tools/build.js` and put the files of `dist/` into the `www` folder of the native project.";
const NOT_IN_A_PROJECT = /\.\.\/|_make-|04-templates|5505/;
const readmeInProject = function (text, name) {
    const result = text
        .replace(/## A copy outside the repository\n[\s\S]*?(?=\nFor Android and iOS|\n## |$)/, "## A mobile app (Android, iOS)\n")
        .replace(/For Android and iOS, see .*/, NATIVE_APP)
        .replace(/## A mobile app \(Android, iOS\)\n\s*(?=## A mobile app)/, "")
        .replace(/The app runs in Capacitor[\s\S]*?\(\.\.\/readme\.md\)\./, NATIVE_APP)
        .replace(/As `\.\.\/starter\/readme\.md`: Capacitor/, NATIVE_APP + "\nCapacitor")
        .replace("Open `index.htm` with a web server (Live Server: port 5505).", "Run `node _basic/tools/serve.js` and open the address it shows.")
        .replace(/(^|[.:] )`\.\.\/(starter|shop|coffee-shop|booking|classic)`/gm, "$1The `$2` template")
        .replace(/`\.\.\/(starter|shop|coffee-shop|booking|classic)`/g, "the `$1` template")
        .replace(/`comp\//g, "`_basic/comp/")
        .replace(/\n{3,}/g, "\n\n");
    const left = result.split("\n").filter((line) => NOT_IN_A_PROJECT.test(line));
    if (left.length) throw new Error("the readme of " + name + " names what a project does not have:\n  " + left.join("\n  "));
    return result;
};

fs.rmSync(path.join(starter, "_starter.txt"));
fs.renameSync(path.join(starter, ".gitignore"), path.join(starter, "gitignore")); // WHY: npm leaves a .gitignore out of a package

const walk = function (folder, onFile) {
    fs.readdirSync(folder, { withFileTypes: true }).forEach(function (entry) {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) walk(full, onFile);
        else onFile(full);
    });
};

// "../../comp/" from a page of the template -> "_basic/comp/"; one "../" more (a page in a folder) stays one "../" more
const pathsInProject = function (text, levels) {
    const withFolders = text.replace(/(["'`])((?:\.\.\/)+)(basic|comp|assets)\//g, function (found, quote, ups, folder) {
        const extraLevels = ups.length / 3 - levels;
        return (extraLevels < 0) ? found : quote + "../".repeat(extraLevels) + "_basic/" + folder + "/";
    });
    return withFolders.replace(/(const LIB_PATH = ")((?:\.\.\/)+)(")/g, function (found, start, ups, end) {
        return start + "../".repeat(ups.length / 3 - levels) + "_basic/" + end;
    });
};

TEMPLATES.forEach(function (template) {
    const target = path.join(out, "payload", "templates", template.name);
    fs.cpSync(path.join(repo, template.from), target, { recursive: true, filter: (f) => !NOT_IN_A_TEMPLATE.test(path.basename(f)) });
    fs.writeFileSync(path.join(target, "TEMPLATE.md"), readmeInProject(fs.readFileSync(path.join(target, "readme.md"), "utf8"), template.name));
    fs.rmSync(path.join(target, "readme.md"));
    fs.rmSync(path.join(target, "LICENSE"), { force: true });
    walk(target, function (file) {
        if (!TEXT_FILE.test(file)) return;
        const text = fs.readFileSync(file, "utf8");
        const rewritten = pathsInProject(text, template.levels).split("bugra.ozden@gmail.com").join(DEMO_EMAIL);
        if (rewritten !== text) fs.writeFileSync(file, rewritten);
    });
});

// The forms are separate pages: the start page lists them
const formsFolder = path.join(out, "payload", "templates", "forms");
const formPages = fs.readdirSync(formsFolder).filter((name) => name.endsWith(".htm"));
fs.mkdirSync(path.join(formsFolder, "app"));
fs.writeFileSync(path.join(formsFolder, "app", "app.js"), `"use strict";

// The start page: a list of the forms of this project. Open one and change it, or make this page your own.

const FORM_PAGES = ${JSON.stringify(formPages)};

const start = function () {

    page.color = "whitesmoke";

    const scrollBox = startBox(0, 0, "100%", "100%", { color: "transparent", scrollY: 1 });

        VGroup({ width: "100%", height: "auto", align: "center top", gap: 12, padding: [16, 40] });

            Label({ text: "Forms", fontSize: 28, fontFamily: "opensans-bold" });

            FORM_PAGES.forEach(function (fileName) {
                SmartButton({
                    labelText: fileName.replace(".htm", "").split("-").join(" "),
                    onClick: function () { location.href = fileName; },
                });
            });

        endGroup();

    endBox();

    ScrollBar({ scrollableBox: scrollBox });

};
`);
NODE

# The desktop app (npm create basicjs@latest my-app -- --template tauri): the files of its public repository
# WHY the test: the folder is not in git until the template is published, so a clone of this repository has none
TAURI="$OUT/payload/projects/tauri"
if [ -x "$REPO/04-templates/tauri-starter/_make-repo.sh" ]; then
    "$REPO/04-templates/tauri-starter/_make-repo.sh" "$TAURI" > /dev/null
    # WHY: npm leaves a .gitignore out of a package (the command puts the dot back)
    mv "$TAURI/.gitignore" "$TAURI/gitignore"
    mv "$TAURI/src-tauri/.gitignore" "$TAURI/src-tauri/gitignore"
    # WHY: the mark says "a copy of the script"; here it would go into the app of the person
    rm -f "$TAURI/.tauri-starter-copy"
else
    echo "No 04-templates/tauri-starter: the package has no tauri template."
fi

find "$OUT" -name '.DS_Store' -delete
echo "Done: $OUT ($(du -sh "$OUT" | cut -f1))"
