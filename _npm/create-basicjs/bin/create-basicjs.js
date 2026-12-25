#!/usr/bin/env node
"use strict";

// npm create basicjs@latest my-app
// npm create basicjs@latest my-app -- --template shop
// npm create basicjs@latest my-app -- --template tauri   (a desktop app: a whole project of its own)
// npm create basicjs@latest .        (here: an empty folder, or one with only a PLAN.md, a skill of an AI tool or .git)
// npx create-basicjs@latest update      (in a project: replaces only _basic/; a desktop app without one gets it)

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PACKAGE = path.resolve(__dirname, "..");
const STARTER = path.join(PACKAGE, "payload", "starter");
const TEMPLATES = path.join(PACKAGE, "payload", "templates");
// WHY a folder of its own: these are whole projects (a desktop app with its Rust side), not pages over the starter
const PROJECTS = path.join(PACKAGE, "payload", "projects");
const VERSION = JSON.parse(fs.readFileSync(path.join(PACKAGE, "package.json"), "utf8")).version;
const DEFAULT_FOLDER = "my-app";

const HELP = `create-basicjs ${VERSION}

  npm create basicjs@latest my-app                   a new project
  npm create basicjs@latest my-app -- --template shop  a project from a template
  npm create basicjs@latest my-app -- --template tauri a desktop app (Tauri 2 and Rust)
  npm create basicjs@latest .                        here (an empty folder, or only PLAN.md, .git, .claude, .agents)
  npm create basicjs@latest -- --list                the templates
  npx create-basicjs@latest update                   in a project: replaces only _basic/
`;

const stop = function (text) {
    console.error(text);
    process.exit(1);
};

const foldersOf = function (folder) {
    if (!fs.existsSync(folder)) return [];
    return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
};

const templateNames = function () {
    return foldersOf(TEMPLATES).concat(foldersOf(PROJECTS));
};

const readArguments = function () {
    const args = process.argv.slice(2);
    const options = { command: "create", folder: "", template: "" };
    for (let index = 0; index < args.length; index++) {
        const arg = args[index];
        if (arg === "--help" || arg === "-h") options.command = "help";
        else if (arg === "--list") options.command = "list";
        else if (arg === "--template" || arg === "-t") options.template = args[++index] || "";
        else if (arg === "update" && !options.folder) options.command = "update";
        // WHY: AI tools add it by habit (as for npm init); this tool asks nothing, so there is nothing to say yes to
        else if (arg === "--yes" || arg === "-y") continue;
        else if (arg.startsWith("-")) stop("Unknown option: " + arg + "\n\n" + HELP);
        else options.folder = arg;
    }
    return options;
};

const useProjectName = function (target, name) {
    ["README.md", "index.htm"].forEach(function (fileName) {
        const file = path.join(target, fileName);
        if (!fs.existsSync(file)) return;
        fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/My App/g, name));
    });
};

const addTemplate = function (target, name) {
    const from = path.join(TEMPLATES, name);
    if (!fs.existsSync(from)) stop('There is no template "' + name + '". The templates: ' + templateNames().join(", "));
    // WHY: Only what the template brings is replaced: the forms have no app/ of their own files to lose.
    if (fs.existsSync(path.join(from, "app"))) fs.rmSync(path.join(target, "app"), { recursive: true, force: true });
    fs.cpSync(from, target, { recursive: true, force: true });
};

// The project in the folder of the terminal (npm create basicjs@latest .): no cd
const cdLine = function (target, folder) {
    return (target === process.cwd()) ? "" : "  cd " + folder + "\n";
};

const AGENTS_HASH_FILE = "AGENTS.sha256";

const hashOf = function (text) {
    return crypto.createHash("sha256").update(text).digest("hex");
};

// The whole kit for a project: every component, their docs and examples, the tools (check.js, serve.js)
const copyKit = function (target, agentsText) {
    fs.cpSync(path.join(STARTER, "_basic"), target, { recursive: true });
    // (what an update compares: whether the user changed the rules this project got)
    fs.writeFileSync(path.join(target, AGENTS_HASH_FILE), hashOf(agentsText) + "\n");
};

// The AGENTS.md of this version for the project in the folder of the terminal: a desktop app has rules of its own
const DESKTOP_FOLDER = "src-tauri";

const readNewAgents = function () {
    const project = fs.existsSync(path.resolve(DESKTOP_FOLDER)) ? path.join(PROJECTS, "tauri") : STARTER;
    return fs.readFileSync(path.join(project, "AGENTS.md"), "utf8");
};

// *** THE NAME OF A DESKTOP APP, FROM ITS FOLDER: "photo-shelf" -> Photo Shelf, photo-shelf, com.example.photo-shelf
// WHY: every app was "Tauri Starter" with the identifier of the template, so two of them shared one data folder and
//      installed over each other. An update of the kit never comes here: the name of an app does not change by itself.
const TEMPLATE_TITLE = "Tauri Starter";
const TEMPLATE_PROGRAM = "tauri-starter";
const TEMPLATE_IDENTIFIER = "io.github.bug7a.tauri-starter";
const DEFAULT_PROGRAM = "my-app";
const LOCK_BLOCK = "\n[[package]]\n";

const titleOf = function (folderName) {
    const words = folderName.replace(/[-_.\s]+/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").trim();
    return words.replace(/(^| )\p{Ll}/gu, (start) => start.toUpperCase()) || "My App";
};

// Cargo and an identifier take only a-z, 0-9 and "-", and a name that starts with a letter
const programNameOf = function (title, lockText) {
    const plain = title.replace(/\u0131/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const name = plain.replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "") || DEFAULT_PROGRAM;
    return lockText.includes('\nname = "' + name + '"\n') ? name + "-app" : name; // (a crate has that name)
};

// WHY the place: Cargo keeps the list sorted, and "cargo build --locked" refuses a list that is not
const renameInLock = function (lockText, program) {
    const [head, ...blocks] = lockText.trimEnd().split(LOCK_BLOCK);
    const nameOf = (block) => /^name = "(.*)"/.exec(block)[1];
    const own = blocks.find((block) => nameOf(block) === TEMPLATE_PROGRAM);
    const others = blocks.filter((block) => block !== own).map((block) => block.trimEnd());
    const place = others.findIndex((block) => nameOf(block) > program);
    others.splice((place === -1) ? others.length : place, 0, own.trimEnd().replace(TEMPLATE_PROGRAM, program));
    return [head.trimEnd() + "\n", ...others.map((block) => block + "\n")].join(LOCK_BLOCK);
};

const useAppName = function (target, folderName) {
    const change = function (fileName, toNewText) {
        const file = path.join(target, fileName);
        fs.writeFileSync(file, toNewText(fs.readFileSync(file, "utf8")));
    };
    const title = titleOf(folderName);
    const lockFile = path.join("src-tauri", "Cargo.lock");
    const program = programNameOf(title, fs.readFileSync(path.join(target, lockFile), "utf8"));
    const identifier = "com.example." + program;

    change(path.join("src-tauri", "tauri.conf.json"), (text) => text.replaceAll(TEMPLATE_IDENTIFIER, identifier).replaceAll(TEMPLATE_TITLE, title));
    change(path.join("src-tauri", "Cargo.toml"), (text) => text.replace('name = "' + TEMPLATE_PROGRAM + '"', 'name = "' + program + '"'));
    change(lockFile, (text) => renameInLock(text, program));
    change(path.join("ui", "index.html"), (text) => text.replace("<title>" + TEMPLATE_TITLE, "<title>" + title));
    change("README.md", (text) => text.replace("# " + TEMPLATE_TITLE, "# " + title));
    return { title: title, program: program, identifier: identifier };
};

// A whole project (Ex: tauri): its own files and the kit beside them, no pages of the starter
const createProject = function (folder, target, name) {
    fs.cpSync(path.join(PROJECTS, name), target, { recursive: true, force: false }); // WHY force: false: its .github/ next to the user's folders
    // WHY: its page holds copies of a few components; the others, their docs and check.js were only on the web
    copyKit(path.join(target, "_basic"), fs.readFileSync(path.join(PROJECTS, name, "AGENTS.md"), "utf8"));
    // WHY: npm leaves a .gitignore out of a package
    ["gitignore", path.join("src-tauri", "gitignore")].forEach(function (fileName) {
        const file = path.join(target, fileName);
        if (fs.existsSync(file)) fs.renameSync(file, path.join(path.dirname(file), ".gitignore"));
    });
    const app = useAppName(target, path.basename(target));
    console.log("Ready: " + folder + " (template: " + name + ")");
    console.log("The app: " + app.title + " (" + app.program + ", " + app.identifier + "). The identifier is the address of its data on a");
    console.log("computer: before the first release write a domain or an account of yours in place of com.example (src-tauri/tauri.conf.json).");
    console.log("\n" + cdLine(target, folder) + "  cargo tauri dev\n");
    console.log("It needs Rust and the Tauri CLI once: README.md, \"What you need\". The rules for an AI coding tool: AGENTS.md");
};

// WHY: an AI coding tool's skill (npx skills add: .agents/, .claude/, skills-lock.json) or a git folder comes before
//      the project; with them the project goes into the same folder. So does the plan an AI tool wrote first.
//      No other file: one of the user is never replaced, and no starter or template brings a file with these names.
const FILES_BEFORE_A_PROJECT = ["skills-lock.json", ".ds_store", "plan.md"];

const isNotContent = function (entry) {
    if (entry.isDirectory()) return entry.name.startsWith(".");
    return FILES_BEFORE_A_PROJECT.includes(entry.name.toLowerCase());
};

const isEmptyFolder = function (target) {
    if (!fs.existsSync(target)) return true;
    return fs.readdirSync(target, { withFileTypes: true }).every(isNotContent);
};

const create = function (options) {
    const folder = options.folder || DEFAULT_FOLDER;
    const target = path.resolve(folder);
    if (!isEmptyFolder(target)) stop(folder + " is not empty: choose another folder.");
    if (options.template && fs.existsSync(path.join(PROJECTS, options.template))) {
        createProject(folder, target, options.template);
        return;
    }

    fs.cpSync(STARTER, target, { recursive: true, force: false });
    fs.renameSync(path.join(target, "gitignore"), path.join(target, ".gitignore")); // WHY: npm leaves a .gitignore out of a package
    fs.mkdirSync(path.join(target, "assets"), { recursive: true });
    if (options.template) addTemplate(target, options.template);
    useProjectName(target, path.basename(target));

    console.log("Ready: " + folder + (options.template ? " (template: " + options.template + ")" : ""));
    console.log("\n" + cdLine(target, folder) + "  node _basic/tools/serve.js\n");
    console.log("Open the folder in an AI coding tool and describe your app. To publish: node _basic/tools/build.js");
};

// The AGENTS.md of the versions 0.1.1 - 0.1.13, as a new project got it (sha256).
// WHY: an update replaced only _basic/, so an AGENTS.md nobody changed kept the names of an older kit
//      (styleName: "primary", ozdenType1, AutoLayout) next to a _basic/ that has them no more.
// The list is complete: a newer version says it itself, in _basic/AGENTS.sha256.
const OLD_AGENTS_HASHES = [
    "2898b4e7a3e2b04754073f611bf26c13e8b2e5685c50582f10d1ae1f066ff8ba",
    "ad7764b34b6f3e8d33fd89b2b0238102ff78e5613916e2fe1e3d999efd64c6e0",
    "3092379ec5e7219f20dc64b6a69ac688c06b79d8c46d966977a2706d637b6811",
    "95a7df2cb361b96743b0817cd27024b6a7bc04f32c74e2ccc39da8ddd3370d56", // 0.1.5 - 0.1.7
    "7ed338b3badbfcfecd3a0fddb3508eec1d9d06d7e9d4fda5117edb51f68d6794", // 0.1.8 - 0.1.10
    "34f4edcc8aa0da7724529570d57ceeeb762c1798e22a20759c04fd1ef369f9ef", // 0.1.11, 0.1.12
    "b85e1a112c30a7f8a6b592b468307900196987d27c8c46a0d83708a071192b30", // 0.1.13
];
// An AGENTS.md as an older version gave it is replaced; one the user changed stays, the new one goes next to it.
const updateAgents = function (givenHash) {
    const agentsFile = path.resolve("AGENTS.md");
    const newText = readNewAgents();
    if (!fs.existsSync(agentsFile)) return;
    const text = fs.readFileSync(agentsFile, "utf8");
    if (text === newText) return;
    const hash = hashOf(text);
    if (hash === givenHash || OLD_AGENTS_HASHES.includes(hash)) {
        fs.writeFileSync(agentsFile, newText);
        console.log("AGENTS.md updated (you had not changed it).");
        return;
    }
    fs.writeFileSync(path.resolve("AGENTS.new.md"), newText);
    console.log("AGENTS.md was not changed: yours is different. The one of this version is AGENTS.new.md: take what you need, then delete it.");
};

const update = function () {
    const basicFolder = path.resolve("_basic");
    const isDesktop = fs.existsSync(path.resolve(DESKTOP_FOLDER));
    if (!fs.existsSync(basicFolder) && !isDesktop) stop("There is no _basic folder here: run this in a project.");
    const versionFile = path.join(basicFolder, "VERSION");
    const oldVersion = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, "utf8").trim() : (fs.existsSync(basicFolder) ? "unknown" : "none");
    if (oldVersion === VERSION) {
        console.log("_basic/ is already " + VERSION + ".");
        return;
    }
    const hashFile = path.join(basicFolder, AGENTS_HASH_FILE);
    const givenHash = fs.existsSync(hashFile) ? fs.readFileSync(hashFile, "utf8").trim() : "";
    const newFolder = basicFolder + "-new";
    fs.rmSync(newFolder, { recursive: true, force: true });
    copyKit(newFolder, readNewAgents());
    fs.rmSync(basicFolder, { recursive: true, force: true });
    fs.renameSync(newFolder, basicFolder);
    console.log("_basic/ updated: " + oldVersion + " -> " + VERSION);
    updateAgents(givenHash);
    if (isDesktop) console.log("ui/comp/ and ui/basic/ hold copies: they were not changed. Copy a newer file into them when you need it.");
    console.log("Check your app after an update: node _basic/tools/check.js");
};

const options = readArguments();
if (options.command === "help") console.log(HELP);
else if (options.command === "list") console.log(templateNames().join("\n"));
else if (options.command === "update") update();
else create(options);
