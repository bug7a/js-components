/* Bismillah */

/*

API Summary - v26.12

THE API OF THE COMPONENTS, read from their sources (no browser): the params with their defaults and notes, the functions
of the object, the style packages, and the functions of the component that its header names. A component of 90 KB is
about 3 KB here: a person or an AI tool reads this before using a component, not its source.

USED BY:
- _make-standalone.sh: comp/API.md of a copy (all its components in one file: makeApiSummary)
- test/_docs-check.js: do the usage examples name real params (readComponents, readObject)
- _make-starter.sh: _basic/docs/api/<name>.md of a new project (one file for each component: describeSource, headerOf)

USAGE:
    const api = require("./_api-summary.js");
    const lines = api.describeSource("comp/tabs.js", fs.readFileSync("comp/tabs.js", "utf8"));

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const MAX_VALUE = 48; // a longer default is shortened: the header of the source has it whole
const SKIP_METHODS = new Set(["remove", "superRemove"]);

const isNameChar = (ch) => /[\w$]/.test(ch);

// The end of a string or a template that starts at code[i] (the index after its closing mark)
const skipString = function (code, i) {
    const quote = code[i];
    i++;
    while (i < code.length) {
        const ch = code[i];
        if (ch === "\\") { i += 2; continue; }
        if (ch === quote) return i + 1;
        if (quote === "`" && ch === "$" && code[i + 1] === "{") {
            i = skipBlock(code, i + 1);
            continue;
        }
        i++;
    }
    return i;
};

// The end of a comment that starts at code[i] (the index after it)
const skipComment = function (code, i) {
    if (code[i + 1] === "/") {
        const end = code.indexOf("\n", i);
        return end < 0 ? code.length : end;
    }
    const end = code.indexOf("*/", i + 2);
    return end < 0 ? code.length : end + 2;
};

const isCommentAt = (code, i) => code[i] === "/" && (code[i + 1] === "/" || code[i + 1] === "*");

// The end of the block that opens at code[i] ("{", "[" or "("): the index after its closing mark
const skipBlock = function (code, i) {
    let depth = 0;
    while (i < code.length) {
        const ch = code[i];
        if (ch === '"' || ch === "'" || ch === "`") { i = skipString(code, i); continue; }
        if (isCommentAt(code, i)) { i = skipComment(code, i); continue; }
        if (ch === "{" || ch === "[" || ch === "(") depth++;
        if (ch === "}" || ch === "]" || ch === ")") {
            depth--;
            if (depth === 0) return i + 1;
        }
        i++;
    }
    throw new Error("a block is not closed");
};

const lineCommentOf = function (code, from, to) {
    // The first // comment between from and to that is not inside a string
    let i = from;
    while (i < to) {
        const ch = code[i];
        if (ch === '"' || ch === "'" || ch === "`") { i = skipString(code, i); continue; }
        if (code[i] === "/" && code[i + 1] === "/") return code.slice(i + 2, skipComment(code, i)).trim();
        if (code[i] === "/" && code[i + 1] === "*") { i = skipComment(code, i); continue; }
        i++;
    }
    return "";
};

const lineEndOf = function (code, i) {
    const end = code.indexOf("\n", i);
    return end < 0 ? code.length : end;
};

// The top-level entries of the object literal that opens at code[start]: [{ key, value, note }]
// A note is the // comment on the line of the key (after a short value, or after the "{" of a long one), else the
// comment lines right above the key.
const readObject = function (code, start) {
    const end = skipBlock(code, start) - 1; // the closing "}"
    const entries = [];
    let i = start + 1;
    let notesAbove = [];
    while (i < end) {
        const ch = code[i];
        if (/\s|,/.test(ch)) { i++; continue; }
        if (code[i] === "/" && code[i + 1] === "/") {
            const commentEnd = skipComment(code, i);
            notesAbove.push(code.slice(i + 2, commentEnd).trim());
            i = commentEnd;
            continue;
        }
        if (code[i] === "/" && code[i + 1] === "*") { i = skipComment(code, i); notesAbove = []; continue; }
        if (code.startsWith("...", i)) { // a spread: no key of its own
            i = skipValue(code, i + 3, end);
            notesAbove = [];
            continue;
        }
        let key;
        if (ch === '"' || ch === "'") {
            const keyEnd = skipString(code, i);
            key = code.slice(i + 1, keyEnd - 1);
            i = keyEnd;
        } else {
            const keyStart = i;
            while (i < end && isNameChar(code[i])) i++;
            key = code.slice(keyStart, i);
            if (!key) throw new Error("no key at: " + code.slice(keyStart, keyStart + 30));
        }
        const keyLineEnd = lineEndOf(code, i);
        while (/\s/.test(code[i])) i++;
        const valueStart = (code[i] === ":") ? i + 1 : i;
        let value;
        if (code[i] === ":") {
            i = skipValue(code, valueStart, end);
            value = code.slice(valueStart, i).trim();
        } else if (code[i] === "(") { // a method: key(args) { }
            const argsEnd = skipBlock(code, i);
            value = "function " + code.slice(i, argsEnd);
            i = skipBlock(code, code.indexOf("{", argsEnd));
        } else { // a shorthand: { key }
            value = key;
        }
        const note = lineCommentOf(code, valueStart, keyLineEnd) || notesAbove.join(" ");
        entries.push({ key: key, value: value, note: note });
        notesAbove = [];
        // WHY: the comment after a short value is its note, not a note above the next key
        const restEnd = lineEndOf(code, i);
        if (/^\s*,?\s*\/\//.test(code.slice(i, restEnd))) i = restEnd;
    }
    return entries;
};

// The end of a value that starts at i: the "," or the "}" of its object, at its own depth
const skipValue = function (code, i, end) {
    while (i < end) {
        const ch = code[i];
        if (ch === '"' || ch === "'" || ch === "`") { i = skipString(code, i); continue; }
        if (isCommentAt(code, i)) { i = skipComment(code, i); continue; }
        if (ch === "{" || ch === "[" || ch === "(") { i = skipBlock(code, i); continue; }
        if (ch === ",") return i;
        i++;
    }
    return i;
};

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

const shorten = function (text) {
    if (text.length <= MAX_VALUE) return text;
    return text.slice(0, MAX_VALUE - 1).trimEnd() + "…";
};

// A default as it reads in a line: a function as its arguments, an object as its keys (all the keys of a style
// package: they are what a page gives in its own style)
const describeValue = function (value, isStyle) {
    const text = oneLine(value);
    const fn = text.match(/^(?:async\s+)?function\s*\w*\s*\(([^)]*)\)/) || text.match(/^\(?([\w\s,=$]*)\)?\s*=>/);
    if (fn) return "function (" + oneLine(fn[1]) + ")";
    if (text.startsWith("{") && text.length > MAX_VALUE) {
        const keys = readObject(value.trim(), 0).map((entry) => entry.key);
        const keyText = isStyle ? keys.join(", ") : shorten(keys.join(", "));
        return keys.length ? "{ " + keyText + " }" : "{}";
    }
    return shorten(text);
};

// The header of a source: its first /* */ comment after the Bismillah line
const headerOf = function (code) {
    const start = code.indexOf("/*", code.indexOf("Bismillah") + 10);
    if (start < 0) return "";
    return code.slice(start + 2, code.indexOf("*/", start));
};

// The components of a source: [{ name, version, params, methods, packages, statics, parent }]. A component is a
// constructor at the top level with its params in NameDefaults (or, in an older one, in a "const defaults" of its own).
const readComponents = function (code) {
    const header = headerOf(code);
    const version = (header.match(/\b(v\d+(?:\.\d+)*)\b/) || [])[1] || "";
    const found = [];
    const constructorPattern = /^const ([A-Z][\w$]*)\s*=\s*function\s*\(/gm;
    let match;
    while ((match = constructorPattern.exec(code))) {
        const name = match[1];
        // WHY the "};" at the start of a line: the house style closes a constructor so; a bracket count would trip
        //     over a regular expression in its body
        const bodyEnd = code.indexOf("\n};", match.index);
        const body = code.slice(match.index, bodyEnd < 0 ? code.length : bodyEnd);
        const defaultsAt = code.search(new RegExp("^const " + name + "Defaults\\s*=\\s*\\{", "m"));
        const innerAt = body.search(/\bconst defaults\s*=\s*\{/);
        let params;
        if (defaultsAt >= 0) params = readObject(code, code.indexOf("{", defaultsAt));
        else if (innerAt >= 0) params = readObject(body, body.indexOf("{", innerAt));
        else continue;
        const methods = [];
        const seen = new Set();
        const methodPattern = /\bbox\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\s*\(([^)]*)\)/g;
        let method;
        while ((method = methodPattern.exec(body))) {
            if (SKIP_METHODS.has(method[1]) || seen.has(method[1])) continue;
            seen.add(method[1]);
            methods.push(method[1] + "(" + oneLine(method[2]) + ")");
        }
        const parent = (body.match(/startExtendedObject\(\s*([A-Z][\w$]*)/) || [])[1] || "";
        // Its style packages
        const packages = [];
        const stylesAt = code.search(new RegExp("^" + name + "\\.styles\\s*=\\s*\\{", "m"));
        if (stylesAt >= 0) readObject(code, code.indexOf("{", stylesAt)).forEach((entry) => packages.push(entry.key));
        const addedPattern = new RegExp("^" + name + "\\.styles\\.([\\w$]+)\\s*=", "gm");
        let added;
        while ((added = addedPattern.exec(code))) if (!packages.includes(added[1])) packages.push(added[1]);
        // The functions of the component that its header names (the others are its own helpers)
        const statics = [];
        const staticPattern = new RegExp("^" + name + "\\.([\\w$]+)\\s*=\\s*(?:async\\s+)?function\\s*\\(([^)]*)\\)", "gm");
        let fn;
        while ((fn = staticPattern.exec(code))) {
            if (header.includes(name + "." + fn[1])) statics.push(name + "." + fn[1] + "(" + oneLine(fn[2]) + ")");
        }
        found.push({ name: name, version: version, params: params, methods: methods, packages: packages, statics: statics, parent: parent });
    }
    return found;
};

// The lines of one source: "## Name", where it is, its params, functions and style packages. [] when the source has no
// component with a list of defaults (Ex: a helper): its header tells its use.
const describeSource = function (source, code) {
    const lines = [];
    readComponents(code).forEach(function (comp) {
        lines.push("## " + comp.name, "");
        lines.push("`" + source + "`" + (comp.version ? " " + comp.version : "") + (comp.parent ? ". Made from " + comp.parent + ": its params and functions too." : ""), "");
        lines.push("Params:", "");
        comp.params.forEach(function (entry) {
            const value = describeValue(entry.value, entry.key === "style");
            lines.push("- `" + entry.key + ": " + value.replace(/`/g, "'") + "`" + (entry.note ? ": " + entry.note : ""));
        });
        lines.push("");
        if (comp.methods.length) lines.push("Functions: " + comp.methods.map((m) => "`" + m + "`").join(", "), "");
        if (comp.packages.length) lines.push("Style packages: " + comp.packages.map((p) => "`" + p + "`").join(", "), "");
        if (comp.statics.length) lines.push("Of the component: " + comp.statics.map((s) => "`" + s + "`").join(", "), "");
    });
    return lines;
};

// The text of API.md for the sources (paths in the repository, in the order they load)
const makeApiSummary = function (sources, readSource) {
    const lines = [
        "# The components of this copy",
        "",
        "Made by `_make-standalone.sh` of js-components from the sources in `_sources.txt`: do not edit it, run the script",
        "again. For each component: its params (a param left out takes its default), the functions of the object it",
        "returns, its style packages (`styleName`) and the functions of the component that its header names. The",
        "examples and the details are in the header of its source (`comp/<name>.js` of js-components).",
        "",
    ];
    sources.forEach(function (source) {
        describeSource(source, readSource(source)).forEach((line) => lines.push(line));
    });
    return lines.join("\n");
};

module.exports = { describeSource, makeApiSummary, headerOf, readComponents, readObject };
