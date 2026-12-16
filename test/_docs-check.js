/* Bismillah */

/*
DOCS CHECK: do the texts that people and AI tools copy from name what exists? (no browser; node test/run-tests.js runs it)

- Usage examples: every `Name({ key: ... })` in the headers of comp/, in their "// USAGE:" lines, in the AI docs and in
  the handbook gives params that Name has (its own, those of its parent, the props of a Box).
- basic.* names: every `basic.name` of the AI docs is in basic.js.
- The files in `deps` and `optional` of index/catalog.js are in comp/.
- The code of basic/ and comp/ has no hidden character (a non-breaking space...).

WHY: a wrong param in an example is not an error, it does nothing: whoever copied it looked for the fault in the own page.
WHY the hidden characters: one such space stopped the whole library on a page without a charset.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0
*/

"use strict";

const fs = require("fs");
const path = require("path");
const api = require("../_api-summary.js");

const ROOT = path.resolve(__dirname, "..");
const AI_DOCS = ["_starter/AGENTS.md", "context/basic-js-core.md", "context/basic-js-components.md", "context/basic-js-code-rules.md", "context/basic-js-animated-rules.md"];
const HANDBOOK_FOLDERS = ["__handbook/english", "__handbook/turkce"];
const BOX_PROPS = new Set(("left top right bottom width height color textColor fontSize fontFamily bold opacity visible padding " +
    "border borderColor round position zIndex clickable cursor boxShadow rotate css role aria tabIndex grow shrink clipContent " +
    "props key style styleName").split(" "));
const COMPONENT_CALL = /(?<![\w.])([A-Z][A-Za-z0-9]+)\(\{/g;
const BASIC_NAME = /(?<![\w/.-])basic\.([a-z]\w*)(?![\w-]*\/)/g;
const FILE_ENDINGS = new Set(["js", "css", "min", "htm"]); // basic.js, basic.min.js: files, not names
const HIDDEN_CHARACTER = /[\u00a0\u200b\u2028\u2029\u202f\ufeff]/;

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const filesIn = (folder, ending) => fs.readdirSync(path.join(ROOT, folder)).filter((name) => name.endsWith(ending)).map((name) => folder + "/" + name);
const lineOf = (text, index) => text.slice(0, index).split("\n").length;

// { SmartButton: { keys, parent } ... } of all the files of comp/
const readParams = function (sources) {
    const components = {};
    sources.forEach(function (file) {
        api.readComponents(read(file)).forEach(function (comp) {
            components[comp.name] = { keys: new Set(comp.params.map((param) => param.key)), parent: comp.parent };
        });
    });
    return components;
};

const hasParam = function (components, name, key) {
    if (BOX_PROPS.has(key)) return true;
    for (let comp = components[name]; comp; comp = components[comp.parent]) {
        if (comp.keys.has(key)) return true;
    }
    return false;
};

const findWrongParams = function (components, docs) {
    const problems = [];
    docs.forEach(function (doc) {
        for (const call of doc.text.matchAll(COMPONENT_CALL)) {
            const name = call[1];
            if (!components[name]) continue;
            let keys;
            try {
                keys = api.readObject(doc.text, call.index + call[0].length - 1).map((entry) => entry.key);
            } catch (error) {
                continue; // WHY: a shortened example ("{ ... }") is not an object that can be read
            }
            keys.filter((key) => /\w/.test(key) && !hasParam(components, name, key)).forEach(function (key) {
                problems.push(doc.name + ":" + lineOf(doc.text, call.index) + ": " + name + " has no param " + key);
            });
        }
    });
    return problems;
};

const findWrongBasicNames = function () {
    const library = read("basic/basic.js");
    const known = new Set(Array.from(library.matchAll(/\bbasic\.(\w+)\s*=/g), (match) => match[1]));
    const problems = [];
    AI_DOCS.forEach(function (file) {
        const text = read(file);
        for (const match of text.matchAll(BASIC_NAME)) {
            if (known.has(match[1]) || FILE_ENDINGS.has(match[1])) continue;
            problems.push(file + ":" + lineOf(text, match.index) + ": basic.js has no basic." + match[1]);
        }
    });
    return problems;
};

const findMissingFiles = function () {
    const catalog = read("index/catalog.js");
    const named = new Set(Array.from(catalog.matchAll(/"(comp\/[\w./-]+\.js)"/g), (match) => match[1]));
    return [...named].filter((file) => !fs.existsSync(path.join(ROOT, file))).map((file) => "index/catalog.js: there is no " + file);
};

const findHiddenCharacters = function (files) {
    const problems = [];
    files.forEach(function (file) {
        read(file).split("\n").forEach(function (line, index) {
            if (HIDDEN_CHARACTER.test(line)) problems.push(file + ":" + (index + 1) + ": a hidden character (not a plain space)");
        });
    });
    return problems;
};

// The problems as lines: [] when every text is right
const checkDocs = function () {
    const sources = filesIn("comp", ".js");
    const docs = [];
    sources.forEach(function (file) {
        const code = read(file);
        // WHY the empty lines: the header starts on a later line of the file, so the line of a problem stays right
        const header = api.headerOf(code);
        docs.push({ name: file, text: "\n".repeat(lineOf(code, code.indexOf(header)) - 1) + header });
        docs.push({ name: file + " (a USAGE line)", text: (code.match(/\/\/ USAGE:.*$/gm) || []).join("\n") });
    });
    const handbook = HANDBOOK_FOLDERS.flatMap((folder) => filesIn(folder, ".md"));
    AI_DOCS.concat(handbook).forEach((file) => docs.push({ name: file, text: read(file) }));
    return findWrongParams(readParams(sources), docs)
        .concat(findWrongBasicNames(), findMissingFiles(), findHiddenCharacters(filesIn("basic", ".js").concat(sources)));
};

module.exports = { checkDocs };
