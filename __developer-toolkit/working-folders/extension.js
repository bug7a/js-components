/* Bismillah */

/*

Working Folders - VS Code extension - v0.4.0

- An icon in the activity bar opens a list like the Explorer, with only the folders the user added to it.
- "+" asks for a folder: a pasted path, a row of the folders found, or a window (or right click a folder in the
  Explorer); "x" takes one out of the list (the disk is not touched).
- The list is kept in the workspace state of VS Code: one list for each workspace, not written into the project.
- The added folders are put in order by dragging them.
- "Open in Browser (No Auto Reload)" on a page: lib/server.js gives the files until the window of VS Code is closed.
- The home button at the top opens the page of the setting workingFolders.startPage in the same way (no setting: no button).
- "Browse Screenshots" on a folder: a tab with the pictures of its _screenshots folders, the newest first
  (lib/picture-viewer.js).
- The files are read when a folder is opened; a watcher for each added folder reads again only what changed.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const vscode = require("vscode");
const os = require("os");
const path = require("path");
const { startServer } = require("./lib/server");
const { PictureViewer } = require("./lib/picture-viewer");

const VIEW_ID = "workingFolders.tree";
const DRAG_TYPE = "application/vnd.code.tree.workingfolders.tree"; // the name VS Code gives to the rows of this view
const ROOTS_KEY = "workingFolders.roots"; // the added folders, uri texts
const REFRESH_DELAY = 300; // ms: a build that writes many files is one refresh
const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

// *** NAMES AND PATHS

const nameOf = function (uri) {
    return uri.path.split("/").filter(Boolean).pop() || uri.path;
};

const parentOf = function (uri) {
    return vscode.Uri.joinPath(uri, "..");
};

const withoutEndSlash = function (uri) {
    return uri.with({ path: uri.path.replace(/(.)\/+$/, "$1") });
};

const exists = async function (uri) {
    try {
        await vscode.workspace.fs.stat(uri);
        return true;
    } catch (error) {
        return false;
    }
};

// The globs of files.exclude: ** / * ? {a,b}
const globToRegExp = function (glob) {
    const source = glob.replace(/\*\*\/|\*\*|[*?{},]|[.+^$()|[\]\\]/g, function (part) {
        if (part === "**/") return "(?:.*/)?";
        if (part === "**") return ".*";
        if (part === "*") return "[^/]*";
        if (part === "?") return "[^/]";
        if (part === "{") return "(?:";
        if (part === "}") return ")";
        if (part === ",") return "|";
        return "\\" + part;
    });
    return new RegExp("^" + source + "$");
};

const excludePatternsOf = function (uri) {
    const excludes = vscode.workspace.getConfiguration("files", uri).get("exclude") || {};
    return Object.keys(excludes).filter((glob) => excludes[glob] === true).map(globToRegExp);
};

// *** THE LIST

class WorkingFolders {

    constructor(state) {
        this.state = state;
        this.nodes = new Map(); // id -> node. WHY: VS Code refreshes a row only with the same object it got before
        this.watchers = new Map(); // uri text of a root -> its watcher
        this.changedNodes = new Set();
        this.refreshTimer = null;
        this.dragMimeTypes = [DRAG_TYPE];
        this.dropMimeTypes = [DRAG_TYPE];
        this.changeEvent = new vscode.EventEmitter();
        this.onDidChangeTreeData = this.changeEvent.event;
        this.watchRoots();
    }

    get roots() {
        return this.state.get(ROOTS_KEY, []);
    }

    async setRoots(roots) {
        await this.state.update(ROOTS_KEY, roots);
        this.watchRoots();
        this.refresh();
    }

    async add(uris) {
        const roots = this.roots;
        const added = uris.map((uri) => withoutEndSlash(uri).toString()).filter((text) => !roots.includes(text));
        if (added.length > 0) await this.setRoots(roots.concat(added));
        return added.length;
    }

    remove(node) {
        return this.setRoots(this.roots.filter((text) => text !== node.uri.toString()));
    }

    // The dragged folder takes the place of the one it is dropped on; on the empty part it goes to the end
    async move(text, targetText) {
        const roots = this.roots;
        const targetIndex = targetText ? roots.indexOf(targetText) : roots.length - 1;
        if (!roots.includes(text) || targetIndex < 0 || roots[targetIndex] === text) return;
        const others = roots.filter((one) => one !== text);
        others.splice(targetIndex, 0, text);
        await this.setRoots(others);
    }

    handleDrag([node], dataTransfer) {
        const isRoot = node.kind === "root" || node.kind === "missing";
        if (isRoot) dataTransfer.set(DRAG_TYPE, new vscode.DataTransferItem(node.uri.toString()));
    }

    // Dropped on a row inside an open folder: that folder is the target
    async handleDrop(targetNode, dataTransfer) {
        const item = dataTransfer.get(DRAG_TYPE);
        if (item) await this.move(await item.asString(), targetNode && targetNode.rootUri.toString());
    }

    // A folder of the list (or one above it) got a new name in VS Code: its row stays
    async followRenames(files) {
        let roots = this.roots;
        files.forEach(function ({ oldUri, newUri }) {
            const oldText = oldUri.toString();
            roots = roots.map(function (text) {
                const isInside = text === oldText || text.startsWith(oldText + "/");
                return isInside ? newUri.toString() + text.slice(oldText.length) : text;
            });
        });
        if (roots.join("\n") !== this.roots.join("\n")) await this.setRoots(roots);
    }

    refresh() {
        this.changeEvent.fire(undefined);
    }

    // *** WATCHERS

    watchRoots() {
        const roots = this.roots;
        this.watchers.forEach((watcher, text) => {
            if (roots.includes(text)) return;
            watcher.dispose();
            this.watchers.delete(text);
        });
        roots.forEach((text) => {
            if (!this.watchers.has(text)) this.watchers.set(text, this.watch(vscode.Uri.parse(text)));
        });
    }

    watch(rootUri) {
        const pattern = new vscode.RelativePattern(rootUri, "**");
        const watcher = vscode.workspace.createFileSystemWatcher(pattern, false, true, false);
        const onChange = (uri) => this.refreshLater(rootUri, uri);
        watcher.onDidCreate(onChange);
        watcher.onDidDelete(onChange);
        return watcher;
    }

    refreshLater(rootUri, changedUri) {
        const isRoot = changedUri.toString() === rootUri.toString();
        const node = isRoot ? undefined : this.nodes.get(this.idOf(rootUri, parentOf(changedUri)));
        if (!isRoot && !node) return; // a folder that was never opened in the list
        this.changedNodes.add(node);
        if (this.refreshTimer) return;
        this.refreshTimer = setTimeout(() => {
            this.refreshTimer = null;
            const changed = Array.from(this.changedNodes);
            this.changedNodes.clear();
            if (changed.includes(undefined)) return this.refresh();
            changed.forEach((changedNode) => this.changeEvent.fire(changedNode));
        }, REFRESH_DELAY);
    }

    // *** ROWS

    // WHY the root is in the id: a folder and one inside it may both be in the list
    idOf(rootUri, uri) {
        return rootUri.toString() + "|" + uri.toString();
    }

    nodeOf(rootUri, uri, kind) {
        const id = this.idOf(rootUri, uri);
        const node = this.nodes.get(id) || { id, rootUri, uri };
        node.kind = kind;
        this.nodes.set(id, node);
        return node;
    }

    async getChildren(node) {
        if (!node) return this.rootNodes();
        let entries = [];
        try {
            entries = await vscode.workspace.fs.readDirectory(node.uri);
        } catch (error) {
            return []; // deleted a moment ago: its watcher refreshes the row above
        }
        const excludes = excludePatternsOf(node.uri);
        const children = entries.map(([name, type]) => {
            const isFolder = (type & vscode.FileType.Directory) !== 0; // a link to a folder is a folder too
            return this.nodeOf(node.rootUri, vscode.Uri.joinPath(node.uri, name), isFolder ? "folder" : "file");
        }).filter(function (child) {
            const relativePath = vscode.workspace.asRelativePath(child.uri, false);
            return !excludes.some((pattern) => pattern.test(relativePath));
        });
        return children.sort(function (a, b) {
            if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
            return nameCollator.compare(nameOf(a.uri), nameOf(b.uri));
        });
    }

    rootNodes() {
        return Promise.all(this.roots.map(async (text) => {
            const uri = vscode.Uri.parse(text);
            return this.nodeOf(uri, uri, (await exists(uri)) ? "root" : "missing");
        }));
    }

    getTreeItem(node) {
        const isOpenable = node.kind === "root" || node.kind === "folder";
        const states = vscode.TreeItemCollapsibleState;
        const item = new vscode.TreeItem(node.uri, isOpenable ? states.Collapsed : states.None);
        item.id = node.id;
        const isPage = node.kind === "file" && /\.html?$/i.test(node.uri.path);
        item.contextValue = isPage ? "page" : node.kind;
        if (node.kind === "root") {
            const parentPath = vscode.workspace.asRelativePath(parentOf(node.uri), false);
            const isInWorkspaceRoot = vscode.workspace.getWorkspaceFolder(node.uri) && parentPath === parentOf(node.uri).fsPath;
            if (!isInWorkspaceRoot) item.description = parentPath;
        }
        if (node.kind === "missing") {
            item.description = "not found";
            item.iconPath = new vscode.ThemeIcon("warning");
        }
        if (node.kind === "file") {
            item.command = { command: "vscode.open", title: "Open", arguments: [node.uri] };
        }
        return item;
    }

    dispose() {
        clearTimeout(this.refreshTimer);
        this.watchers.forEach((watcher) => watcher.dispose());
        this.changeEvent.dispose();
    }
}

// *** WHAT THE MENUS DO

const workspacePath = function () {
    const folder = (vscode.workspace.workspaceFolders || [])[0];
    return folder ? folder.uri.fsPath : os.homedir();
};

const chooseInWindow = async function (list) {
    const uris = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: true,
        defaultUri: vscode.Uri.file(workspacePath()),
        openLabel: "Add",
        title: "Add to Working Folders"
    });
    if (uris) await list.add(uris);
};

// A pasted path: from the root of the project, a full one, with ~, in quotes, or as a terminal writes its spaces ("\ ")
const fullPathOf = function (text) {
    let typed = text.trim().replace(/^(["'])(.*)\1$/, "$2");
    if (process.platform !== "win32") typed = typed.replace(/\\(.)/g, "$1");
    if (/^~(?=$|[/\\])/.test(typed)) typed = os.homedir() + typed.slice(1);
    return path.resolve(workspacePath(), typed);
};

const folderNamesIn = async function (folderPath) {
    try {
        const entries = await vscode.workspace.fs.readDirectory(vscode.Uri.file(folderPath));
        const folders = entries.filter(([, type]) => (type & vscode.FileType.Directory) !== 0);
        return folders.map(([name]) => name).sort(nameCollator.compare);
    } catch (error) {
        return []; // no such folder
    }
};

const isFolder = async function (folderPath) {
    try {
        const stat = await vscode.workspace.fs.stat(vscode.Uri.file(folderPath));
        return (stat.type & vscode.FileType.Directory) !== 0;
    } catch (error) {
        return false;
    }
};

// The rows under the typed path: the folder itself, then the folders it can go on with
const folderChoices = async function (text) {
    const fullPath = fullPathOf(text);
    const isInside = text.trim() === "" || /[/\\]["']?$/.test(text.trim());
    const parentPath = isInside ? fullPath : path.dirname(fullPath);
    const typedName = isInside ? "" : path.basename(fullPath).toLowerCase();
    const paths = (await folderNamesIn(parentPath))
        .filter((name) => name.toLowerCase().includes(typedName))
        .map((name) => path.join(parentPath, name))
        .filter((folderPath) => folderPath !== fullPath);
    if (text.trim() !== "" && await isFolder(fullPath)) paths.unshift(fullPath);

    // WHY alwaysShow: VS Code would filter the rows once more with the whole typed text
    const choices = paths.map((folderPath) => ({
        label: "$(folder) " + vscode.workspace.asRelativePath(folderPath, false),
        folderPath,
        typedText: text,
        alwaysShow: true
    }));
    const windowLabel = (paths.length > 0 ? "" : "No such folder. ") + "Choose in a window...";
    return choices.concat({ label: "$(folder-opened) " + windowLabel, folderPath: "", typedText: text, alwaysShow: true });
};

const askFolder = function (list) {
    const picker = vscode.window.createQuickPick();
    const listChoices = async function () {
        const text = picker.value;
        const choices = await folderChoices(text);
        if (text !== picker.value) return; // typed on while the disk was read
        picker.items = choices;
    };
    picker.title = "Add to Working Folders";
    picker.placeholder = "Paste or type a path, Ex: __projects/my-game";
    picker.onDidChangeValue(listChoices);
    picker.onDidHide(() => picker.dispose());
    picker.onDidAccept(async function () {
        // WHY: with Enter right after a paste the active row is still one of the text before it, also for a moment
        // after the new rows are given to VS Code
        const activeChoice = picker.activeItems[0];
        const isOfThisText = activeChoice && activeChoice.typedText === picker.value;
        const choice = isOfThisText ? activeChoice : (await folderChoices(picker.value))[0];
        picker.hide();
        if (choice.folderPath) return list.add([vscode.Uri.file(choice.folderPath)]);
        await chooseInWindow(list);
    });
    listChoices();
    picker.show();
    return picker;
};

const addFromExplorer = async function (list, uri, selectedUris) {
    const uris = selectedUris && selectedUris.length > 0 ? selectedUris : [uri];
    const stats = await Promise.all(uris.map((one) => vscode.workspace.fs.stat(one)));
    const folders = uris.filter((one, index) => (stats[index].type & vscode.FileType.Directory) !== 0);
    const addedCount = await list.add(folders);
    const message = addedCount > 0 ? "Added to Working Folders" : "Already in Working Folders";
    vscode.window.setStatusBarMessage(message, 3000);
};

const askName = function (folderUri, options) {
    const oldName = options.value || "";
    return vscode.window.showInputBox(Object.assign({
        validateInput: async function (name) {
            if (!name.trim()) return "Write a name.";
            if (/[/\\]/.test(name)) return "A name without / and \\.";
            if (name === "." || name === "..") return "Write another name.";
            // WHY: on a Mac "Readme" and "readme" are the same file, and that change is allowed
            if (name.toLowerCase() === oldName.toLowerCase()) return "";
            return (await exists(vscode.Uri.joinPath(folderUri, name))) ? name + " is already there." : "";
        }
    }, options));
};

const create = async function (node, isNewFolder) {
    const folderUri = node.kind === "file" ? parentOf(node.uri) : node.uri;
    const title = (isNewFolder ? "New folder in " : "New file in ") + nameOf(folderUri);
    const name = await askName(folderUri, { title });
    if (!name) return;
    const uri = vscode.Uri.joinPath(folderUri, name);
    if (isNewFolder) return vscode.workspace.fs.createDirectory(uri);
    await vscode.workspace.fs.writeFile(uri, new Uint8Array());
    await vscode.commands.executeCommand("vscode.open", uri);
};

const rename = async function (node) {
    const oldName = nameOf(node.uri);
    const dotIndex = node.kind === "file" ? oldName.lastIndexOf(".") : -1;
    const name = await askName(parentOf(node.uri), {
        title: "Rename " + oldName,
        value: oldName,
        valueSelection: [0, dotIndex > 0 ? dotIndex : oldName.length]
    });
    if (!name || name === oldName) return;
    // WHY an edit, not fs.rename: the open editors of the file go to the new name
    const edit = new vscode.WorkspaceEdit();
    edit.renameFile(node.uri, vscode.Uri.joinPath(parentOf(node.uri), name));
    const isRenamed = await vscode.workspace.applyEdit(edit);
    if (!isRenamed) vscode.window.showErrorMessage("Could not rename " + oldName + ".");
};

const moveToTrash = async function (node) {
    const TRASH = "Move to Trash";
    const detail = node.kind === "folder" ? "The folder and everything in it is moved to the trash." : "";
    const answer = await vscode.window.showWarningMessage("Delete " + nameOf(node.uri) + "?", { modal: true, detail }, TRASH);
    if (answer === TRASH) await vscode.workspace.fs.delete(node.uri, { recursive: true, useTrash: true });
};

// One server for each workspace folder, until the window of VS Code is closed
class PageServers {

    constructor() {
        this.servers = new Map(); // root path -> promise of its server
    }

    // The address of a page. WHY from the workspace folder: a page loads files of the folders above it (../../basic/)
    async urlOf(node) {
        const workspaceFolder = vscode.workspace.getWorkspaceFolder(node.uri);
        const rootPath = (workspaceFolder ? workspaceFolder.uri : node.rootUri).fsPath;
        if (!this.servers.has(rootPath)) this.servers.set(rootPath, startServer(rootPath));
        try {
            return (await this.servers.get(rootPath)).urlOf(node.uri.fsPath);
        } catch (error) {
            this.servers.delete(rootPath); // the next try starts it again
            throw error;
        }
    }

    dispose() {
        this.servers.forEach((promise) => promise.then((server) => server.close(), () => {}));
    }
}

const openInBrowser = async function (pageServers, node) {
    await vscode.env.openExternal(vscode.Uri.parse(await pageServers.urlOf(node)));
};

// The page of the setting, for the home button
const openStartPage = async function (pageServers) {
    const pagePath = vscode.workspace.getConfiguration("workingFolders").get("startPage", "").trim();
    if (!pagePath) throw new Error("Write the path of a page into the setting workingFolders.startPage.");
    const uri = vscode.Uri.file(fullPathOf(pagePath));
    if (!(await exists(uri))) throw new Error("No such page: " + pagePath + " (the setting workingFolders.startPage).");
    await openInBrowser(pageServers, { uri, rootUri: parentOf(uri) });
};

// *** START

const activate = function (context) {
    const list = new WorkingFolders(context.workspaceState);
    const view = vscode.window.createTreeView(VIEW_ID, {
        treeDataProvider: list,
        dragAndDropController: list,
        showCollapseAll: true
    });

    const pageServers = new PageServers();
    const pictureViewer = new PictureViewer(context.extensionUri);

    const addCommand = function (name, run) {
        const runAndTell = async function (...args) {
            try {
                await run(...args);
            } catch (error) {
                vscode.window.showErrorMessage("Working Folders: " + error.message);
            }
        };
        context.subscriptions.push(vscode.commands.registerCommand("workingFolders." + name, runAndTell));
    };
    // The commands VS Code already has, run for a row of the list
    const addBuiltInCommand = function (name, builtInCommand) {
        addCommand(name, (node) => vscode.commands.executeCommand(builtInCommand, node.uri));
    };

    addCommand("add", () => askFolder(list));
    addCommand("addFromExplorer", (uri, selectedUris) => addFromExplorer(list, uri, selectedUris));
    addCommand("remove", (node) => list.remove(node));
    addCommand("refresh", () => list.refresh());
    addCommand("openInBrowser", (node) => openInBrowser(pageServers, node));
    addCommand("openStartPage", () => openStartPage(pageServers));
    // From a row of the list (a node) or from the Explorer (a uri)
    addCommand("browsePictures", async function (nodeOrUri) {
        const uri = nodeOrUri.uri || nodeOrUri;
        const count = await pictureViewer.open(uri.fsPath);
        if (count === 0) vscode.window.showInformationMessage("No pictures in " + nameOf(uri) + ".");
    });
    addCommand("newFile", (node) => create(node, false));
    addCommand("newFolder", (node) => create(node, true));
    addCommand("rename", rename);
    addCommand("delete", moveToTrash);
    addBuiltInCommand("revealInExplorer", "revealInExplorer");
    addBuiltInCommand("revealInOS", "revealFileInOS");
    addBuiltInCommand("openInTerminal", "openInIntegratedTerminal");
    addBuiltInCommand("copyPath", "copyFilePath");
    addBuiltInCommand("copyRelativePath", "copyRelativeFilePath");

    context.subscriptions.push(
        list,
        view,
        pageServers,
        pictureViewer,
        vscode.workspace.onDidRenameFiles((event) => list.followRenames(event.files)),
        vscode.workspace.onDidChangeConfiguration(function (event) {
            if (event.affectsConfiguration("files.exclude")) list.refresh();
        })
    );
    return { list, view, askFolder, folderChoices, pageServers, pictureViewer }; // for the test
};

module.exports = { activate };
