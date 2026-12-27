# Working Folders

A second explorer in the activity bar of VS Code. It shows only the folders you add to it, one under the other, with
everything inside them: the projects you work on now, without the long list of the whole repository.

- **Add:** the **+** at the top of the list: paste a path (`__projects/my-game`, a full path, `~/...`) and press Enter,
  or type and pick from the folders found, or choose in a window (more than one folder there). Or right click a folder
  in the Explorer: **Add to Working Folders**.
- **Remove:** the **x** at the end of its row. Only the list changes, the folder stays on the disk.
- **Right click** a file or a folder: new file, new folder, rename, move to trash, copy the path, show it in the
  Explorer or the Finder, open a terminal there.
- The list is kept for each workspace on this computer. It is not written into the project, so it never goes to git.
- What `files.exclude` hides in the Explorer is hidden here too. A folder you added yourself is always shown: hide the
  long list from the Explorer with `files.exclude` and keep the folders you need here.

## Install

```
code --install-extension working-folders-0.1.0.vsix
```

## Build and test

```
vsce package
code --extensionDevelopmentPath=<this folder> --extensionTestsPath=<this folder>/test/index.js \
     --user-data-dir=<an empty folder> --disable-extensions <an empty folder>
```

The test writes its result into `working-folders-test.txt` in the opened folder.
