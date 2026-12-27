/* Bismillah */

/*

Working Folders - the tab that shows the pictures of a folder

- One tab, used again for every folder. It opens with the newest picture; its page is media/viewer.js.
- A new picture comes into the list while the tab is open, but the picture on the screen is never changed by itself.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const vscode = require("vscode");
const path = require("path");
const crypto = require("crypto");
const { findPicturePlaces, listPictures } = require("./pictures");

const RELOAD_DELAY = 400; // ms: a tool that writes ten pictures is one new list

class PictureViewer {

    constructor(extensionUri) {
        this.extensionUri = extensionUri;
        this.panel = null;
        this.folderPath = "";
        this.places = null;
        this.watchers = [];
        this.reloadTimer = null;
        this.onReady = null;
    }

    // Shows the newest picture of the folder. Returns the number of its pictures.
    async open(folderPath) {
        const places = await findPicturePlaces(folderPath);
        const pictures = await listPictures(places);
        if (pictures.length === 0) return 0;
        this.folderPath = folderPath;
        this.places = places;
        this.showPanel();
        this.watch();
        await this.isPageReady;
        this.send(pictures, true);
        return pictures.length;
    }

    showPanel() {
        if (!this.panel) this.panel = this.createPanel();
        this.panel.title = "Screenshots: " + path.basename(this.folderPath);
        const mediaUri = vscode.Uri.joinPath(this.extensionUri, "media");
        this.isPageReady = new Promise((resolve) => { this.onReady = resolve; });
        this.panel.webview.options = {
            enableScripts: true,
            localResourceRoots: [mediaUri].concat(this.places.folders.map((folder) => vscode.Uri.file(folder)))
        };
        this.panel.webview.html = this.pageOf(this.panel.webview, mediaUri);
        this.panel.reveal();
    }

    createPanel() {
        const panel = vscode.window.createWebviewPanel("workingFolders.pictures", "Screenshots", vscode.ViewColumn.Active, {
            retainContextWhenHidden: true // the same picture is there when the person comes back to the tab
        });
        panel.webview.onDidReceiveMessage((message) => this.receive(message));
        panel.onDidDispose(() => {
            this.panel = null;
            this.stopWatching();
        });
        return panel;
    }

    pageOf(webview, mediaUri) {
        const nonce = crypto.randomBytes(16).toString("hex");
        const urlOf = (name) => webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, name));
        const policy = "default-src 'none'; img-src " + webview.cspSource + "; style-src " + webview.cspSource + "; script-src 'nonce-" + nonce + "'";
        return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${policy}">
    <link rel="stylesheet" href="${urlOf("viewer.css")}">
</head>
<body>
    <script nonce="${nonce}" src="${urlOf("viewer.js")}"></script>
</body>
</html>`;
    }

    receive(message) {
        if (message.type === "ready") return this.onReady();
        if (message.type !== "copy") return;
        const uri = vscode.Uri.file(message.filePath);
        vscode.env.clipboard.writeText(vscode.workspace.asRelativePath(uri, false));
        vscode.window.setStatusBarMessage("Path copied", 3000);
    }

    send(pictures, isFirst) {
        if (!this.panel) return;
        const webview = this.panel.webview;
        this.panel.webview.postMessage({
            type: "pictures",
            isFirst,
            pictures: pictures.map(({ filePath, time }) => ({
                filePath,
                time,
                name: path.basename(filePath),
                folder: path.relative(this.folderPath, path.dirname(filePath)).split(path.sep).join("/"),
                // The time in the address: a picture written again under the same name is loaded again
                url: webview.asWebviewUri(vscode.Uri.file(filePath)) + "?" + Math.round(time)
            }))
        });
    }

    // *** NEW PICTURES

    watch() {
        this.stopWatching();
        const pattern = this.places.isDeep ? "**" : "*";
        this.watchers = this.places.folders.map((folder) => {
            const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(folder), pattern));
            const onChange = () => this.reloadLater();
            watcher.onDidCreate(onChange);
            watcher.onDidChange(onChange);
            watcher.onDidDelete(onChange);
            return watcher;
        });
    }

    reloadLater() {
        clearTimeout(this.reloadTimer);
        this.reloadTimer = setTimeout(async () => this.send(await listPictures(this.places), false), RELOAD_DELAY);
    }

    stopWatching() {
        clearTimeout(this.reloadTimer);
        this.watchers.forEach((watcher) => watcher.dispose());
        this.watchers = [];
    }

    dispose() {
        this.stopWatching();
        if (this.panel) this.panel.dispose();
    }
}

module.exports = { PictureViewer };
