/* Bismillah */

/*

Working Folders - the test, run inside VS Code (the command is in README.md)

It makes its own files in the opened folder, so open an EMPTY folder with it.
WORKING_FOLDERS_SHOW=seconds: the window stays open that long after the test, for a picture.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

const lines = [];
let failCount = 0;

const check = function (name, isOk, seen) {
    if (!isOk) failCount++;
    lines.push((isOk ? "PASS " : "FAIL ") + name + (isOk ? "" : " | seen: " + JSON.stringify(seen)));
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitUntil = async function (isTrue) {
    for (let i = 0; i < 60; i++) {
        if (await isTrue()) return true;
        await wait(100);
    }
    return false;
};

const testAll = async function (rootPath) {
    const at = (...names) => vscode.Uri.file(path.join(rootPath, ...names));
    const make = function (...names) {
        fs.mkdirSync(path.dirname(at(...names).fsPath), { recursive: true });
        fs.writeFileSync(at(...names).fsPath, "text");
    };
    ["file10.js", "file2.js", "node/deep/a.txt", ".DS_Store", "B.md"].forEach((name) => make("projects", "game", ...name.split("/")));
    make("projects", "site", "index.htm");
    make("other", "x.txt");

    const extension = vscode.extensions.getExtension("bugraozden.working-folders");
    const { list, view, askFolder, folderChoices, pageServers, pictureViewer } = await extension.activate();
    const run = (name, ...args) => vscode.commands.executeCommand("workingFolders." + name, ...args);
    const labels = (nodes) => nodes.map((node) => path.basename(node.uri.fsPath));
    const rowsOf = async (node) => labels(await list.getChildren(node));

    await list.setRoots([]);
    check("the list is empty at first", (await rowsOf()).length === 0);

    // Adding
    const choiceNames = async (text) => (await folderChoices(text)).map((one) => one.label.replace(/^\$\(\S+\) /, "").replace(/\\/g, "/"));
    const WINDOW = "Choose in a window...";
    const isSame = (seen, expected) => seen.join() === expected.join();
    const checkChoices = async function (text, expected) {
        const seen = await choiceNames(text);
        check("the choices of [" + text + "]", isSame(seen, expected), seen);
    };
    await checkChoices("projects/game", ["projects/game", WINDOW]);
    await checkChoices("  'projects/game/' ", ["projects/game", "projects/game/node", WINDOW]);
    await checkChoices(at("projects", "game").fsPath, ["projects/game", WINDOW]);
    await checkChoices("projects/s", ["projects/site", WINDOW]);
    await checkChoices("projects/game/B.md", ["No such folder. " + WINDOW]);
    await checkChoices("nothing/here", ["No such folder. " + WINDOW]);
    check("~ is the home folder", !(await choiceNames("~"))[0].startsWith("No such"), await choiceNames("~"));

    // The real box: Enter at once after a paste, then a row, then the row of the window
    const enter = () => vscode.commands.executeCommand("workbench.action.acceptSelectedQuickOpenItem");
    const paste = async function (text, pause) {
        const picker = askFolder(list);
        await wait(500);
        picker.value = text;
        await wait(pause);
        await enter();
    };
    for (const pause of [0, 5, 15, 30, 60, 120]) {
        await list.setRoots([]);
        await paste("projects/game", pause);
        await waitUntil(async () => (await rowsOf()).length > 0);
        check("a pasted path and Enter after " + pause + " ms adds that folder", (await rowsOf()).join() === "game", await rowsOf());
    }
    await paste("projects/si", 700);
    check("Enter adds the folder found", await waitUntil(async () => (await rowsOf()).join() === "game,site"), await rowsOf());
    await list.setRoots([]);
    vscode.window.showOpenDialog = async () => [at("projects", "game"), at("projects", "site")];
    await paste("nothing/here", 700);
    await waitUntil(async () => (await rowsOf()).length === 2);
    check("the window adds the chosen folders in their order", (await rowsOf()).join() === "game,site", await rowsOf());
    await paste("nothing/here", 700);
    await wait(500);
    check("a folder is not added twice", (await rowsOf()).length === 2, await rowsOf());
    vscode.window.showOpenDialog = async () => undefined;
    await paste("nothing/here", 700);
    await wait(500);
    check("a canceled dialog changes nothing", (await rowsOf()).length === 2);
    await run("addFromExplorer", at("other"), [at("other")]);
    check("the Explorer menu adds a folder", (await rowsOf()).join() === "game,site,other", await rowsOf());

    // The order
    const order = async () => (await rowsOf()).join();
    const drag = async function (fromIndex, target) {
        const dataTransfer = new vscode.DataTransfer();
        list.handleDrag([(await list.getChildren())[fromIndex]], dataTransfer);
        await list.handleDrop(target, dataTransfer);
    };
    const [firstRow, , lastRow] = await list.getChildren();
    await drag(0, lastRow);
    check("dragged down it takes the place of the last one", await order() === "site,other,game", await order());
    await drag(2, (await list.getChildren())[0]);
    check("dragged up it takes the place of the first one", await order() === "game,site,other", await order());
    await drag(0, undefined);
    check("dropped on the empty part it goes to the end", await order() === "site,other,game", await order());
    await drag(2, (await list.getChildren((await list.getChildren())[0]))[0]);
    check("dropped on a file it takes the place of the folder of that file", await order() === "game,site,other", await order());
    await drag(0, firstRow);
    check("dropped on itself nothing changes", await order() === "game,site,other", await order());
    const fileDrag = new vscode.DataTransfer();
    list.handleDrag([(await list.getChildren(firstRow))[1]], fileDrag);
    check("a file inside is not dragged into the order", !fileDrag.get("application/vnd.code.tree.workingfolders.tree"));

    // Rows
    const [game, site, other] = await list.getChildren();
    const gameRows = await rowsOf(game);
    check("folders first, numbers in order, .DS_Store hidden", gameRows.join() === "node,B.md,file2.js,file10.js", gameRows);
    check("the row says where the folder is", list.getTreeItem(game).description === "projects", list.getTreeItem(game).description);
    check("a folder at the top says nothing", !list.getTreeItem(other).description, list.getTreeItem(other).description);
    const node = (await list.getChildren(game))[0];
    check("the folders inside open too", (await rowsOf(node)).join() === "deep", await rowsOf(node));
    const file = (await list.getChildren(game))[2];
    check("a file opens with a click", list.getTreeItem(file).command.command === "vscode.open");

    // The page in the browser
    const page = (await list.getChildren(site))[0];
    check("only a page has the browser in its menu", list.getTreeItem(page).contextValue === "page" && list.getTreeItem(file).contextValue === "file");
    const pageUrl = await pageServers.urlOf(page);
    check("the address starts at the workspace folder", /^http:\/\/127\.0\.0\.1:55\d\d\/projects\/site\/index\.htm$/.test(pageUrl), pageUrl);
    const origin = new URL(pageUrl).origin;
    const answer = await fetch(pageUrl);
    check("the page comes as it is, nothing is put into it", await answer.text() === "text" && answer.headers.get("content-type").startsWith("text/html"));
    fs.writeFileSync(page.uri.fsPath, "new");
    check("a reload brings the new file", await (await fetch(pageUrl)).text() === "new");
    check("a folder gives its index page", await (await fetch(origin + "/projects/site")).text() === "new");
    const part = await fetch(pageUrl, { headers: { Range: "bytes=1-" } });
    check("a part of a file (sound, video)", part.status === 206 && await part.text() === "ew", part.status);
    check("a part out of the file", (await fetch(pageUrl, { headers: { Range: "bytes=9-" } })).status === 416);
    check("no file: 404", (await fetch(origin + "/nothing.js")).status === 404);
    fs.writeFileSync(path.join(path.dirname(rootPath), "outside.txt"), "secret");
    check("a file above the root is not given", (await fetch(origin + "/..%2Foutside.txt")).status === 403);
    const odd = at("projects", "site", "Çay #1 & ?.htm".replace("?", process.platform === "win32" ? "" : "?"));
    fs.writeFileSync(odd.fsPath, "odd");
    check("a name with odd letters", await (await fetch(await pageServers.urlOf({ uri: odd, rootUri: site.uri }))).text() === "odd");
    fs.rmSync(odd.fsPath);

    // The list of a folder
    const folderList = await (await fetch(origin + "/projects/game")).text();
    const listedNames = Array.from(folderList.matchAll(/title="([^"]*)"/g)).map((match) => match[1]).join();
    check("a folder without an index page gives its list, without the hidden files", listedNames === "B.md,file10.js,file2.js,node", listedNames);
    const listedDate = (/title="B\.md".*?class="date">([^<]*)/.exec(folderList) || [])[1];
    check("the list has the time of a file", new Date(listedDate).getTime() === Math.floor(fs.statSync(at("projects", "game", "B.md").fsPath).mtimeMs), listedDate);
    make("projects", "odd", "a&b #1.txt");
    const oddList = await (await fetch(origin + "/projects/odd/")).text();
    const oddLink = (/href="([^"]*)"/.exec(oddList) || [])[1];
    check("a name with odd letters in the list opens", oddList.includes("a&#38;b #1.txt") && (await fetch(new URL(oddLink, origin + "/projects/odd/"))).status === 200, oddLink);
    fs.rmSync(at("projects", "odd").fsPath, { recursive: true });

    // The start page
    let openedUrl = "";
    let errorText = "";
    vscode.env.openExternal = async (uri) => { openedUrl = uri.toString(true); return true; };
    const showErrorMessage = vscode.window.showErrorMessage;
    vscode.window.showErrorMessage = async (text) => { errorText = text; };
    const setStartPage = (value) => vscode.workspace.getConfiguration("workingFolders").update("startPage", value, vscode.ConfigurationTarget.Workspace);
    await run("openStartPage");
    check("no start page in the settings: it says so", openedUrl === "" && errorText.includes("workingFolders.startPage"), errorText);
    await setStartPage("projects/site/index.htm");
    await run("openStartPage");
    check("the home button opens the page of the setting, on the server without reload", openedUrl === pageUrl, openedUrl);
    openedUrl = "";
    await setStartPage("projects/site/gone.htm");
    await run("openStartPage");
    check("a start page that is not there: it says so", openedUrl === "" && errorText.includes("No such page: projects/site/gone.htm"), errorText);
    await setStartPage("projects/site/index.htm"); // WHY left on: the button is seen in the picture of the window
    vscode.window.showErrorMessage = showErrorMessage;

    // The pictures
    const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const makePicture = function (minutesAgo, ...names) {
        make(...names);
        fs.writeFileSync(at(...names).fsPath, PIXEL);
        const time = new Date(Date.now() - minutesAgo * 60000);
        fs.utimesSync(at(...names).fsPath, time, time);
    };
    makePicture(30, "shots", "game", "_screenshots", "z-old.png");
    makePicture(10, "shots", "game", "_screenshots", "sub", "b.JPG");
    makePicture(20, "shots", "site", "_screenshots", "a-middle.png");
    makePicture(1, "shots", "node_modules", "_screenshots", "not-mine.png");
    makePicture(1, "shots", "logo.png");
    makePicture(2, "plain", "one.png");
    makePicture(1, "plain", "deeper", "two.png");
    make("shots", "game", "_screenshots", "readme.md");
    const sent = [];
    const send = pictureViewer.send;
    pictureViewer.send = function (pictures, isFirst) {
        sent.push({ names: labels(pictures.map(({ filePath }) => ({ uri: vscode.Uri.file(filePath) }))).join(), isFirst });
        send.call(pictureViewer, pictures, isFirst);
    };
    const lastSent = () => sent[sent.length - 1] || {};
    await run("browsePictures", at("shots"));
    check("the pictures of every _screenshots folder, the newest first", lastSent().names === "b.JPG,a-middle.png,z-old.png" && lastSent().isFirst, sent);
    check("the tab has the name of the folder", pictureViewer.panel.title === "Screenshots: shots", pictureViewer.panel.title);
    makePicture(0, "shots", "site", "_screenshots", "new.png");
    check("a new picture comes into the list by itself", await waitUntil(() => lastSent().names === "new.png,b.JPG,a-middle.png,z-old.png") && !lastSent().isFirst, sent);
    fs.rmSync(at("shots", "game", "_screenshots", "z-old.png").fsPath);
    check("a deleted one leaves it", await waitUntil(() => lastSent().names === "new.png,b.JPG,a-middle.png"), sent);
    await run("browsePictures", { uri: at("shots", "game", "_screenshots", "sub") });
    check("a folder inside _screenshots", lastSent().names === "b.JPG", sent);
    await run("browsePictures", { uri: at("plain") });
    check("a folder without _screenshots gives its own pictures", lastSent().names === "one.png", sent);
    let told = "";
    vscode.window.showInformationMessage = async (text) => { told = text; };
    await run("browsePictures", { uri: at("other") });
    check("no picture: it says so and the tab stays", told === "No pictures in other." && lastSent().names === "one.png", told);
    pictureViewer.receive({ type: "copy", filePath: at("plain", "one.png").fsPath });
    check("the path of a picture is copied", await waitUntil(async () => (await vscode.env.clipboard.readText()) === "plain/one.png"), await vscode.env.clipboard.readText());
    pictureViewer.panel.dispose();
    check("a closed tab watches nothing", pictureViewer.panel === null && pictureViewer.watchers.length === 0);

    // The disk changes: the list follows
    await run("addFromExplorer", at("projects", "game", "node"), undefined);
    await vscode.commands.executeCommand(view.visible ? "workingFolders.refresh" : "workingFolders.tree.focus");
    let fired = [];
    const listener = list.onDidChangeTreeData((changed) => fired.push(changed ? changed.uri.fsPath : "all"));
    make("projects", "game", "new.txt");
    check("a new file on the disk refreshes only its folder",
        await waitUntil(() => fired.includes(game.uri.fsPath)) && !fired.includes("all"), fired);
    fired = [];
    make("projects", "game", "never", "opened", "x.txt");
    await wait(1500);
    fired = [];
    make("projects", "game", "never", "opened", "y.txt");
    await wait(1500);
    check("a folder that was never opened refreshes nothing", fired.length === 0, fired);
    fs.rmSync(at("projects", "game", "new.txt").fsPath);
    check("a deleted file refreshes its folder", await waitUntil(() => fired.includes(game.uri.fsPath)), fired);
    listener.dispose();

    // The right click menu
    let message = "";
    const typeName = function (name) {
        vscode.window.showInputBox = async function (options) {
            message = await options.validateInput(name);
            return message ? undefined : name;
        };
    };
    typeName("made.txt");
    await run("newFile", site);
    check("New File makes the file and opens it", fs.existsSync(at("projects", "site", "made.txt").fsPath)
        && await waitUntil(() => vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.fileName.endsWith("made.txt")));
    await run("newFile", site);
    check("a name that is there is refused", message.includes("already there"), message);
    typeName("folder");
    await run("newFolder", (await list.getChildren(site))[0]);
    check("New Folder on a file goes beside it", fs.existsSync(at("projects", "site", "folder").fsPath));
    typeName("a/b");
    await run("newFolder", site);
    check("a name with / is refused", message !== "", message);

    const rowNamed = async (parent, name) => (await list.getChildren(parent)).find((one) => one.uri.path.endsWith("/" + name));
    typeName("renamed.txt");
    await run("rename", await rowNamed(site, "made.txt"));
    check("Rename changes the name and the open editor follows", fs.existsSync(at("projects", "site", "renamed.txt").fsPath)
        && await waitUntil(() => vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.fileName.endsWith("renamed.txt")));
    typeName("node2");
    await run("rename", await rowNamed(game, "node"));
    check("a renamed folder that is in the list keeps its row",
        await waitUntil(async () => (await rowsOf()).join() === "game,site,other,node2"), await rowsOf());

    vscode.window.showWarningMessage = async () => undefined;
    await run("delete", await rowNamed(site, "renamed.txt"));
    check("a canceled delete deletes nothing", fs.existsSync(at("projects", "site", "renamed.txt").fsPath));
    vscode.window.showWarningMessage = async (text, options, button) => button;
    await run("delete", await rowNamed(site, "renamed.txt"));
    check("Move to Trash deletes the file", !fs.existsSync(at("projects", "site", "renamed.txt").fsPath));

    await run("copyPath", game);
    const copied = await vscode.env.clipboard.readText();
    check("Copy Path copies the path", copied.toLowerCase() === game.uri.fsPath.toLowerCase(), copied);
    const commands = await vscode.commands.getCommands(true);
    ["revealInExplorer", "revealFileInOS", "openInIntegratedTerminal", "copyRelativeFilePath"].forEach(function (name) {
        check("VS Code has the command " + name, commands.includes(name));
    });

    // Removing
    await run("remove", (await list.getChildren())[3]);
    check("x takes the row out, the folder stays on the disk", (await rowsOf()).join() === "game,site,other"
        && fs.existsSync(at("projects", "game", "node2").fsPath), await rowsOf());
    fs.rmSync(at("other").fsPath, { recursive: true });
    const lost = (await list.getChildren())[2];
    check("a folder that is gone says so", lost.kind === "missing" && list.getTreeItem(lost).description === "not found", lost.kind);

    await vscode.commands.executeCommand("workingFolders.tree.focus");
    await vscode.commands.executeCommand("list.focusFirst");
    await vscode.commands.executeCommand("list.expand");
    await wait(500);
};

const run = async function () {
    const rootPath = vscode.workspace.workspaceFolders[0].uri.fsPath;
    try {
        await testAll(rootPath);
    } catch (error) {
        check("no error", false, error.stack);
    }
    lines.push(failCount === 0 ? "ALL PASS" : failCount + " FAILED");
    fs.writeFileSync(path.join(rootPath, "working-folders-test.txt"), lines.join("\n") + "\n");
    await wait(Number(process.env.WORKING_FOLDERS_SHOW || 0) * 1000);
    if (failCount > 0) throw new Error(failCount + " failed");
};

module.exports = { run };
