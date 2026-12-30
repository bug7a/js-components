# Working Folders

A second explorer in the activity bar of VS Code. It shows only the folders you add to it, one under the other, with
everything inside them: the projects you work on now, without the long list of the whole repository.

- **Add:** the **+** at the top of the list: paste a path (`__projects/my-game`, a full path, `~/...`) and press Enter,
  or type and pick from the folders found, or choose in a window (more than one folder there). Or right click a folder
  in the Explorer: **Add to Working Folders**.
- **Remove:** the **x** at the end of its row. Only the list changes, the folder stays on the disk.
- **Order:** drag an added folder onto another one: it takes its place.
- **Open in Browser (No Auto Reload)**, right click on an `.htm` / `.html` file: the page opens in the browser and stays
  as it is while its files change, until you reload it yourself. A game can be played while it is being worked on. The
  address is `http://127.0.0.1:5515/...` until the window of VS Code is closed. A file the page loads later (a picture of
  the next level) is read from the disk at that moment.
  A folder without an `index.htm` shows the list of its files.
- **Your start page**, the house at the top of the list: a page of your own (links to your projects, a report) opens in the
  browser, on the same address without auto reload. Write its path into the setting `workingFolders.startPage`
  (`.vscode/settings.json`: `"workingFolders.startPage": "__projects/_page-list/index.htm"`). No setting: no button.
- **Browse Screenshots**, the camera at the end of a row or the right click of any folder (in the Explorer too): the
  pictures of the `_screenshots` folders in it, at any depth, in one tab. The newest is shown first.
  - Older: left, down, space or the wheel (hold the key to go fast). Newer: right, up or the wheel. Home: the newest.
  - A click shows the picture in its real size, one more click fits it. `C` copies its path.
  - A new picture comes into the list by itself ("Newer (1)"); the picture on the screen is not changed.
  - A folder without a `_screenshots` folder shows the pictures directly in it.
- **Right click** a file or a folder: new file, new folder, rename, move to trash, copy the path, show it in the
  Explorer or the Finder, open a terminal there.
- The list is kept for each workspace on this computer. It is not written into the project, so it never goes to git.
- What `files.exclude` hides in the Explorer is hidden here too. A folder you added yourself is always shown: hide the
  long list from the Explorer with `files.exclude` and keep the folders you need here.

## Install

```
code --install-extension working-folders-0.4.0.vsix
```

## Build and test

```
vsce package
code --extensionDevelopmentPath=<this folder> --extensionTestsPath=<this folder>/test/index.js \
     --user-data-dir=<an empty folder> --disable-extensions <an empty folder>
```

The test writes its result into `working-folders-test.txt` in the opened folder.
