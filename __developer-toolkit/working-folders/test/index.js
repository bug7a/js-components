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
    const { list, view, askFolder, folderChoices } = await extension.activate();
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
    await paste("projects/game", 0);
    check("a pasted path and Enter at once adds that folder", await waitUntil(async () => (await rowsOf()).join() === "game"), await rowsOf());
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
