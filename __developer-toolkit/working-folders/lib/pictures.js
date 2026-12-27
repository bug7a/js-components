/* Bismillah */

/*

Working Folders - finds the pictures of a folder, the newest first

- The pictures of a project are in its _screenshots folders, at any depth (game/rust-and-riddle/_screenshots): all of
  them are one list. A folder without one gives the pictures that are directly in it.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");

const PICTURE_FOLDER = "_screenshots";
const SKIPPED_FOLDERS = [".git", "node_modules", "target"]; // big, and never with a screenshot of the project
const PICTURE_TYPES = ["png", "jpg", "jpeg", "webp", "gif", "avif", "svg"];

const isPicture = function (name) {
    return !name.startsWith(".") && PICTURE_TYPES.includes(path.extname(name).slice(1).toLowerCase());
};

const entriesOf = async function (folderPath) {
    try {
        return await fs.promises.readdir(folderPath, { withFileTypes: true });
    } catch (error) {
        return []; // deleted a moment ago, or not allowed
    }
};

const subfoldersOf = async function (folderPath) {
    const entries = await entriesOf(folderPath);
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
};

const findPictureFolders = async function (folderPath) {
    if (path.basename(folderPath) === PICTURE_FOLDER) return [folderPath];
    const names = (await subfoldersOf(folderPath)).filter((name) => !SKIPPED_FOLDERS.includes(name));
    const found = await Promise.all(names.map((name) => findPictureFolders(path.join(folderPath, name))));
    return found.flat();
};

const filesIn = async function (folderPath, isDeep) {
    const entries = await entriesOf(folderPath);
    const files = entries.filter((entry) => entry.isFile() && isPicture(entry.name)).map((entry) => path.join(folderPath, entry.name));
    if (!isDeep) return files;
    const folders = entries.filter((entry) => entry.isDirectory());
    const deeper = await Promise.all(folders.map((entry) => filesIn(path.join(folderPath, entry.name), true)));
    return files.concat(deeper.flat());
};

// Where the pictures of a folder are: { folders, isDeep }
const findPicturePlaces = async function (folderPath) {
    const folders = await findPictureFolders(folderPath);
    const isInside = folderPath.split(path.sep).includes(PICTURE_FOLDER);
    if (folders.length > 0) return { folders, isDeep: true };
    return { folders: [folderPath], isDeep: isInside };
};

// [{ filePath, time }], the newest first. WHY the time of the file: many names have only the day in them.
const listPictures = async function ({ folders, isDeep }) {
    const files = (await Promise.all(folders.map((folder) => filesIn(folder, isDeep)))).flat();
    const pictures = await Promise.all(files.map(async function (filePath) {
        try {
            return { filePath, time: (await fs.promises.stat(filePath)).mtimeMs };
        } catch (error) {
            return null; // deleted a moment ago
        }
    }));
    return pictures.filter(Boolean).sort(function (a, b) {
        return b.time - a.time || (a.filePath < b.filePath ? 1 : -1);
    });
};

module.exports = { findPicturePlaces, listPictures };
