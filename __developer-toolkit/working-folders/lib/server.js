/* Bismillah */

/*

Working Folders - a small static file server, for "Open in Browser (No Auto Reload)"

- WHY not Live Server: it reloads the page at every change of a file, and a game can not be tried while its files are
  being worked on. This one only gives the files: the page stays as it was opened until the person reloads it.
- A folder without an index page gives the list of its files, as Live Server does: a page can read which pictures are in
  a folder.
- Only 127.0.0.1, only GET / HEAD, only files under the root.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "127.0.0.1";
// WHY a fixed first port: the browser keeps the saves of a game (localStorage) by address, port included
const FIRST_PORT = 5515;
const LAST_PORT = 5524;
const INDEX_FILES = ["index.htm", "index.html"];
const CONTENT_TYPES = {
    ".htm": "text/html; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".md": "text/plain; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".pdf": "application/pdf",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".webmanifest": "application/manifest+json"
};

const sendText = function (response, status, text, headers = {}) {
    response.writeHead(status, Object.assign({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, headers));
    response.end(text);
};

// The path in the address, or null when it can not be read
const pathnameOf = function (requestUrl) {
    try {
        return decodeURIComponent(new URL(requestUrl, "http://" + HOST).pathname);
    } catch (error) {
        return null;
    }
};

// "bytes=0-99", "bytes=100-", "bytes=-50" -> { start, end }; null: the whole file; undefined: out of the file
const rangeOf = function (header, size) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
    if (!match || (!match[1] && !match[2])) return null;
    const isFromEnd = match[1] === "";
    const start = isFromEnd ? Math.max(0, size - Number(match[2])) : Number(match[1]);
    const end = isFromEnd || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
    return start <= end ? { start, end } : undefined;
};

const sendFile = function (request, response, filePath, size) {
    const headers = {
        "Content-Type": CONTENT_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Accept-Ranges": "bytes",
        // WHY: when the person reloads, the page must be the new one
        "Cache-Control": "no-store"
    };
    // WHY ranges: Safari plays no sound or video without them, and Chrome can not go forward in one
    const range = rangeOf(request.headers.range, size);
    if (range === undefined) return sendText(response, 416, "Out of the file", { "Content-Range": "bytes */" + size });
    const { start, end } = range || { start: 0, end: size - 1 };
    if (range) headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
    headers["Content-Length"] = end - start + 1;
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === "HEAD" || size === 0) return response.end();
    const stream = fs.createReadStream(filePath, { start, end });
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
};

const escapeHtml = function (text) {
    return text.replace(/[&<>"]/g, (letter) => "&#" + letter.charCodeAt(0) + ";");
};

const folderRow = async function (folderPath, name) {
    try {
        const stats = await fs.promises.stat(path.join(folderPath, name));
        const endSlash = stats.isDirectory() ? "/" : "";
        const size = stats.isDirectory() ? "" : stats.size;
        return `<li><a href="./${encodeURIComponent(name)}${endSlash}" title="${escapeHtml(name)}"><span class="name">${escapeHtml(name)}${endSlash}</span>`
            + ` <span class="size">${size}</span> <span class="date">${stats.mtime.toISOString()}</span></a></li>`;
    } catch (error) {
        return ""; // deleted a moment ago, or a link to nothing
    }
};

// WHY #files, .name, .size and .date: the list of Live Server has them, so a page that reads its list reads this one too
const sendFolderList = async function (response, folderPath, pathname) {
    const names = (await fs.promises.readdir(folderPath)).filter((name) => !name.startsWith(".")).sort();
    const rows = await Promise.all(names.map((name) => folderRow(folderPath, name)));
    const title = escapeHtml(pathname);
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head>`
        + `<body><h1>${title}</h1><ul id="files">${rows.join("\n")}</ul></body></html>`;
    sendText(response, 200, html, { "Content-Type": CONTENT_TYPES[".html"] });
};

const answer = async function (rootPath, request, response) {
    if (request.method !== "GET" && request.method !== "HEAD") return sendText(response, 405, "Only GET");
    // WHY: a web page whose own address was turned to 127.0.0.1 must not read the files
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host || "")) return sendText(response, 403, "Another host");
    const pathname = pathnameOf(request.url);
    if (pathname === null || pathname.includes("\0")) return sendText(response, 400, "Not a path");
    const filePath = path.resolve(rootPath, "." + pathname);
    if (filePath !== rootPath && !filePath.startsWith(rootPath + path.sep)) return sendText(response, 403, "Out of the root");

    try {
        const stats = await fs.promises.stat(filePath);
        if (!stats.isDirectory()) return sendFile(request, response, filePath, stats.size);
        // WHY: without the slash the page would look for its files one folder above
        if (!pathname.endsWith("/")) return sendText(response, 302, "", { Location: encodeURI(pathname).replace(/^\/+/, "/") + "/" });
        const indexPath = INDEX_FILES.map((name) => path.join(filePath, name)).find(fs.existsSync);
        if (!indexPath) return await sendFolderList(response, filePath, pathname);
        sendFile(request, response, indexPath, (await fs.promises.stat(indexPath)).size);
    } catch (error) {
        sendText(response, 404, "Not found");
    }
};

const listen = function (server, port) {
    return new Promise(function (resolve, reject) {
        server.once("error", reject);
        server.listen(port, HOST, function () {
            server.removeListener("error", reject);
            resolve();
        });
    });
};

// Starts the server. Returns a promise of { origin, urlOf(filePath), close() }.
const startServer = async function (folderPath) {
    const rootPath = path.resolve(folderPath);
    const server = http.createServer((request, response) => answer(rootPath, request, response));
    let port = FIRST_PORT;
    while (!server.listening) {
        try {
            await listen(server, port);
        } catch (error) {
            // Another window of VS Code has that port
            if (error.code !== "EADDRINUSE" || port === LAST_PORT) throw error;
            port++;
        }
    }
    const origin = "http://" + HOST + ":" + port;
    return {
        origin,
        urlOf: (filePath) => origin + "/" + path.relative(rootPath, filePath).split(path.sep).map(encodeURIComponent).join("/"),
        close: function () {
            server.close();
            server.closeAllConnections();
        }
    };
};

module.exports = { startServer };
