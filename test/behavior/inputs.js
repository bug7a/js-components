/* Bismillah */

/*
BEHAVIOR TESTS: INPUTS
The tests of test/behavior-test.htm for fields and inputs (TextField and its fields, Slider, Stepper, SearchInput, FilePicker, PropertyPanel...).
Every check is a bug that was found and fixed, written as its repro. A new test of a component goes into the
file of its group (the category of the component in index/catalog.js). The page loads every file, then runs
the tests in this order; its helpers (test, check, wait, key, pointer, findByText...) are there.

Started Date: November 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0
*/

"use strict";

// *** SORTABLE LIST (comp/sortable-list.js)

test("SortableList: after a touch drag the next tap works", async function () {
    const clicks = [];
    const list = SortableList({ width: 300, height: 300, dragBy: "row", items: ["One", "Two", "Three"], onItemClick: function (self, item) { clicks.push(item); } });
    await wait(50);
    const label = findByText("One", list.elem);
    const rect = label.getBoundingClientRect();
    const x = rect.left + 5;
    const y = rect.top + rect.height / 2;
    pointer(label, "pointerdown", x, y, "touch");
    for (let i = 1; i <= 8; i++) {
        pointer(document, "pointermove", x, y + i * 10, "touch");
        await wait(16);
    }
    pointer(document, "pointerup", x, y + 80, "touch");
    await wait(400);
    findByText("Three", list.elem).click(); // the next real tap
    check("SortableList: after a touch drag the next tap works", clicks.length === 1, "clicks: " + clicks.length);
    list.remove();
});

test("SortableList: a drag puts a row at the very top and at the very bottom (also a taller row)", async function () {
    const list = SortableList({ width: 300, height: "auto", dragBy: "row", items: ["One", { key: "Two", text: "Two", description: "A taller row" }, "Three", "Four"] });
    await wait(50);
    // The pointer goes far past the edge of the list: the row stops at the edge.
    const dragRow = async function (text, distance) {
        const label = findByText(text, list.elem);
        const rect = label.getBoundingClientRect();
        const x = rect.left + 5;
        const y = rect.top + rect.height / 2;
        pointer(label, "pointerdown", x, y, "touch");
        for (let i = 1; i <= 10; i++) {
            pointer(document, "pointermove", x, y + distance * i / 10, "touch");
            await wait(16);
        }
        pointer(document, "pointerup", x, y + distance, "touch");
        await wait(400);
    };
    await dragRow("Three", -300);
    const afterUp = list.getKeys().join(",");
    await dragRow("Two", 300);
    const afterDown = list.getKeys().join(",");
    check("SortableList: a drag puts a row at the very top and at the very bottom (also a taller row)", afterUp === "Three,One,Two,Four" && afterDown === "Three,One,Four,Two", "after the drag up: " + afterUp + ", after the drag down: " + afterDown);
    list.remove();
});

// *** SELECT FILE (comp/file-picker.js)

test("FilePicker: a low zone hides what does not fit, first the icon, and no text is squeezed", async function () {
    const isShown = (object) => object.elem.offsetHeight > 0;
    const getShown = function (select) {
        return [select.icon, select.title, select.desc, select.hint].map((object) => (isShown(object) ? 1 : 0)).join("");
    };
    const params = { accept: "image/*" };
    const tall = FilePicker({ ...params, zoneHeight: 170 });
    const noIcon = FilePicker({ ...params, zoneHeight: 110 });
    const noHint = FilePicker({ ...params, zoneHeight: 70 });
    const onlyTitle = FilePicker({ ...params, zoneHeight: 40 });
    await wait(50);
    const results = [tall, noIcon, noHint, onlyTitle].map(getShown);
    const titleHeights = [tall, onlyTitle].map((select) => select.title.elem.offsetHeight);
    const titleRect = onlyTitle.title.elem.getBoundingClientRect();
    const zoneRect = onlyTitle.zone.elem.getBoundingClientRect();
    check("FilePicker: a low zone hides what does not fit, first the icon, and no text is squeezed",
        results.join() === "1111,0111,0110,0100" && titleHeights[0] === titleHeights[1]
            && titleRect.top >= zoneRect.top && titleRect.bottom <= zoneRect.bottom,
        results.join() + " | " + titleHeights.join());
    [tall, noIcon, noHint, onlyTitle].forEach((select) => select.remove());
});

test("FilePicker: iconSvg puts an icon of the page; animated: 1 lifts it while a file is dragged over, animated: 0 writes nothing", async function () {
    const ownIcon = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor"/></svg>';
    const own = FilePicker({ iconSvg: ownIcon, animated: 1 });
    const still = FilePicker({});
    const hasOwnIcon = own.icon.elem.querySelector("circle") != null;
    own.zone.elem.dispatchEvent(new DragEvent("dragenter", { bubbles: true, dataTransfer: new DataTransfer() }));
    still.zone.elem.dispatchEvent(new DragEvent("dragenter", { bubbles: true, dataTransfer: new DataTransfer() }));
    await wait(80);
    const ownTransform = own.icon.elem.style.transform;
    const stillLook = still.icon.elem.style.transform + still.icon.elem.style.transition;
    own.setIconSvg("");
    const isUploadIconBack = own.icon.elem.querySelector("circle") == null && own.icon.elem.querySelectorAll("path").length === 2;
    check("FilePicker: iconSvg puts an icon of the page; animated: 1 lifts it while a file is dragged over, animated: 0 writes nothing",
        hasOwnIcon && ownTransform.indexOf("translateY(-") === 0 && stillLook === "" && isUploadIconBack,
        hasOwnIcon + " | " + ownTransform + " | " + stillLook + " | " + isUploadIconBack);
    [own, still].forEach((select) => select.remove());
});

test("FilePicker: iconFile puts a picture in the place of the icon; setIcon(\"\") brings the svg back", async function () {
    const picture = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="red"/></svg>');
    const select = FilePicker({ iconFile: picture, iconSvg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>' });
    const image = select.icon.elem.querySelector("img");
    const hasPicture = (image != null && image.getAttribute("src") === picture && select.icon.elem.querySelector("svg") == null);
    select.setIcon("");
    const hasOwnSvgAgain = (select.icon.elem.querySelector("img") == null && select.icon.elem.querySelector("circle") != null);
    select.remove();
    check("FilePicker: iconFile puts a picture in the place of the icon; setIcon(\"\") brings the svg back", hasPicture && hasOwnSvgAgain,
        "picture: " + hasPicture + ", the svg of the page again: " + hasOwnSvgAgain);
});

test("FilePicker: the same file again does not call onChange", async function () {
    let changes = 0;
    const select = FilePicker({ multiple: 1, onChange: function () { changes++; } });
    const drop = function (names) {
        const transfer = new DataTransfer();
        names.forEach(function (name) { transfer.items.add(new File(["x"], name, { type: "text/plain", lastModified: 1 })); });
        select.zone.elem.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
    };
    drop(["a.txt"]);
    drop(["a.txt"]);
    check("FilePicker: the same file again does not call onChange", changes === 1, "onChange: " + changes);
    select.remove();
});

test("FilePicker: a file of a program is a plain object with its path; the row shows its name", async function () {
    const path = "/Users/ada/photos/sea.png";
    const dot = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    const select = FilePicker({ multiple: 1 });
    select.addFiles([
        { name: "sea.png", path: path, size: 2048, type: "image/png", lastModified: 5 },
        { name: "dot.gif", path: "/Users/ada/dot.gif", size: 40, type: "image/gif", lastModified: 5, previewAddress: dot },
    ]);
    const details = select.getFileDetails();
    const rows = select.list.elem.innerText;
    const pictures = select.list.elem.querySelectorAll("img");
    const isRight = details.length === 2 && details[0].path === path && !("file" in details[0])
        && rows.includes("sea.png") && !rows.includes("/Users/ada")
        && pictures.length === 1 && pictures[0].src === dot;
    check("FilePicker: a file of a program is a plain object with its path; the row shows its name", isRight,
        JSON.stringify(details[0]) + " | " + rows + " | pictures: " + pictures.length);
    select.remove();
});

test("FilePicker: onOpenDialog opens the dialog of a program in the place of the dialog of the page", async function () {
    let asked = 0;
    let pageDialogs = 0;
    const select = FilePicker({ onOpenDialog: function () { asked++; } });
    select.input.addEventListener("click", function (event) {
        pageDialogs++;
        event.preventDefault();
    });
    select.zone.elem.click();
    select.open();
    check("FilePicker: onOpenDialog opens the dialog of a program in the place of the dialog of the page",
        asked === 2 && pageDialogs === 0, "asked: " + asked + ", dialogs of the page: " + pageDialogs);
    select.remove();
});

test("FilePicker: removeFile(index, 1) does not call onChange", async function () {
    let changes = 0;
    const select = FilePicker({ multiple: 1, onChange: function () { changes++; } });
    select.addFiles([{ name: "a.txt", size: 1 }, { name: "b.txt", size: 2 }, { name: "c.txt", size: 3 }]);
    select.removeFile(0, 1);
    const afterSilent = changes;
    select.removeFile(0);
    check("FilePicker: removeFile(index, 1) does not call onChange",
        afterSilent === 1 && changes === 2 && select.files.length === 1, "onChange: " + afterSilent + ", " + changes);
    select.remove();
});

test("FilePicker: the dark package, and a style of the page over it", async function () {
    const groundOf = (select) => getComputedStyle(select.zone.elem).backgroundColor;
    const dark = FilePicker({ styleName: "dark" });
    const own = FilePicker({ styleName: "dark", style: { zone: { color: "rgb(1, 2, 3)" } } });
    const light = FilePicker();
    const grounds = [dark, own, light].map(groundOf);
    check("FilePicker: the dark package, and a style of the page over it",
        grounds.join() === "rgb(35, 35, 34),rgb(1, 2, 3),rgb(255, 255, 255)", grounds.join());
    [dark, own, light].forEach((select) => select.remove());
});

// *** PROPERTY PANEL (comp/property-panel.js)

test("PropertyPanel: leaving a number field without a change keeps the value", async function () {
    const changes = [];
    const panel = PropertyPanel({
        data: { sections: [{ key: "s", title: "S", items: [{ key: "x", type: "number", prefix: "X", value: 12.4 }] }] },
        onChange: function (self, change) { changes.push(change); },
    });
    await wait(30);
    const field = Array.from(panel.elem.querySelectorAll("input")).find(function (el) { return el.value === "12"; });
    field.focus();
    field.blur();
    key(field, "keydown", "Escape");
    check("PropertyPanel: leaving a number field without a change keeps the value", changes.length === 0 && panel.getValue("x") === 12.4, "changes: " + changes.length + ", value: " + panel.getValue("x"));
    panel.remove();
});

test("PropertyPanel: commaIsList reads 12,0 as a list (parseText), another field 0,5 as a decimal", async function () {
    const parsed = [];
    const listField = { key: "round", type: "number", prefix: "R", value: 8, commaIsList: 1, parseText: function (text) { parsed.push(text); return text.split(",").join(", "); } };
    const decimalField = { key: "opacity", type: "number", prefix: "O", value: 1, step: 0.1 };
    const panel = PropertyPanel({ data: { sections: [{ key: "s", title: "S", items: [[listField, decimalField]] }] } });
    await wait(30);
    const fields = Array.from(panel.elem.querySelectorAll("input"));
    const roundInput = fields.find(function (el) { return el.value === "8"; });
    const opacityInput = fields.find(function (el) { return el.value === "1.0"; });
    roundInput.focus();
    roundInput.value = "12,0";
    roundInput.blur();
    opacityInput.focus();
    opacityInput.value = "0,5";
    opacityInput.blur();
    const isList = (parsed[0] === "12,0" && panel.getValue("round") === "12, 0");
    const isDecimal = (panel.getValue("opacity") === 0.5);
    check("PropertyPanel: commaIsList reads 12,0 as a list (parseText), another field 0,5 as a decimal", isList && isDecimal,
        "round: " + JSON.stringify(panel.getValue("round")) + ", opacity: " + panel.getValue("opacity"));
    panel.remove();
});

test("PropertyPanel: a click on a prefix with prefixClick gives its value, a drag of it does not", async function () {
    const changes = [];
    const panel = PropertyPanel({
        data: { sections: [{ key: "s", title: "S", items: [{ key: "left", type: "number", prefix: "Left", prefixWidth: 56, prefixClick: "__side:right", value: 10 }] }] },
        onChange: function (self, change) { changes.push(change); },
    });
    panel.open();
    await wait(30);
    const prefix = Array.from(panel.elem.querySelectorAll("div")).find(function (el) { return el.textContent === "Left" && el.children.length === 0; });
    const rect = prefix.getBoundingClientRect();
    const press = function (type, x) {
        prefix.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 3, button: 0, clientX: x, clientY: rect.top + 5 }));
    };
    press("pointerdown", rect.left + 10);
    press("pointermove", rect.left + 30);
    press("pointerup", rect.left + 30);
    const afterDrag = changes.map(function (c) { return c.value; });
    const isDragOnlyNumbers = afterDrag.length > 0 && afterDrag.every(function (v) { return typeof v === "number"; });
    press("pointerdown", rect.left + 10);
    press("pointerup", rect.left + 11);
    const last = changes[changes.length - 1];
    check("PropertyPanel: a click on a prefix with prefixClick gives its value, a drag of it does not", isDragOnlyNumbers && last && last.value === "__side:right", "drag: " + afterDrag.join(",") + ", click: " + (last && last.value));
    panel.remove();
});

test("PropertyPanel: the button of a field sends its action with the field (a click, a click on the prefix, Alt+Down); a drag of the prefix changes the value", async function () {
    const changes = [];
    const panel = PropertyPanel({
        data: { sections: [{ key: "s", title: "S", items: [
            { key: "pad", type: "number", prefix: "P", value: 10, button: { icon: "sliders", hint: "Its four sides" } },
            { key: "shadow", type: "text", value: "", span: "full", button: { icon: "sliders", hint: "Shadow" } },
        ] }] },
        onChange: function (self, change) { changes.push(change); },
    });
    panel.open();
    await wait(30);
    panel.elem.querySelector("[role=button][aria-label='Its four sides']").click();
    const prefix = Array.from(panel.elem.querySelectorAll("div")).find(function (el) { return el.textContent === "P" && el.children.length === 0; });
    const rect = prefix.getBoundingClientRect();
    const press = function (type, x) {
        prefix.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 4, button: 0, clientX: x, clientY: rect.top + 5 }));
    };
    press("pointerdown", rect.left + 10);
    press("pointermove", rect.left + 30);
    press("pointerup", rect.left + 30);
    press("pointerdown", rect.left + 10);
    press("pointerup", rect.left + 11);
    const input = panel.elem.querySelector("input[aria-label='shadow']");
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, bubbles: true, cancelable: true }));
    const actions = changes.filter(function (c) { return c.kind === "action"; });
    const values = changes.filter(function (c) { return c.kind === "value"; });
    const isActionWithField = actions.length === 3 && actions.every(function (a) { return a.value === "button" && a.field && a.field.elem.isConnected; });
    const isOrder = isActionWithField && actions[1].key === "pad" && actions[2].key === "shadow";
    const isDragNumbers = values.length > 0 && values.every(function (v) { return v.key === "pad" && typeof v.value === "number"; });
    check("PropertyPanel: the button of a field sends its action with the field (a click, a click on the prefix, Alt+Down); a drag of the prefix changes the value", isOrder && isDragNumbers,
        "actions: " + actions.map(function (a) { return a.key + ":" + a.value + (a.field ? "+field" : ""); }).join(", ") + "; values: " + values.length);
    panel.remove();
});

// A panel with one color field and an editable group (a static palette), its picker open.
const openColorPanel = async function (changes, colors = ["#111111", "#222222", "#333333"]) {
    const panel = PropertyPanel({
        data: { sections: [{ key: "s", title: "S", items: [{ key: "fill", type: "color", label: "Fill", value: "#222222" }] }] },
        palettes: [{ key: "mine", name: "Mine", canAdd: 1, colors: colors }, { key: "other", name: "Other", canAdd: 1, colors: [] }],
        onChange: function (self, change) { changes.push(change); },
    });
    panel.open();
    await wait(30);
    panel.elem.querySelector("[aria-haspopup=dialog]").click();
    await wait(30);
    const picker = Array.from(document.querySelectorAll("[role=dialog]")).pop();
    const swatchOf = function (value) { return picker.querySelector("[aria-label='" + value + "']"); };
    return { panel: panel, picker: picker, swatchOf: swatchOf };
};

test("PropertyPanel: the ring of a hovered selected color stays inside the scrolling colors of the picker", async function () {
    const ui = await openColorPanel([]);
    const square = ui.swatchOf("#222222");
    const style = PropertyPanelDefaults.style.colorPicker;
    const grid = square.parentNode;
    const padding = parseFloat(getComputedStyle(grid).paddingLeft);
    const ringAndGrowth = 3 + style.swatchSize * 0.05; // the ring (3) and half of the 1.1 growth
    check("PropertyPanel: the ring of a hovered selected color stays inside the scrolling colors of the picker", padding >= ringAndGrowth, "padding: " + padding + ", needs: " + ringAndGrowth);
    ui.panel.remove();
});

test("PropertyPanel: Delete in the menu of a color removes it from its editable group", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    ui.swatchOf("#111111").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    await wait(10);
    const row = ui.picker.querySelector("[aria-label='Delete #111111 from Mine']");
    if (row) row.click();
    await wait(10);
    const removed = changes.find(function (change) { return change.kind === "removeColor"; });
    const isGone = !ui.swatchOf("#111111");
    check("PropertyPanel: Delete in the menu of a color removes it from its editable group", !!row && !!removed && removed.value === "#111111" && isGone, "menu row: " + !!row + ", change: " + !!removed + ", gone: " + isGone);
    ui.panel.remove();
});

test("PropertyPanel: openColorPickerFor gives the same picker to a color outside of the panel", async function () {
    const sent = [];
    let closeCount = 0;
    const panel = PropertyPanel({ data: {}, palettes: [{ key: "mine", name: "Mine", colors: ["#111111"], canAdd: 1 }] });
    const opener = Box(0, 0, 10, 10);
    panel.openColorPickerFor({
        key: "outside",
        hint: "Outside",
        value: "#FF0000",
        opener: opener,
        rect: { left: 400, top: 60, right: 420, bottom: 80 },
        commit: function (value) { sent.push(value); },
        onClose: function () { closeCount++; },
    });
    await wait(10);
    const wasOpen = panel.isColorPickerOpen();
    const picker = document.querySelector("[role=dialog][aria-label='Outside color']");
    const swatch = (picker) ? picker.querySelector("[aria-label='#111111']") : null;
    if (swatch) swatch.click();
    const isSent = (sent[sent.length - 1] === "#111111");
    panel.closeColorPicker();
    await wait(10);
    check("PropertyPanel: openColorPickerFor gives the same picker to a color outside of the panel", wasOpen && !!swatch && isSent && closeCount === 1 && !panel.isColorPickerOpen(),
        "open " + wasOpen + ", swatch " + !!swatch + ", sent " + sent.join(",") + ", closed " + closeCount);
    opener.remove();
    panel.remove();
});

test("PropertyPanel: buildColorStrip gives the colors under a field to a color outside of the panel", async function () {
    const key = "behavior-test-strip";
    basic.storage.save(key + "-quick", { recent: 0, group: 1, paletteKey: "mine" });
    const picked = [];
    const panel = PropertyPanel({ data: {}, recentColorsKey: key, palettes: [{ key: "mine", name: "Mine", colors: ["#111111", "#222222"], canAdd: 1 }] });
    const holder = VGroup({ width: 200, height: "auto" });
        const strip = panel.buildColorStrip({ key: "outside", hint: "Outside", width: 120, onPick: function (value) { picked.push(value); } });
    endGroup();
    await wait(10);
    const swatch = strip.obj.elem.querySelector("[aria-label='#222222 (Mine)']");
    if (swatch) swatch.click();
    const isPicked = (picked[0] === "#222222");
    // WHY after setData: the panel draws its items again, this strip is not one of them.
    panel.setData({});
    panel.openColorPickerFor({ key: "outside", hint: "Outside", value: "", rect: { left: 400, top: 60, right: 420, bottom: 80 }, commit: function () { } });
    await wait(10);
    const tick = document.querySelector("[role=checkbox][title*='selected group']");
    if (tick) tick.click();
    await wait(10);
    const isHidden = (strip.obj.visible == 0);
    check("PropertyPanel: buildColorStrip gives the colors under a field to a color outside of the panel", !!swatch && isPicked && !!tick && isHidden,
        "swatch " + !!swatch + ", picked " + picked.join(",") + ", tick " + !!tick + ", hidden " + isHidden);
    panel.closeColorPicker();
    holder.remove();
    panel.remove();
    basic.storage.remove(key + "-quick");
});

test("PropertyPanel: the title of the color picker moves it, and it opens there again", async function () {
    const panel = PropertyPanel({ data: { sections: [{ key: "s", items: [{ key: "fill", type: "color", label: "Fill", value: "#FF0000" }] }] } });
    await wait(10);
    const pickerOf = function () { return document.querySelector("[role=dialog][aria-label='Fill color']"); };
    panel.elem.querySelector("[aria-label='Open the color picker of Fill']").click();
    await wait(10);
    const firstLeft = pickerOf().getBoundingClientRect().left;
    const title = pickerOf().querySelector("[title^='Drag to move']");
    const startX = title.getBoundingClientRect().left + 40;
    const startY = title.getBoundingClientRect().top + 5;
    title.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: startX, clientY: startY }));
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: startX - 30, clientY: startY }));
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: startX - 30, clientY: startY }));
    await wait(10);
    const movedLeft = pickerOf().getBoundingClientRect().left;
    panel.closeColorPicker();
    panel.elem.querySelector("[aria-label='Open the color picker of Fill']").click();
    await wait(10);
    const openedLeft = pickerOf().getBoundingClientRect().left;
    check("PropertyPanel: the title of the color picker moves it, and it opens there again", Math.abs(movedLeft - firstLeft + 30) <= 1 && openedLeft === movedLeft,
        "first " + firstLeft + ", moved " + movedLeft + ", opened " + openedLeft);
    panel.remove();
});

// WHY the moves go to window: the dragged color moves in the grid, and the browser stops sending it the pointer
test("PropertyPanel: Copy to in the menu of a color opens its groups at the side, a click copies", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    ui.swatchOf("#111111").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    await wait(10);
    const rowCopy = ui.picker.querySelector("[aria-label='Copy #111111 to a color group']");
    const hasListBefore = !!ui.picker.querySelector("[aria-label='Copy #111111 to Other']");
    if (rowCopy) rowCopy.dispatchEvent(new MouseEvent("mouseenter"));
    await wait(10);
    const rowOther = ui.picker.querySelector("[aria-label='Copy #111111 to Other']");
    const isAtTheSide = !!rowOther && rowOther.getBoundingClientRect().left >= rowCopy.getBoundingClientRect().right - 10;
    if (rowOther) rowOther.click();
    await wait(10);
    const added = changes.find(function (change) { return change.kind === "addColor"; });
    check("PropertyPanel: Copy to in the menu of a color opens its groups at the side, a click copies", !!rowCopy && !hasListBefore && isAtTheSide && !!added && added.key === "other" && added.value === "#111111", "Copy to: " + !!rowCopy + ", list before hover: " + hasListBefore + ", at the side: " + isAtTheSide + ", added: " + (added && added.key));
    ui.panel.remove();
});

test("PropertyPanel: a color dragged in its editable group sends the new order", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    const square = ui.swatchOf("#333333");
    const first = ui.swatchOf("#111111").getBoundingClientRect();
    const start = square.getBoundingClientRect();
    const pointer = function (target, type, x, y) {
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: x, clientY: y }));
    };
    pointer(square, "pointerdown", start.left + 5, start.top + 5);
    pointer(window, "pointermove", start.left - 20, start.top + 5);
    pointer(window, "pointermove", first.left + 2, first.top + 5);
    pointer(window, "pointerup", first.left + 2, first.top + 5);
    await wait(10);
    const order = changes.find(function (change) { return change.kind === "orderColors"; });
    const text = (order) ? order.value.join(" ") : "none";
    check("PropertyPanel: a color dragged in its editable group sends the new order", text === "#333333 #111111 #222222", "order: " + text);
    ui.panel.remove();
});

// The tick of the group on: its colors go under the field (the picker stays open)
const showGroupUnderField = async function (ui) {
    const tick = ui.picker.querySelector("[aria-label^='Show the colors of the selected group']");
    if (tick.getAttribute("aria-checked") !== "true") tick.click();
    await wait(10);
};

test("PropertyPanel: the colors under a field are two rows, +N shows the others", async function () {
    const many = [];
    for (let i = 0; i < 40; i++) many.push("#" + (100000 + i * 1111));
    const ui = await openColorPanel([], many);
    await showGroupUnderField(ui);
    const shown = function () { return ui.panel.elem.querySelectorAll("[aria-label$='(Mine)']").length; };
    const before = shown();
    const more = ui.panel.elem.querySelector("[aria-label^='Show '][aria-label$=' more colors']");
    if (more) more.click();
    await wait(10);
    const after = shown();
    const rows = new Set(Array.from(ui.panel.elem.querySelectorAll("[aria-label$='(Mine)']")).slice(0, before).map(function (el) { return Math.round(el.getBoundingClientRect().top); }));
    check("PropertyPanel: the colors under a field are two rows, +N shows the others", !!more && before < 40 && rows.size <= 2 && after === 40, "before: " + before + " in " + rows.size + " rows, +N: " + !!more + ", after: " + after);
    ui.panel.remove();
});

test("PropertyPanel: Delete in the menu of a color under a field removes it from its group", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    await showGroupUnderField(ui);
    const square = ui.panel.elem.querySelector("[aria-label='#333333 (Mine)']");
    square.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    await wait(10);
    // (a ContextMenu: comp/context-menu.js is loaded in this test)
    const row = Array.from(document.querySelectorAll("[role=menuitem]")).find(function (el) { return el.textContent === "Delete" && el.offsetParent !== null; });
    if (row) row.click();
    await wait(10);
    const removed = changes.find(function (change) { return change.kind === "removeColor"; });
    const isGone = !ui.panel.elem.querySelector("[aria-label='#333333 (Mine)']");
    check("PropertyPanel: Delete in the menu of a color under a field removes it from its group", !!row && !!removed && removed.value === "#333333" && isGone, "menu row: " + !!row + ", change: " + !!removed + ", gone: " + isGone);
    ui.panel.remove();
});

test("PropertyPanel: Copy to › in the ContextMenu of a color under a field copies it to the group of its submenu", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    await showGroupUnderField(ui);
    const square = ui.panel.elem.querySelector("[aria-label='#333333 (Mine)']");
    const rect = square.getBoundingClientRect();
    square.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: rect.left, clientY: rect.bottom }));
    await wait(30);
    const visibleRow = function (text) {
        return Array.from(document.querySelectorAll("[role=menuitem]")).find(function (el) { return el.textContent === text && el.offsetParent !== null; });
    };
    const rowCopy = visibleRow("Copy to");
    if (rowCopy) rowCopy.dispatchEvent(new MouseEvent("mouseenter"));
    await wait(30);
    const rowOther = visibleRow("Other");
    if (rowOther) rowOther.click();
    await wait(10);
    const added = changes.find(function (change) { return change.kind === "addColor"; });
    check("PropertyPanel: Copy to › in the ContextMenu of a color under a field copies it to the group of its submenu", !!rowCopy && !!rowOther && !!added && added.key === "other" && added.value === "#333333", "Copy to: " + !!rowCopy + ", Other: " + !!rowOther + ", added: " + (added && added.key));
    ui.panel.remove();
});

test("PropertyPanel: the tick of a group shows its colors under the color field, a click gives one", async function () {
    const changes = [];
    const ui = await openColorPanel(changes);
    const tick = ui.picker.querySelector("[role=checkbox]");
    const wasOn = (tick.getAttribute("aria-checked") === "true");
    if (!wasOn) tick.click();
    await wait(10);
    const quick = ui.panel.elem.querySelector("[aria-label='#333333 (Mine)']");
    if (quick) quick.click();
    await wait(10);
    check("PropertyPanel: the tick of a group shows its colors under the color field, a click gives one", !!quick && ui.panel.getValue("fill") === "#333333", "a color under the field: " + !!quick + ", value: " + ui.panel.getValue("fill"));
    ui.panel.remove();
});

// *** NUMERIC KEYBOARD (comp/numeric-keyboard.js)

test("NumericKeyboard: a held Enter calls onEnter once", async function () {
    let count = 0;
    const keyboard = NumericKeyboard({ onEnter: function () { count++; } });
    key(keyboard.elem, "keydown", "Enter");
    key(keyboard.elem, "keydown", "Enter", { repeat: true });
    check("NumericKeyboard: a held Enter calls onEnter once", count === 1, "onEnter: " + count);
    keyboard.remove();
});

// *** TEXT FIELD (comp/text-field.js)

test("EmailField: a fast typing that ends valid leaves no warning ball", async function () {
    const email = EmailField({ styleName: "modern", titleText: "Email", animatedWarningBall: 1 });
    const inputElement = email.input.inputElement;
    // WHY: the letters come faster than the delay of withMotion() (a paste or a fast typist)
    for (const letter of "a@b.co") {
        inputElement.value += letter;
        inputElement.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await wait(300);
    const opacity = Number(email.warningBall.opacity);
    check("EmailField: a fast typing that ends valid leaves no warning ball", email.status === 0 && opacity === 0, "status: " + email.status + ", opacity: " + opacity);
    email.remove();
});

// *** CURRENCY FIELD (comp/currency-field.js)

test("CurrencyField: a number given in code or at the start is written in groups", async function () {
    const started = CurrencyField({ styleName: "modern", value: "1234567.5" });
    const comma = CurrencyField({ styleName: "modern", decimalSeparator: ",", groupSeparator: "." });
    comma.setValue("9876543,215");
    const negative = CurrencyField({ styleName: "modern" });
    negative.setValue(-1234);
    const values = [started.getValue(), started.getValueAsNumber(), comma.getValue(), negative.getValue()];
    check("CurrencyField: a number given in code or at the start is written in groups",
        values.join(" | ") === "1,234,567.5 | 1234567.5 | 9.876.543,21 | -1,234", values.join(" | "));
    started.remove();
    comma.remove();
    negative.remove();
});

test("CurrencyField: getValueAsNumber() gives a number, not a text", async function () {
    const bill = CurrencyField({ styleName: "modern", value: "1284.50" });
    const comma = CurrencyField({ styleName: "modern", decimalSeparator: ",", groupSeparator: ".", value: "9876,25" });
    const negative = CurrencyField({ styleName: "modern", allowNegative: 1, value: "-1234" });
    const empty = CurrencyField({ styleName: "modern" });
    const values = [bill.getValueAsNumber() + 1, comma.getValueAsNumber(), negative.getValueAsNumber(), empty.getValueAsNumber()];
    check("CurrencyField: getValueAsNumber() gives a number, not a text", JSON.stringify(values) === "[1285.5,9876.25,-1234,null]", JSON.stringify(values));
    [bill, comma, negative, empty].forEach((field) => field.remove());
});

test("TextField: maxLength 0 is no limit (at create time and with setMaxLength); a number still limits", async function () {
    const free = TextField({ styleName: "minimal", titleText: "Free", maxLength: 0, value: "a long value of more than thirty letters" });
    const limited = TextField({ styleName: "minimal", titleText: "Limited", maxLength: 5 });
    const freeElem = free.input.inputElement;
    const isFreeAtStart = !freeElem.hasAttribute("maxlength");
    free.setMaxLength(3);
    const isLimitedLater = (freeElem.maxLength == 3);
    free.setMaxLength(0);
    const isFreeAgain = !freeElem.hasAttribute("maxlength");
    const isLimited = (limited.input.inputElement.maxLength == 5);
    check("TextField: maxLength 0 is no limit (at create time and with setMaxLength); a number still limits",
        isFreeAtStart && isLimitedLater && isFreeAgain && isLimited, [isFreeAtStart, isLimitedLater, isFreeAgain, isLimited].join(" "));
    free.remove();
    limited.remove();
});

// *** PHONE FIELD (comp/phone-field.js)

test("PhoneField: a pasted number keeps all its digits", async function () {
    const phone = PhoneField({ styleName: "modern", titleText: "Phone" });
    const el = phone.input.inputElement;
    const results = [];
    ["555 123 45 67", "(555) 123-4567", "0555 123 45 67", "+90 555 123 45 67"].forEach(function (text) {
        el.focus();
        const transfer = new DataTransfer();
        transfer.setData("text", text);
        el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer }));
        results.push(el.value);
        phone.setValue("");
    });
    const isAllRight = results.every(function (value) { return value === "+90 (555) 123-4567"; });
    check("PhoneField: a pasted number keeps all its digits", isAllRight, results.join(" | "));
    phone.remove();
});

test("PhoneField: a number given in code or at the start goes into the mask", async function () {
    const started = PhoneField({ styleName: "modern", value: "5551234567" });
    const phone = PhoneField({ styleName: "modern" });
    const values = [started.getValue(), started.isValid()];
    ["0555 987 65 43", "+90 (555) 12_-____", "+90 (555) 123-4567"].forEach(function (text) {
        phone.setValue(text);
        values.push(phone.getValue());
    });
    phone.setValue("");
    values.push("\"" + phone.getValue() + "\"");
    check("PhoneField: a number given in code or at the start goes into the mask",
        values.join(" | ") === "+90 (555) 123-4567 | 1 | +90 (555) 987-6543 | +90 (555) 12_-____ | +90 (555) 123-4567 | \"\"", values.join(" | "));
    started.remove();
    phone.remove();
});

// *** URL FIELD (comp/url-field.js)

test("UrlField: a path with an 's' is valid, an empty required field is not sent", async function () {
    const url = UrlField({ styleName: "modern", titleText: "Site", required: 1 });
    const results = [];
    ["example.com/news", "example.com/a b"].forEach(function (text) {
        url.input.text = text;
        results.push(url.isValid());
    });
    url.input.text = "";
    check("UrlField: a path with an 's' is valid and a path with a space is not", results[0] === 1 && results[1] === 0, results.join(", "));
    check("UrlField: an empty field gives an empty value (not the protocol alone)", url.getValue() === "", "\"" + url.getValue() + "\"");
    url.remove();
});

test("UrlField: another protocol calls onChange (not in an empty field)", async function () {
    const changes = [];
    const chosen = [];
    const url = UrlField({ styleName: "modern", value: "example.com", tinySelectParams: { onChange: function (select) { chosen.push(select.selectedIndex); } },
        onChange: function (self) { changes.push(self.getValue()); } });
    url.tinySelect.setSelectedIndex(0);
    const empty = UrlField({ styleName: "modern", onChange: function (self) { changes.push("empty: " + self.getValue()); } });
    empty.tinySelect.setSelectedIndex(1);
    check("UrlField: another protocol calls onChange (not in an empty field)",
        changes.join(", ") === "http://example.com" && chosen.join(", ") === "0", changes.join(", ") + " / the page's own onChange: " + chosen.join(", "));
    url.remove();
    empty.remove();
});

test("UrlField: the select of light is a chip on the field, the text has the size of the package", async function () {
    // height, round, the text of the select, the text of the input
    const sizes = ["light", "modern", "minimal"].map(function (styleName) {
        const url = UrlField({ styleName: styleName, titleText: "Site" });
        const select = url.tinySelect;
        const size = [select.height, select.round, select.lblLabel.fontSize, url.input.fontSize].join(" ");
        url.remove();
        return size;
    });
    check("UrlField: the select of light is a chip on the field, the text has the size of the package",
        sizes.join(" / ") === "32 6 15 15 / 50 3 20 20 / 50 3 13 13", sizes.join(" / "));
});

// *** PASSWORD FIELD (comp/password-field.js)

test("PasswordField: the eye of light and dark is 24 px, the others by the height of the field", async function () {
    const sizes = ["light", "dark", "modern", "minimal"].map(function (styleName) {
        const password = PasswordField({ styleName: styleName, titleText: "Password" });
        const size = password.btnShowPassword.width;
        password.remove();
        return size;
    });
    check("PasswordField: the eye of light and dark is 24 px, the others by the height of the field",
        sizes.join(", ") === "24, 24, 32, 17", sizes.join(", "));
});

test("PasswordField: no warning by default (a field to sign in); a page turns the checks on", async function () {
    const empty = PasswordField({ titleText: "Password" });
    const plain = PasswordField({ titleText: "Password" });
    plain.setValue("abc");
    const strict = PasswordField({ titleText: "Password", minLength: 8, mustUseNumber: 1 });
    strict.setValue("abc");
    check("PasswordField: no warning by default (a field to sign in); a page turns the checks on",
        empty.status === 0 && plain.status === 0 && strict.status === 2 && strict.warningText === "Password must be at least 8 characters",
        "empty: " + empty.status + ", abc: " + plain.status + ", abc with the checks: " + strict.status + " (" + strict.warningText + ")");
    [empty, plain, strict].forEach(function (field) { field.remove(); });
});

test("PasswordField in one row (light, dark, minimal): the eye at the end of the field, the mark left of it, the text before the mark", async function () {
    const results = ["light", "dark", "minimal", "minimalDark"].map(function (styleName) {
        const password = PasswordField({ styleName: styleName, width: 260, titleText: "Password", required: 1 });
        const fieldRight = password.background.elem.getBoundingClientRect().right;
        const eye = password.btnShowPassword.elem.getBoundingClientRect();
        // WHY by its middle: the mark grows from small (a scale): its middle stays
        const markSize = (password.warningBallType === "icon") ? password.warningIconSize : password.warningBallSize;
        const markRect = password.warningBall.elem.getBoundingClientRect();
        const markMiddle = (markRect.left + markRect.right) / 2;
        const markLeft = markMiddle - markSize / 2;
        const markRight = markMiddle + markSize / 2;
        const textRight = password.input.inputElement.getBoundingClientRect().right;
        const isPlaced = (textRight <= markLeft) && (markRight <= eye.left) && (eye.right <= fieldRight);
        password.remove();
        return { isPlaced: isPlaced, detail: styleName + ": text end " + Math.round(textRight) + ", mark " + Math.round(markLeft) + "-" + Math.round(markRight)
            + ", eye " + Math.round(eye.left) + "-" + Math.round(eye.right) + ", edge " + Math.round(fieldRight) };
    });
    check("PasswordField in one row (light, dark, minimal): the eye at the end of the field, the mark left of it, the text before the mark",
        results.every(function (result) { return result.isPlaced; }), results.map(function (result) { return result.detail; }).join(" | "));
});

test("TextField, PhoneField with a unit under its title (light, dark, minimal): the mark left of the unit, the unit in the middle of the row, the text before the mark", async function () {
    const places = [];
    for (const styleName of ["light", "dark", "minimal", "minimalDark"]) {
        const phone = PhoneField({ styleName: styleName, width: 300 });
        phone.setUnitText("a longer unit"); // (it is measured again)
        await wait(60);
        const field = phone.background.elem.getBoundingClientRect();
        const unit = phone.unit.elem.getBoundingClientRect();
        const mark = phone.warningBall.elem.getBoundingClientRect();
        const markMiddle = (mark.left + mark.right) / 2; // (it grows from small: its middle stays)
        const markSize = phone.warningBall.width;
        const textRight = phone.input.inputElement.getBoundingClientRect().right;
        const isInMiddle = Math.abs((unit.top + unit.bottom) / 2 - (field.top + field.bottom) / 2) <= 1;
        const isPlaced = (textRight <= markMiddle - markSize / 2) && (markMiddle + markSize / 2 <= unit.left) && (unit.right <= field.right);
        places.push({ isRight: isPlaced && isInMiddle, detail: styleName + ": text end " + Math.round(textRight) + ", mark " + Math.round(markMiddle) + ", unit " + Math.round(unit.left) + "-" + Math.round(unit.right) });
        phone.remove();
    }
    check("TextField, PhoneField with a unit under its title (light, dark, minimal): the mark left of the unit, the unit in the middle of the row, the text before the mark",
        places.every(function (place) { return place.isRight; }), places.map(function (place) { return place.detail; }).join(" | "));
});

test("PhoneField, EmailField, UrlField, NumberField open the right keys of a phone (inputmode): tel, email, url, numeric only for whole numbers", async function () {
    const modeOf = function (field) {
        const mode = field.input.inputElement.getAttribute("inputmode");
        field.remove();
        return mode;
    };
    const modes = [modeOf(PhoneField()), modeOf(EmailField()), modeOf(UrlField()), modeOf(NumberField({ allowDecimal: 0 })), modeOf(NumberField())];
    check("PhoneField, EmailField, UrlField, NumberField open the right keys of a phone (inputmode): tel, email, url, numeric only for whole numbers",
        modes.join(",") === "tel,email,url,numeric,", modes.join(","));
});

test("PhoneField, EmailField: the browser offers the number and the address of the user (autocomplete), and a number it fills goes into the mask", async function () {
    const email = EmailField();
    const phone = PhoneField({ countryCode: "+90", phoneMask: " (___) ___-____" });
    const hints = phone.input.inputElement.getAttribute("autocomplete") + "," + email.input.inputElement.getAttribute("autocomplete");
    // The browser writes the whole field, in the form the user saved the number, and sends one input event
    const fillAs = function (text) {
        phone.input.inputElement.value = text;
        phone.input.inputElement.dispatchEvent(new Event("input", { bubbles: true }));
        return phone.getValue();
    };
    const values = ["05551234567", "+905551234567", "905551234567", "+90 555 123 45 67", "5551234567"].map(fillAs);
    const typed = fillAs("+90 (555) 123-45678"); // one more digit typed at the end of a full number
    phone.remove();
    email.remove();
    check("PhoneField, EmailField: the browser offers the number and the address of the user (autocomplete), and a number it fills goes into the mask",
        hints === "tel,email" && values.concat(typed).every((value) => value === "+90 (555) 123-4567"), hints + " | " + values.join(" | ") + " | " + typed);
});

test("autocomplete: every field made from TextField gives it to its own input, setAutocomplete() changes it, \"\" writes none; LoginPage says which password it asks for", async function () {
    const inputOf = (field) => field.textareaElem || field.input.inputElement;
    const hintOf = (field) => inputOf(field).getAttribute("autocomplete");
    const fieldTypes = [TextField, EmailField, PhoneField, PasswordField, UrlField, NumberField, CurrencyField, TextAreaField];
    const results = fieldTypes.map(function (FieldType) {
        const field = FieldType({ autocomplete: "off" });
        const first = hintOf(field);
        field.setAutocomplete("name");
        const second = hintOf(field);
        field.setAutocomplete("");
        const third = hintOf(field);
        field.remove();
        return first + "," + second + "," + third;
    });
    const plain = PasswordField();
    const plainHint = hintOf(plain);
    plain.remove();
    const login = LoginPage();
    const loginHints = [login.loginPassword, login.signupPassword, login.signupPassword2].map(hintOf).join(",");
    login.remove();
    check("autocomplete: every field made from TextField gives it to its own input, setAutocomplete() changes it, \"\" writes none; LoginPage says which password it asks for",
        results.every((result) => result === "off,name,null") && plainHint === null
        && loginHints === "current-password,new-password,new-password",
        results.join(" | ") + " | " + plainHint + " | " + loginHints);
});

test("PasswordField: the eye stands at the same place in a group and in a plain box (left / top)", async function () {
    const results = ["modern", "light", "minimal"].map(function (styleName) {
        const group = VGroup({ left: 0, top: 0, width: 300, height: "auto" });
            const inGroup = PasswordField({ styleName: styleName, width: 260, titleText: "Password" });
        endGroup();
        const plainBox = startBox({ left: 0, top: 0, width: 300, height: 200 });
            const alone = PasswordField({ left: 0, top: 0, styleName: styleName, width: 260, titleText: "Password" });
        endBox();
        const getEyeEdgeSpace = function (field) {
            return Math.round(field.background.elem.getBoundingClientRect().right - field.btnShowPassword.elem.getBoundingClientRect().right);
        };
        const spaces = [getEyeEdgeSpace(inGroup), getEyeEdgeSpace(alone)];
        group.remove();
        plainBox.remove();
        return { isSame: spaces[0] === spaces[1], detail: styleName + ": " + spaces.join(" / ") };
    });
    check("PasswordField: the eye stands at the same place in a group and in a plain box (left / top)",
        results.every(function (result) { return result.isSame; }), "px from the edge, in a group / in a box: " + results.map(function (result) { return result.detail; }).join(", "));
});

// *** TEXT AREA FIELD (comp/text-area-field.js)

test("TextAreaField: a page without basic/scroll-bar.js makes it with no error", async function () {
    const LOAD_WAIT = 3000; // ms at most
    const frame = document.createElement("iframe");
    frame.style.cssText = "position: absolute; left: -2000px; width: 400px; height: 300px;";
    frame.srcdoc = "<script src='../basic/basic.js'><\/script><script src='../comp/tooltip.js'><\/script>"
        + "<script src='../comp/text-field.js'><\/script><script src='../comp/text-area-field.js'><\/script>"
        + "<script>window.errors = []; window.addEventListener('error', function (e) { window.errors.push(e.message); });"
        + "function start() { const field = TextAreaField({ width: 300 }); field.setValue('A\\nB\\nC'); setTimeout(function () { window.done = 1; }, 100); }<\/script>";
    document.body.appendChild(frame);
    const startTime = performance.now();
    while (!(frame.contentWindow && frame.contentWindow.done) && performance.now() - startTime < LOAD_WAIT) await wait(30);
    const errors = (frame.contentWindow && frame.contentWindow.errors) ? frame.contentWindow.errors : ["no page"];
    const isDone = Boolean(frame.contentWindow && frame.contentWindow.done);
    frame.remove();
    check("TextAreaField: a page without basic/scroll-bar.js makes it with no error", isDone && errors.length === 0, "done: " + isDone + ", errors: " + errors.join(" | "));
});

test("TextAreaField: setPlaceholder and setMaxLength change its textarea", async function () {
    const area = TextAreaField({ styleName: "modern", titleText: "Note" });
    let error = "";
    try {
        area.setPlaceholder("Write a note");
        area.setMaxLength(500);
    } catch (e) {
        error = e.message; // WHY: they wrote to box.input, which a TextAreaField does not have
    }
    const el = area.textareaElem;
    const isChanged = el.placeholder === "Write a note" && el.maxLength === 500 && area.maxLength === 500;
    check("TextAreaField: setPlaceholder and setMaxLength change its textarea", !error && isChanged, error || ("placeholder: " + el.placeholder + ", maxLength: " + el.maxLength));
    area.remove();
});

test("TextAreaField: maxLength 0 is no limit, also by setMaxLength(0)", async function () {
    const LONG_TEXT = "x".repeat(300); // longer than the default limit (255)
    const area = TextAreaField({ titleText: "", maxLength: 0, value: LONG_TEXT });
    const el = area.textareaElem;
    const isOpen = !el.hasAttribute("maxlength") && area.getValue() === LONG_TEXT;
    area.setMaxLength(10);
    const isLimited = (el.maxLength === 10);
    area.setMaxLength(0);
    const isOpenAgain = !el.hasAttribute("maxlength");
    check("TextAreaField: maxLength 0 is no limit, also by setMaxLength(0)", isOpen && isLimited && isOpenAgain,
        "open: " + isOpen + ", 10: " + isLimited + ", open again: " + isOpenAgain);
    area.remove();
});

test("TextAreaField: a field with nothing around it has only its text and its scroll bar", async function () {
    const LINE_COUNT = 12; // more lines than its 120 px hold
    const text = Array.from({ length: LINE_COUNT }, function (item, index) { return "Line " + (index + 1); }).join("\n");
    const area = TextAreaField({ left: 0, top: 0, styleName: "minimal", titleText: "", titlePosition: "above", placeholder: "", required: 0, minCharCount: 0, showCount: 0, maxLength: 0, width: 360, height: 120, value: text });
    await wait(50);
    const fieldTop = area.inputBox.elem.getBoundingClientRect().top - area.elem.getBoundingClientRect().top;
    const hasTitle = Boolean(area.title && area.title.elem.offsetHeight > 0);
    const hasCount = Boolean(area.unit && area.unit.visible == 1);
    const bar = area.inputBox.scrollBar;
    const isScrolled = Boolean(bar) && area.inputBox.elem.scrollHeight > area.inputBox.elem.clientHeight + 1;
    // WHY the statuses: no minimum and not required, a short or an empty text shows no warning
    const statuses = [area.status];
    area.setValue("a");
    statuses.push(area.status);
    area.setValue("");
    statuses.push(area.status);
    area.remove();
    const isBarRemoved = Boolean(bar && bar._isRemoved);
    check("TextAreaField: a field with nothing around it has only its text and its scroll bar",
        fieldTop === 0 && !hasTitle && !hasCount && isScrolled && statuses.join() === "0,0,0" && isBarRemoved,
        "top: " + fieldTop + ", title: " + hasTitle + ", count: " + hasCount + ", scrolls: " + isScrolled + ", statuses: " + statuses.join() + ", bar removed: " + isBarRemoved);
});

// *** SLIDER FIELD (comp/slider-field.js)

test("SliderField: a click at 80 % gives the same value in a scaled box (a transform)", async function () {
    const clickAt = function (slider, ratio) {
        const r = slider.elem.getBoundingClientRect();
        const x = r.left + r.width * ratio;
        const y = r.top + r.height / 2;
        slider.elem.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 7, button: 0, clientX: x, clientY: y, bubbles: true }));
        slider.elem.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, button: 0, clientX: x, clientY: y, bubbles: true }));
        return slider.value;
    };
    const plain = SliderField({ left: 0, top: 0, width: 400, minValue: 0, maxValue: 10, value: 0, editable: 0 });
    const holder = Box(0, 0, 800, 100, { color: "transparent" });
    holder.css = { transform: "scale(0.5)", transformOrigin: "0 0" };
    const scaled = createIn(holder, function () {
        return SliderField({ left: 0, top: 0, width: 400, minValue: 0, maxValue: 10, value: 0, editable: 0 });
    });
    const plainValue = clickAt(plain, 0.8);
    const scaledValue = clickAt(scaled, 0.8);
    check("SliderField: a click at 80 % gives the same value in a scaled box (a transform)", plainValue === scaledValue && plainValue > 5, "plain: " + plainValue + ", scaled: " + scaledValue);
    plain.remove();
    holder.remove();
});

test("SliderField: the handle is seen at min and at max in every package, beside the label (not on it)", async function () {
    const NAMES = ["light", "dark", "modern", "ozden", "minimal"];
    const fields = NAMES.map(function (styleName, index) {
        return {
            styleName: styleName,
            atMin: SliderField({ left: 0, top: index * 100, width: 320, styleName: styleName, labelText: "Blur", value: 0, minValue: 0, maxValue: 10 }),
            atMax: SliderField({ left: 0, top: index * 100 + 50, width: 320, styleName: styleName, labelText: "Blur", value: 10, minValue: 0, maxValue: 10 }),
        };
    });
    await wait(100); // WHY: the layout is made after the field is placed (its size)
    const results = fields.map(function (field) {
        const styleName = field.styleName;
        const atMin = field.atMin;
        const atMax = field.atMax;
        const labelRight = atMin.lblLabel.elem.getBoundingClientRect().right;
        const handleLeft = atMin.handle.elem.getBoundingClientRect().left;
        const result = styleName + ": " + atMin.handle.elem.style.opacity + "/" + atMax.handle.elem.style.opacity + " " + Math.round(handleLeft - labelRight);
        const isOk = atMin.handle.elem.style.opacity === "1" && atMax.handle.elem.style.opacity === "1" && handleLeft >= labelRight;
        atMin.remove();
        atMax.remove();
        return { isOk: isOk, text: result };
    });
    check("SliderField: the handle is seen at min and at max in every package, beside the label (not on it)",
        results.every(function (r) { return r.isOk; }), results.map(function (r) { return r.text; }).join(", "));
});

// *** SLIDER (comp/slider.js)

test("Slider: setValue(v) gives v back", async function () {
    const slider = Slider({ width: 250 });
    await wait(50);
    const wrong = [];
    for (let v = 0; v <= 100; v++) {
        slider.setValue(v);
        if (slider.getValue() !== v) wrong.push(v + "->" + slider.getValue());
    }
    check("Slider: setValue(v) gives v back", wrong.length === 0, wrong.slice(0, 6).join(", "));
    slider.remove();
});

test("Slider: a remove() during a drag takes the document events with it", async function () {
    let moveCount = 0;
    let isStarted = false;
    const slider = Slider({ width: 250, onChangeStart: function () { isStarted = true; }, onChange: function () { moveCount++; } });
    await wait(50);
    // WHY the thumb: a press on the track moves the thumb there first (one more onChange)
    getSliderThumb(slider).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 10 }));
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: 60 }));
    const movesBeforeRemove = moveCount;
    slider.remove();
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: 120 }));
    check("Slider: a remove() during a drag takes the document events with it", isStarted && movesBeforeRemove === 1 && moveCount === 1, "started: " + isStarted + ", moves: " + movesBeforeRemove + " / " + moveCount);
});

// WHY: the thumb is private: it is the only part inside a Slider that takes the mouse (the cursor of the
//      slider is a pointer everywhere since a press on the track moves the thumb)
const getSliderThumb = function (slider) {
    return Array.from(slider.elem.querySelectorAll("*")).find(function (element) { return getComputedStyle(element).pointerEvents === "auto"; });
};

// WHY: an Event with touches, not a TouchEvent: desktop Chrome without a touch screen has no TouchEvent
const makeSliderTouch = function (type, clientX, clientY = 0) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "touches", { value: [{ clientX: clientX, clientY: clientY }] });
    return event;
};

// The screen x of a value of a Slider: the middle of its thumb there (width 250, thumb 20: 230 px of travel)
const getSliderPointOf = function (slider, ratio) {
    const rect = slider.elem.getBoundingClientRect();
    const thumbWidth = getSliderThumb(slider).getBoundingClientRect().width;
    return rect.left + thumbWidth / 2 + ratio * (rect.width - thumbWidth);
};

test("Slider: a tap of a finger is one drag (the browser does not send its mousedown and mouseup too)", async function () {
    const slider = Slider({ width: 250 });
    await wait(50);
    const touchStart = makeSliderTouch("touchstart", 10);
    getSliderThumb(slider).dispatchEvent(touchStart);
    document.dispatchEvent(makeSliderTouch("touchend", 10));
    slider.remove();
    // WHY: after a touchstart that is not cancelled the browser sends mousedown and mouseup: a second drag
    check("Slider: a tap of a finger is one drag (the browser does not send its mousedown and mouseup too)", touchStart.defaultPrevented, "touchstart cancelled: " + touchStart.defaultPrevented);
});

test("Slider: a touch the system takes (touchcancel) ends the drag", async function () {
    let moveCount = 0;
    let endCount = 0;
    const slider = Slider({ width: 250, onChange: function () { moveCount++; }, onChangeEnd: function () { endCount++; } });
    await wait(50);
    getSliderThumb(slider).dispatchEvent(makeSliderTouch("touchstart", 10));
    document.dispatchEvent(makeSliderTouch("touchcancel", 10));
    const otherTouch = makeSliderTouch("touchmove", 120); // the next finger, somewhere else on the page
    document.dispatchEvent(otherTouch);
    const value = slider.getValue();
    slider.remove();
    check("Slider: a touch the system takes (touchcancel) ends the drag", endCount === 1 && moveCount === 0 && value === 0 && !otherTouch.defaultPrevented, "ends: " + endCount + ", moves: " + moveCount + ", value: " + value + ", the page could not scroll: " + otherTouch.defaultPrevented);
});

test("Slider: the right mouse button does not start a drag", async function () {
    let startCount = 0;
    const slider = Slider({ width: 250, onChangeStart: function () { startCount++; } });
    await wait(50);
    getSliderThumb(slider).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 2, clientX: 10 }));
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: 120 }));
    const value = slider.getValue();
    document.dispatchEvent(new MouseEvent("mouseup", { button: 2 }));
    slider.remove();
    check("Slider: the right mouse button does not start a drag", startCount === 0 && value === 0, "drag starts: " + startCount + ", value: " + value);
});

test("Slider: on a zoomed page (page.fit) the thumb goes as far as the mouse", async function () {
    const ZOOM = 2;
    const MOUSE_MOVE = 100; // screen px
    page.zoom = ZOOM;
    const slider = Slider({ width: 250 });
    await wait(50);
    const thumb = getSliderThumb(slider);
    const startX = thumb.getBoundingClientRect().left;
    thumb.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: startX + 5 }));
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: startX + 5 + MOUSE_MOVE }));
    document.dispatchEvent(new MouseEvent("mouseup", {}));
    const thumbMove = thumb.getBoundingClientRect().left - startX;
    page.zoom = 1;
    slider.remove();
    check("Slider: on a zoomed page (page.fit) the thumb goes as far as the mouse", Math.abs(thumbMove - MOUSE_MOVE) < 2, "the mouse: " + MOUSE_MOVE + " px, the thumb: " + thumbMove + " px");
});

test("Slider: the round package gives a knob; the page keeps its params and the packages do not change", async function () {
    const round = Slider({ styleName: "round", style: { thumb: { width: 30, height: 30 } } });
    const tomato = Slider({ styleName: "round", trackColor: "tomato" });
    const split = Slider({});
    const knob = getSliderThumb(round).firstElementChild.getBoundingClientRect();
    const line = getSliderThumb(split).firstElementChild.getBoundingClientRect();
    const row = [knob.width, knob.height, line.width, line.height, round.trackHeight, tomato.trackColor, split.trackHeight, Slider.styles.round.style.thumb.width, Slider.styles.split.thumb.width];
    round.remove();
    tomato.remove();
    split.remove();
    check("Slider: the round package gives a knob; the page keeps its params and the packages do not change", row.join(" ") === "30 30 4 44 6 tomato 16 24 4", row.join(" "));
});

test("Slider: splitDark is the split shape in the colors of a dark page", async function () {
    const slider = Slider({ styleName: "splitDark" });
    const line = getSliderThumb(slider).firstElementChild.getBoundingClientRect();
    const row = [line.width, line.height, slider.trackHeight, slider.trackColor, slider.trackBackgroundColor, slider.thumbColor];
    slider.remove();
    check("Slider: splitDark is the split shape in the colors of a dark page", row.join(" ") === "4 44 16 #5BBAC1 rgba(255,255,255,0.12) rgba(255,255,255,0.85)", row.join(" "));
});

test("Slider: minValue, maxValue and step: the value stays in the range and on a step (setValue, a drag, the setters)", async function () {
    const slider = Slider({ width: 250, minValue: 12, maxValue: 24, step: 0.5, value: 16 });
    await wait(50);
    const row = [slider.getValue()];
    slider.setValue(30);
    row.push(slider.getValue());
    slider.setValue(13.3);
    row.push(slider.getValue());
    slider.setValue("20");
    row.push(slider.getValue());
    getSliderThumb(slider).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 10 }));
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: 600 }));
    document.dispatchEvent(new MouseEvent("mouseup", {}));
    row.push(slider.getValue());
    slider.setMaxValue(20);
    row.push(slider.getValue());
    slider.setMinValue(0);
    slider.setStep(5);
    row.push(slider.getValue());
    const tenths = Slider({ minValue: 0, maxValue: 1, step: 0.1, value: 0.3 });
    row.push(tenths.getValue());
    slider.remove();
    tenths.remove();
    check("Slider: minValue, maxValue and step: the value stays in the range and on a step (setValue, a drag, the setters)", row.join(" ") === "16 24 13.5 20 24 20 20 0.3", row.join(" "));
});

test("Slider: roundDark gives the dark colors and never changes round", async function () {
    const dark = Slider({ styleName: "roundDark" });
    const round = Slider({ styleName: "round" });
    const row = [dark.trackBackgroundColor, dark.style.value.color, round.trackBackgroundColor, round.style.value.color, Slider.styles.round.style.value.color];
    dark.remove();
    round.remove();
    check("Slider: roundDark gives the dark colors and never changes round", row.join(" | ") === White(0.16) + " | #F2F2F2 | rgba(0, 0, 0, 0.12) | #232323 | #232323", row.join(" | "));
});

test("Slider: a click on the track moves the thumb there and drags from there; the thumb stands on its step", async function () {
    const calls = [];
    const slider = Slider({
        width: 250,
        maxValue: 10,
        onChangeStart: function () { calls.push("start"); },
        onChange: function (self) { calls.push(self.value); },
        onChangeEnd: function () { calls.push("end"); },
    });
    await wait(50);
    slider.elem.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0, clientX: getSliderPointOf(slider, 0.7) }));
    const afterClick = slider.getValue();
    document.dispatchEvent(new MouseEvent("mousemove", { clientX: getSliderPointOf(slider, 0.84) }));
    document.dispatchEvent(new MouseEvent("mouseup", {}));
    const finalValue = slider.getValue();
    const thumbMiddle = getSliderThumb(slider).getBoundingClientRect().left + getSliderThumb(slider).getBoundingClientRect().width / 2;
    const stepMiddle = getSliderPointOf(slider, finalValue / 10);
    slider.remove();
    check("Slider: a click on the track moves the thumb there and drags from there; the thumb stands on its step", afterClick === 7 && finalValue === 8 && Math.abs(thumbMiddle - stepMiddle) < 0.5 && calls.join(" ") === "start 7 8 end", "click: " + afterClick + ", drag: " + finalValue + ", thumb off its step: " + (thumbMiddle - stepMiddle).toFixed(2) + " px, calls: " + calls.join(" "));
});

test("Slider: a finger on the track: up or down scrolls the page, to the side drags from there, a tap moves the thumb there", async function () {
    const calls = [];
    const slider = Slider({
        width: 250,
        onChangeStart: function () { calls.push("start"); },
        onChange: function (self) { calls.push(self.value); },
        onChangeEnd: function () { calls.push("end"); },
    });
    await wait(50);
    const middle = getSliderPointOf(slider, 0.5);
    slider.elem.dispatchEvent(makeSliderTouch("touchstart", middle, 100));
    const scrollMove = makeSliderTouch("touchmove", middle + 2, 130);
    document.dispatchEvent(scrollMove);
    document.dispatchEvent(makeSliderTouch("touchend", middle + 2, 130));
    const afterScroll = [slider.getValue(), calls.length, scrollMove.defaultPrevented].join(" ");
    slider.elem.dispatchEvent(makeSliderTouch("touchstart", middle, 100));
    const sideMove = makeSliderTouch("touchmove", getSliderPointOf(slider, 0.6), 101);
    document.dispatchEvent(sideMove);
    document.dispatchEvent(makeSliderTouch("touchend", 0, 0));
    const afterSide = [slider.getValue(), sideMove.defaultPrevented].join(" ");
    slider.elem.dispatchEvent(makeSliderTouch("touchstart", getSliderPointOf(slider, 0.25), 100));
    const tapEnd = makeSliderTouch("touchend", 0, 0);
    document.dispatchEvent(tapEnd);
    const afterTap = [slider.getValue(), tapEnd.defaultPrevented].join(" ");
    slider.remove();
    const row = [afterScroll, afterSide, afterTap, calls.join(" ")].join(" | ");
    check("Slider: a finger on the track: up or down scrolls the page, to the side drags from there, a tap moves the thumb there", row === "0 0 false | 60 true | 25 true | start 60 end start 25 end", row);
});

test("Slider: the keys change the value by its step (a key is a short drag); role slider, aria-valuenow; the ring only for the keyboard", async function () {
    let endCount = 0;
    const slider = Slider({ width: 250, maxValue: 10, step: 0.5, value: 5, onChangeEnd: function () { endCount++; } });
    await wait(50);
    const values = [];
    ["ArrowRight", "ArrowLeft", "ArrowLeft", "PageUp", "End", "ArrowUp", "Home", "ArrowDown"].forEach(function (keyName) {
        key(slider.elem, "keydown", keyName);
        values.push(slider.getValue());
    });
    const endsOfKeys = endCount;
    const line = getSliderThumb(slider).firstElementChild;
    const ringAfterKeys = line.style.outlineStyle;
    slider.elem.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0, clientX: getSliderPointOf(slider, 0.5) }));
    document.dispatchEvent(new MouseEvent("mouseup", {}));
    const ringAfterMouse = line.style.outlineStyle;
    const aria = [slider.elem.getAttribute("role"), slider.elem.tabIndex, slider.elem.getAttribute("aria-valuenow"), slider.elem.getAttribute("aria-valuemax")].join(" ");
    slider.remove();
    const row = [values.join(" "), endsOfKeys, ringAfterKeys, ringAfterMouse || "none", aria].join(" | ");
    check("Slider: the keys change the value by its step (a key is a short drag); role slider, aria-valuenow; the ring only for the keyboard", row === "5.5 5 4.5 9.5 10 10 0 0 | 6 | solid | none | slider 0 5 10", row);
});

// *** SEARCH INPUT (comp/search-input.js)

test("SearchInput: a pasted text is searched", async function () {
    const texts = [];
    const search = SearchInput({ onChange: function (self) { texts.push(self.getSearchText()); } });
    const el = search.txtSearch.inputElement;
    el.focus();
    document.execCommand("insertText", false, "abc"); // the same input event as a paste or an autofill
    check("SearchInput: a pasted text is searched", texts[texts.length - 1] === "abc", "onChange: " + texts.join(", "));
    search.remove();
});

test("SearchInput: after its clear icon the field has the caret, so the next word is typed; a finger opens no keyboard", async function () {
    const search = SearchInput({ width: 220, height: 40 });
    const input = search.txtSearch.inputElement;
    const press = function (pointerType) {
        search.setValue("wifi", 1);
        const icon = search.imgClearIcon.elem;
        icon.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: pointerType }));
        const isKept = !icon.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
        icon.click();
        return [isKept, search.value, document.activeElement === input].join();
    };
    input.blur();
    const seen = [press("touch"), press("mouse"), press("touch")];
    check("SearchInput: after its clear icon the field has the caret, so the next word is typed; a finger opens no keyboard",
        seen.join(" | ") === "true,,false | true,,true | true,,true", seen.join(" | "));
    search.remove();
});

test("SearchInput: a cut text fades out where it goes on; while typing only the far side of a caret at the end", async function () {
    const search = SearchInput({ width: 220, height: 40 });
    const input = search.txtSearch.inputElement;
    const getMask = function () { return search.txtSearch.elem.style.maskImage || search.txtSearch.elem.style.webkitMaskImage || ""; };
    const isRightFade = function (mask) { return mask.includes("transparent 100%") && !mask.includes("transparent 0px"); };
    const isLeftFade = function (mask) { return mask.includes("transparent 0px") && !mask.includes("transparent 100%"); };
    search.setValue("a text that is much longer than the box of the search", 1);
    await wait(50);
    const restMask = getMask();
    // (the events, not focus(): the window of the test may not be in focus)
    input.dispatchEvent(new FocusEvent("focus"));
    input.setSelectionRange(input.value.length, input.value.length);
    input.scrollLeft = input.scrollWidth; // (the browser shows the caret at the end)
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "End" }));
    const typingMask = getMask();
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "Home" }));
    const caretInTextMask = getMask();
    input.dispatchEvent(new FocusEvent("blur"));
    search.setValue("short", 1);
    const shortMask = getMask();
    check("SearchInput: a cut text fades out where it goes on; while typing only the far side of a caret at the end",
        isRightFade(restMask) && isLeftFade(typingMask) && caretInTextMask === "" && shortMask === "",
        "rest: " + restMask + " | typing: " + typingMask + " | caret in the text: " + caretInTextMask + " | short: " + shortMask);
    search.remove();
});

test("SearchInput: clearOnEscape: Escape clears the text and uses the key; an empty field leaves it to the page; off by default", async function () {
    const submitted = [];
    const search = SearchInput({ clearOnEscape: 1, onEnter: function (self) { submitted.push(self.getSearchText()); } });
    const plain = SearchInput({});
    const table = SmartTable({ itemLineCount: 2, style: { width: 500, height: "auto" } });
    // Returns 1 when the key was used (a Dialog around the field would not close)
    const pressEscape = function (input) {
        const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
        input.dispatchEvent(event);
        return event.defaultPrevented ? 1 : 0;
    };
    search.setValue("abc", 1);
    const usedWithText = pressEscape(search.txtSearch.inputElement);
    const isCleared = (search.getValue() === "" && submitted[submitted.length - 1] === "");
    const usedWhenEmpty = pressEscape(search.txtSearch.inputElement);
    plain.setValue("abc", 1);
    const usedByPlain = pressEscape(plain.txtSearch.inputElement);
    table.searchInput.setValue("abc", 1);
    table.searchKeyword = "abc";
    pressEscape(table.searchInput.txtSearch.inputElement);
    const isTableCleared = (table.searchKeyword === "" && table.searchInput.getValue() === "");
    const dataTable = DataTable({ width: 500, height: 300, showSearch: 1, columns: [{ key: "name", title: "Name" }], rows: [["Paris"], ["London"], ["Berlin"]] });
    dataTable.searchInput.setValue("paris", 1);
    dataTable.search("paris");
    const foundCount = dataTable.shownRows.length;
    pressEscape(dataTable.searchInput.txtSearch.inputElement);
    const isDataTableCleared = (foundCount === 1 && dataTable.shownRows.length === 3 && dataTable.searchInput.getValue() === "");
    check("SearchInput: clearOnEscape: Escape clears the text and uses the key; an empty field leaves it to the page; off by default",
        usedWithText === 1 && isCleared && usedWhenEmpty === 0 && usedByPlain === 0 && plain.getValue() === "abc" && isTableCleared && isDataTableCleared,
        "used with a text: " + usedWithText + ", cleared: " + isCleared + ", used when empty: " + usedWhenEmpty + ", plain: " + usedByPlain + " / " + plain.getValue() + ", SmartTable: " + isTableCleared + ", DataTable: " + isDataTableCleared + " (" + foundCount + " found)");
    search.remove();
    plain.remove();
    table.remove();
    dataTable.remove();
});
test("SearchInput: value at create shows its clear icon; typing changes value; setValue() calls onChange, setValue(value, 1) does not", async function () {
    const changes = [];
    const search = SearchInput({ value: "boat", onChange: function (self) { changes.push(self.value); } });
    await wait(80);
    const input = search.txtSearch.inputElement;
    const atCreate = [search.value, input.value, search.getValue(), changes.length, search.imgClearIcon.opacity > 0].join("|");
    input.value = "boats";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    search.setValue("ship");
    search.setValue("ship"); // the same text: no onChange
    search.setValue("car", 1);
    check("SearchInput: value at create shows its clear icon; typing changes value; setValue() calls onChange, setValue(value, 1) does not",
        atCreate === "boat|boat|boat|0|true" && changes.join(",") === "boats,ship" && search.value === "car" && input.value === "car",
        "at create: " + atCreate + ", changes: " + changes.join(",") + ", value: " + search.value);
    search.remove();
});

test("SearchInput: right / bottom place it (the default left / top does not win)", async function () {
    const SPACE = 20;
    const box = Box(0, 0, 500, 300, { color: "transparent" });
    const fields = createIn(box, function () {
        return {
            placed: SearchInput({ width: 200, height: 40, right: SPACE, bottom: SPACE }),
            plain: SearchInput({ width: 200, height: 40 }),
        };
    });
    const boxRect = box.elem.getBoundingClientRect();
    const placedRect = fields.placed.elem.getBoundingClientRect();
    const plainRect = fields.plain.elem.getBoundingClientRect();
    const rightSpace = Math.round(boxRect.right - placedRect.right);
    const bottomSpace = Math.round(boxRect.bottom - placedRect.bottom);
    const isPlainAtLeftTop = Math.round(plainRect.left - boxRect.left) === 0 && Math.round(plainRect.top - boxRect.top) === 0;
    check("SearchInput: right / bottom place it (the default left / top does not win)", rightSpace === SPACE && bottomSpace === SPACE && isPlainAtLeftTop, "right: " + rightSpace + ", bottom: " + bottomSpace + ", without a place at the left top: " + isPlainAtLeftTop);
    box.remove();
});

test("SearchInput ozden: the clear icon in the middle of the face of the box (its 3 px bottom line), the text 2 px over it; original as before", async function () {
    // The middles of the clear icon and of the text box, from the top of the field
    const middlesOf = function (params) {
        const field = SearchInput(Object.assign({ left: 20, top: 100, width: 300 }, params));
        const fieldTop = field.elem.getBoundingClientRect().top;
        const clear = field.imgClearIcon.elem.getBoundingClientRect();
        const text = field.txtSearch.inputElement.getBoundingClientRect();
        field.remove();
        return { clear: clear.top + clear.height / 2 - fieldTop, text: text.top + text.height / 2 - fieldTop };
    };
    const isAt = (value, expected) => Math.abs(value - expected) < 0.6;
    const ozden = middlesOf({ styleName: "ozden" }); // 44 px: a 1 px edge and a 3 px bottom line: the face is 1-41 (middle 21)
    const original = middlesOf({ styleName: "original" }); // 50 px: no edge, a 2 px bottom line: the middle of the whole box, as before
    const isOk = isAt(ozden.clear, 21) && isAt(ozden.text, 20) && isAt(original.clear, 25) && isAt(original.text, 25);
    check("SearchInput ozden: the clear icon in the middle of the face of the box (its 3 px bottom line), the text 2 px over it; original as before", isOk, "ozden: " + JSON.stringify(ozden) + ", original: " + JSON.stringify(original));
});

// *** STEPPER (comp/stepper.js)

test("Stepper: ozdenDark is the ozden shape in the colors of a dark page", async function () {
    const ozden = Stepper({ styleName: "ozden", value: 5, minValue: 1, maxValue: 10 });
    const ozdenDark = Stepper({ styleName: "ozdenDark", value: 5, minValue: 1, maxValue: 10 });
    const button = ozden.btnPlus.elem.getBoundingClientRect();
    const darkButton = ozdenDark.btnPlus.elem.getBoundingClientRect();
    const row = [ozdenDark.width, ozdenDark.height, darkButton.width === button.width, darkButton.height === button.height, ozdenDark.btnPlus.color, ozdenDark.lblValue.textColor];
    ozden.remove();
    ozdenDark.remove();
    check("Stepper: ozdenDark is the ozden shape in the colors of a dark page", row.join(" ") === "150 50 true true #232322 rgba(255, 255, 255, 0.88)", row.join(" "));
});

test("Stepper: style.button.border draws a line around the buttons (none by default)", async function () {
    const lined = Stepper({ style: { button: { border: 1, borderColor: "rgb(255, 0, 0)" } } });
    const plain = Stepper();
    const old = Stepper({ styleName: "ozden" });
    const linedLine = getComputedStyle(lined.btnPlus.elem);
    const plainLine = getComputedStyle(plain.btnPlus.elem);
    const oldLine = getComputedStyle(old.btnPlus.elem);
    const isLined = linedLine.borderTopWidth === "1px" && linedLine.borderTopColor === "rgb(255, 0, 0)";
    const isPlain = plainLine.borderTopWidth === "0px";
    const isOld = oldLine.borderTopWidth === "1px" && old.btnPlus.elem.offsetHeight === 42 && old.width === 150;
    check("Stepper: style.button.border draws a line around the buttons (none by default)", isLined && isPlain && isOld, "given: " + linedLine.borderTopWidth + " " + linedLine.borderTopColor + ", default: " + plainLine.borderTopWidth + ", ozden: " + oldLine.borderTopWidth + " / " + old.btnPlus.elem.offsetHeight + " px");
    lined.remove();
    plain.remove();
    old.remove();
});

// *** RANGE SLIDER (comp/range-slider.js)

// A slider where one value is 2 px: 224 px wide, a knob of 24 px, 0 - 100.
const makeRangeSlider = function (params) {
    return RangeSlider(Object.assign({ left: 40, top: 40, width: 224, lowValue: 20, highValue: 80 }, params));
};

const rangeXOf = function (slider, value) {
    return slider.elem.getBoundingClientRect().left + 12 + (value - slider.minValue) * 200 / (slider.maxValue - slider.minValue);
};

const rangePress = function (slider, type, value, pointerType, target) {
    const element = target || slider.elem;
    pointer(element, type, rangeXOf(slider, value), slider.elem.getBoundingClientRect().top + 22, pointerType || "mouse");
};

test("RangeSlider: the values stay on a step, inside the range and apart; setValues() and getValues()", async function () {
    const noValues = RangeSlider({ width: 224 });
    const atStart = noValues.getValues().join();
    noValues.remove();
    const slider = makeRangeSlider({ step: 5, minGap: 10 });
    await wait(20);
    const values = function () { return slider.getValues().join(); };
    const first = values();
    slider.setValues(23, 77);
    const onStep = values();
    slider.setValues(-50, 500);
    const inRange = values();
    slider.setValues(90, 10);
    const swapped = values();
    slider.setValues(50, 52);
    const apart = values();
    slider.setValues(100, 100);
    const atEnd = values();
    slider.setValues(0, 0);
    const atStartEnd = values();
    slider.setValues("20", "60");
    const texts = values();
    slider.setValues(null, 70);
    const onlyHigh = values();
    slider.setValues("not a number", 90);
    const wrong = values();
    slider.setStep(0.5);
    slider.setValues(10.3, 20.2);
    const half = values();
    slider.setMinValue(15);
    const newMin = values();
    slider.setMaxValue(18);
    const newMax = values();
    slider.setMinGap(0);
    slider.setValues(16, 16);
    const noGap = values();
    check("RangeSlider: the values stay on a step, inside the range and apart; setValues() and getValues()",
        atStart === "0,100" && first === "20,80" && onStep === "25,75" && inRange === "0,100" && swapped === "10,90" && apart === "50,60" && atEnd === "90,100" && atStartEnd === "0,10" &&
        texts === "20,60" && onlyHigh === "20,70" && wrong === "0,90" && half === "10.5,20.5" && newMin === "15,25" && newMax === "15,18" && noGap === "16,16",
        [atStart, first, onStep, inRange, swapped, apart, atEnd, atStartEnd, texts, onlyHigh, wrong, half, newMin, newMax, noGap].join(" | "));
    slider.remove();
});

test("RangeSlider: the knobs and the part between them stand at their values, also when the width changes", async function () {
    const slider = makeRangeSlider({ width: "100%" });
    const holder = Box({ left: 0, top: 0, width: 224, height: 44 });
    holder.elem.appendChild(slider.elem);
    slider.css.left = "0";
    slider.css.top = "0";
    await wait(20);
    const placesOf = function () {
        const around = slider.elem.getBoundingClientRect();
        const center = function (part) {
            const rect = part.elem.getBoundingClientRect();
            return Math.round(rect.left + rect.width / 2 - around.left);
        };
        const fill = slider.fill.elem.getBoundingClientRect();
        return [center(slider.lowKnob), center(slider.highKnob), Math.round(fill.left - around.left), Math.round(fill.right - around.left)].join();
    };
    const small = placesOf();
    holder.width = 424;
    await wait(20);
    const big = placesOf();
    slider.setValues(0, 100);
    const ends = placesOf();
    const barWidth = Math.round(slider.track.elem.getBoundingClientRect().width);
    check("RangeSlider: the knobs and the part between them stand at their values, also when the width changes",
        small === "52,172,52,172" && big === "92,332,92,332" && ends === "12,412,12,412" && barWidth === 424,
        [small, big, ends, barWidth].join(" | "));
    holder.remove();
});

test("RangeSlider: a drag moves a knob with no jump, stops at the other knob and at minGap; a press on the bar brings the nearest knob", async function () {
    const moves = [];
    let ends = 0;
    const slider = makeRangeSlider({ minGap: 10, onChange: function (self) { moves.push(self.getValues().join()); }, onChangeEnd: function () { ends++; } });
    await wait(20);
    const low = slider.lowKnob.elem;
    // Pressed 4 px beside its middle: it does not jump.
    pointer(low, "pointerdown", rangeXOf(slider, 20) + 4, 60, "mouse");
    const noJump = moves.length;
    pointer(low, "pointermove", rangeXOf(slider, 30) + 4, 60, "mouse");
    const moved = slider.lowValue;
    pointer(low, "pointermove", rangeXOf(slider, 95), 60, "mouse");
    const stoppedByGap = slider.lowValue;
    pointer(low, "pointerup", rangeXOf(slider, 95), 60, "mouse");
    const afterDrag = [ends, moves.length].join();
    moves.length = 0;
    ends = 0;
    rangePress(slider, "pointerdown", 10);
    const nearestLow = slider.lowValue;
    rangePress(slider, "pointerup", 10);
    rangePress(slider, "pointerdown", 95);
    const nearestHigh = slider.highValue;
    rangePress(slider, "pointermove", 85);
    const dragsOn = slider.highValue;
    rangePress(slider, "pointerup", 85);
    const barPresses = [moves.join("/"), ends].join(" ");
    ends = 0;
    moves.length = 0;
    pointer(slider.elem, "pointermove", rangeXOf(slider, 50), 60, "mouse");
    const noPress = moves.length;
    rangePress(slider, "pointerdown", 85, "mouse", slider.highKnob.elem);
    rangePress(slider, "pointerup", 85, "mouse", slider.highKnob.elem);
    const noMoveNoEnd = ends;
    slider.elem.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: rangeXOf(slider, 50), pointerId: 7, button: 2 }));
    const otherButton = slider.getValues().join();
    slider.setEnabled(0);
    rangePress(slider, "pointerdown", 50);
    rangePress(slider, "pointerup", 50);
    const notEnabled = slider.getValues().join();
    check("RangeSlider: a drag moves a knob with no jump, stops at the other knob and at minGap; a press on the bar brings the nearest knob",
        noJump === 0 && moved === 30 && stoppedByGap === 70 && afterDrag === "1,2" && nearestLow === 10 && nearestHigh === 95 && dragsOn === 85 && barPresses === "10,80/10,95/10,85 2" &&
        noPress === 0 && noMoveNoEnd === 0 && otherButton === "10,85" && notEnabled === "10,85",
        [noJump, moved, stoppedByGap, afterDrag, nearestLow, nearestHigh, dragsOn, barPresses, noPress, noMoveNoEnd, otherButton, notEnabled].join(" | "));
    slider.remove();
});

test("RangeSlider: from two knobs at one place the direction of the first move chooses; at an end the one that can move", async function () {
    const slider = makeRangeSlider({ lowValue: 50, highValue: 50 });
    await wait(20);
    const pressStack = function (at, to) {
        pointer(slider.highKnob.elem, "pointerdown", rangeXOf(slider, at), 60, "mouse");
        pointer(slider.highKnob.elem, "pointermove", rangeXOf(slider, to), 60, "mouse");
        pointer(slider.highKnob.elem, "pointerup", rangeXOf(slider, to), 60, "mouse");
        return slider.getValues().join();
    };
    const toRight = pressStack(50, 70);
    slider.setValues(50, 50);
    const toLeft = pressStack(50, 30);
    slider.setValues(100, 100);
    const atHighEnd = pressStack(100, 80);
    slider.setValues(0, 0);
    const atLowEnd = pressStack(0, 20);
    slider.setValues(50, 50);
    rangePress(slider, "pointerdown", 30);
    const barLeft = slider.getValues().join();
    rangePress(slider, "pointerup", 30);
    slider.setValues(50, 50);
    rangePress(slider, "pointerdown", 70);
    const barRight = slider.getValues().join();
    rangePress(slider, "pointerup", 70);
    check("RangeSlider: from two knobs at one place the direction of the first move chooses; at an end the one that can move",
        toRight === "50,70" && toLeft === "30,50" && atHighEnd === "80,100" && atLowEnd === "0,20" && barLeft === "30,50" && barRight === "50,70",
        [toRight, toLeft, atHighEnd, atLowEnd, barLeft, barRight].join(" | "));
    slider.remove();
});

test("RangeSlider: a finger on the bar: a tap moves a knob, a move to the side drags, the scroll of the page changes nothing; on a knob it drags at once", async function () {
    const moves = [];
    let ends = 0;
    const slider = makeRangeSlider({ onChange: function (self) { moves.push(self.getValues().join()); }, onChangeEnd: function () { ends++; } });
    await wait(20);
    rangePress(slider, "pointerdown", 40, "touch");
    const notYet = slider.lowValue;
    pointer(slider.elem, "pointermove", rangeXOf(slider, 40) + 2, 62, "touch");
    const smallMove = slider.lowValue;
    rangePress(slider, "pointerup", 40, "touch");
    const tap = [slider.lowValue, ends].join();
    slider.setValues(20, 80);
    ends = 0;
    rangePress(slider, "pointerdown", 40, "touch");
    rangePress(slider, "pointermove", 50, "touch");
    const dragged = slider.lowValue;
    rangePress(slider, "pointerup", 50, "touch");
    const afterDrag = ends;
    slider.setValues(20, 80);
    ends = 0;
    moves.length = 0;
    rangePress(slider, "pointerdown", 40, "touch");
    pointer(slider.elem, "pointercancel", rangeXOf(slider, 40), 200, "touch");
    const scrolled = [slider.getValues().join(), moves.length, ends].join();
    rangePress(slider, "pointermove", 70, "touch");
    const noPressAfter = slider.getValues().join();
    pointer(slider.highKnob.elem, "pointerdown", rangeXOf(slider, 80), 60, "touch");
    pointer(slider.highKnob.elem, "pointermove", rangeXOf(slider, 70), 60, "touch");
    pointer(slider.highKnob.elem, "pointerup", rangeXOf(slider, 70), 60, "touch");
    const onKnob = slider.highValue;
    const touchActions = [slider.elem.style.touchAction, slider.lowKnob.elem.style.touchAction].join();
    check("RangeSlider: a finger on the bar: a tap moves a knob, a move to the side drags, the scroll of the page changes nothing; on a knob it drags at once",
        notYet === 20 && smallMove === 20 && tap === "40,1" && dragged === 50 && afterDrag === 1 && scrolled === "20,80,0,0" && noPressAfter === "20,80" && onKnob === 70 && touchActions === "pan-y,none",
        [notYet, smallMove, tap, dragged, afterDrag, scrolled, noPressAfter, onKnob, touchActions].join(" | "));
    slider.remove();
});

test("RangeSlider: the keys of each knob, the other knob and minGap stop them; a screen reader hears the values", async function () {
    const moves = [];
    let ends = 0;
    const slider = makeRangeSlider({ step: 2, minGap: 4, formatValue: function (value) { return value + " TL"; }, onChange: function (self) { moves.push(self.getValues().join()); }, onChangeEnd: function () { ends++; } });
    await wait(20);
    const low = slider.lowKnob.elem;
    const high = slider.highKnob.elem;
    const results = [];
    const press = function (element, keyName) {
        const event = new KeyboardEvent("keydown", { key: keyName, bubbles: true, cancelable: true });
        element.dispatchEvent(event);
        results.push(slider.getValues().join());
        return event;
    };
    press(low, "ArrowRight");
    press(low, "ArrowUp");
    press(low, "ArrowLeft");
    press(low, "ArrowDown");
    press(low, "PageUp");
    press(low, "PageDown");
    press(high, "End");
    press(high, "Home");
    press(low, "End");
    press(low, "Home");
    const before = moves.length;
    const atLimit = press(low, "Home");
    const noMove = (moves.length === before);
    const other = press(low, "a");
    const roles = [low.getAttribute("role"), low.tabIndex, high.tabIndex, low.getAttribute("aria-label"), high.getAttribute("aria-label")].join();
    slider.setValues(20, 60);
    const aria = [low.getAttribute("aria-valuenow"), low.getAttribute("aria-valuetext"), low.getAttribute("aria-valuemin"), low.getAttribute("aria-valuemax"),
        high.getAttribute("aria-valuenow"), high.getAttribute("aria-valuemin"), high.getAttribute("aria-valuemax")].join();
    ends = 0;
    moves.length = 0;
    slider.setEnabled(0);
    press(low, "ArrowRight");
    const offState = [slider.lowValue, low.tabIndex, low.getAttribute("aria-disabled"), moves.length].join();
    slider.setEnabled(1);
    const onState = [low.tabIndex, low.getAttribute("aria-disabled")].join();
    check("RangeSlider: the keys of each knob, the other knob and minGap stop them; a screen reader hears the values",
        results.slice(0, 10).join("/") === "22,80/24,80/22,80/20,80/40,80/20,80/20,100/20,24/20,24/0,24" && atLimit.defaultPrevented && noMove && !other.defaultPrevented &&
        roles === "slider,0,0,Minimum,Maximum" && aria === "20,20 TL,0,56,60,24,100" && offState === "20,-1,true,0" && onState === "0,false",
        [results.join("/"), atLimit.defaultPrevented, noMove, other.defaultPrevented, roles, aria, offState, onState].join(" | "));
    slider.remove();
});

test("RangeSlider: the bubble of a knob that moves, in plain text; only one at a time; it goes away", async function () {
    const slider = makeRangeSlider({ formatValue: function (value) { return "<b>" + value + "</b>"; } });
    await wait(20);
    const isShown = function (knob) { return knob.lblValue.elem.getClientRects().length > 0; };
    const atStart = [isShown(slider.lowKnob), isShown(slider.highKnob)].join();
    pointer(slider.lowKnob.elem, "pointerdown", rangeXOf(slider, 20), 60, "mouse");
    pointer(slider.lowKnob.elem, "pointermove", rangeXOf(slider, 30), 60, "mouse");
    const whileMoving = [isShown(slider.lowKnob), isShown(slider.highKnob), slider.lowKnob.lblValue.elem.textContent, slider.lowKnob.lblValue.elem.querySelectorAll("b").length].join();
    const above = (slider.lowKnob.lblValue.elem.getBoundingClientRect().bottom < slider.lowKnob.elem.getBoundingClientRect().top);
    pointer(slider.lowKnob.elem, "pointerup", rangeXOf(slider, 30), 60, "mouse");
    const afterUp = isShown(slider.lowKnob);
    slider.highKnob.elem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    const afterKey = isShown(slider.highKnob);
    await wait(1100);
    const later = isShown(slider.highKnob);
    slider.remove();
    const quiet = makeRangeSlider({ showValueOnMove: 0 });
    await wait(20);
    pointer(quiet.lowKnob.elem, "pointerdown", rangeXOf(quiet, 20), 60, "mouse");
    pointer(quiet.lowKnob.elem, "pointermove", rangeXOf(quiet, 30), 60, "mouse");
    const quietShown = isShown(quiet.lowKnob);
    pointer(quiet.lowKnob.elem, "pointerup", rangeXOf(quiet, 30), 60, "mouse");
    quiet.remove();
    check("RangeSlider: the bubble of a knob that moves, in plain text; only one at a time; it goes away",
        atStart === "false,false" && whileMoving === "true,false,<b>30</b>,0" && above && !afterUp && afterKey && !later && !quietShown,
        [atStart, whileMoving, above, afterUp, afterKey, later, quietShown].join(" | "));
});

test("RangeSlider: setTheme() paints a new package, the values and the style of the page stay; remove() in a press", async function () {
    const slider = makeRangeSlider({ style: { knob: { size: 30 } } });
    await wait(20);
    const looks = function () {
        return [slider.fill.elem.style.backgroundColor, slider.track.elem.style.backgroundColor, slider.lowKnob.elem.offsetWidth, slider.styleName].join("|");
    };
    const light = looks();
    slider.setTheme("roundDark");
    const dark = looks();
    const values = slider.getValues().join();
    slider.setTheme("round");
    const back = looks();
    pointer(slider.lowKnob.elem, "pointerdown", rangeXOf(slider, 20), 60, "mouse");
    pointer(slider.lowKnob.elem, "pointermove", rangeXOf(slider, 30), 60, "mouse");
    const lowKnob = slider.lowKnob;
    slider.remove();
    slider.remove();
    pointer(document.body, "pointermove", 10, 10, "mouse");
    pointer(document.body, "pointerup", 10, 10, "mouse");
    const removed = [slider.isRemoved, lowKnob.isRemoved].join();
    check("RangeSlider: setTheme() paints a new package, the values and the style of the page stay; remove() in a press",
        light.endsWith("|30|round") && dark.includes("|30|roundDark") && light !== dark.replace("roundDark", "round") && values === "20,80" && back === light && removed === "1,1",
        [light, dark, values, back, removed].join(" || "));
});

// *** CODE EDITOR (comp/code-editor.js)

const partsOf = function (language, text, state) {
    return CodeEditor.tokenizeLine(text, state || null, CodeEditor.languages[language]);
};

const kindsOf = function (language, text, state) {
    return partsOf(language, text, state).parts.filter(function (part) { return part[0]; }).map(function (part) { return part[0] + ":" + part[1]; }).join(" ");
};

const makeEditor = function (params) {
    return CodeEditor(Object.assign({ left: 0, top: 0, width: 500, height: 200, language: "python" }, params || {}));
};

const editorKey = function (editor, name, extra) {
    const event = new KeyboardEvent("keydown", Object.assign({ key: name, bubbles: true, cancelable: true }, extra || {}));
    editor.textareaElem.dispatchEvent(event);
    return event;
};

test("CodeEditor: a double-click chooses the word without the space after it (Windows takes the space too)", async function () {
    const editor = CodeEditor({ left: 0, top: 0, width: 500, height: 200, language: "markdown", value: "- Latte: 95 lira\n   \n" });
    const area = editor.textareaElem;
    const chooseByDoubleClick = function (start, end) {
        area.focus();
        area.setSelectionRange(start, end); // (as the browser leaves it before the event)
        area.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        return editor.value.slice(area.selectionStart, area.selectionEnd);
    };
    const chosen = [chooseByDoubleClick(9, 12), chooseByDoubleClick(9, 11), chooseByDoubleClick(17, 20), chooseByDoubleClick(9, 17)];
    check("CodeEditor: a double-click chooses the word without the space after it, spaces alone and a line stay as they are",
        JSON.stringify(chosen) === JSON.stringify(["95", "95", "   ", "95 lira\n"]), JSON.stringify(chosen));
    // The right half of the last letter: the browser chooses the space alone, the mouse is still over the word
    const rect = area.getBoundingClientRect();
    const y = rect.top + 14;
    const placesOver = function (column) {
        const places = [];
        for (let x = Math.ceil(rect.left); x < rect.right; x++) if (editor.getPositionAt(x, y)?.column === column) places.push(x);
        return places;
    };
    const chooseSpaceAt = function (x) {
        area.setSelectionRange(11, 12);
        area.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: x, clientY: y }));
        return editor.value.slice(area.selectionStart, area.selectionEnd);
    };
    const halves = [chooseSpaceAt(placesOver(11).at(-1)), chooseSpaceAt(placesOver(12)[0])];
    check("CodeEditor: a double-click on the right half of the last letter chooses the word, on the space itself the space",
        JSON.stringify(halves) === JSON.stringify(["95", " "]), JSON.stringify(halves));
    editor.remove();
});

test("CodeEditor: Enter, Tab and insertText() at the lower edge scroll to the row of the caret, by no more than it needs", async function () {
    for (const wrapLines of [0, 1]) {
        const text = Array.from({ length: 30 }, function (_, i) { return "line " + (i + 1); }).join("\n");
        const editor = CodeEditor({ left: 0, top: 0, width: 300, height: 120, language: "markdown", wrapLines: wrapLines, value: text });
        const area = editor.textareaElem;
        const isSeen = function () {
            const place = editor.getPlaceOf(editor.cursorLine, editor.cursorColumn);
            return place.top >= area.scrollTop - 1 && place.top + place.height + 8 <= area.scrollTop + area.clientHeight + 1;
        };
        area.focus();
        area.setSelectionRange(text.length, text.length);
        area.scrollTop = area.scrollHeight;
        await wait(30);
        const before = area.scrollTop;
        const seen = [];
        editorKey(editor, "Enter");
        seen.push(isSeen());
        const step = area.scrollTop - before;
        editorKey(editor, "Enter");
        editor.insertText("\n- ");
        seen.push(isSeen());
        area.scrollTop = 0;
        editorKey(editor, "Tab");
        seen.push(isSeen());
        const height = editor.getPlaceOf(1).height;
        const middle = Math.round(area.scrollTop / 2);
        area.scrollTop = middle;
        const line = Math.ceil(middle / height) + 2;
        const place = editor.value.split("\n").slice(0, line).join("\n").length;
        area.setSelectionRange(place, place);
        editorKey(editor, "Enter");
        const isStill = area.scrollTop === middle;
        check("CodeEditor: the row of the caret is seen after Enter, insertText() and Tab (wrapLines " + wrapLines + "), a text that shows it does not move",
            seen.every(Boolean) && step > 0 && step <= height + 1 && isStill, JSON.stringify([seen, step, height, middle, area.scrollTop]));
        editor.remove();
    }
});

test("CodeEditor: Go is a language: its words, a call, a comment, and a raw string of many lines", async function () {
    const line = kindsOf("go", 'func add(a int) string { return name(nil) } // sum');
    const isLine = line === "keyword:func function:add builtin:int builtin:string keyword:return function:name keyword:nil comment:// sum";
    const opening = partsOf("go", "text := `first");
    const closing = partsOf("go", "second` + x", opening.state);
    const isRaw = opening.state === "`" && closing.state === null && closing.parts[0][0] === "string" && closing.parts[0][1] === "second`";
    check("CodeEditor: Go is a language: its words, a call, a comment, and a raw string of many lines",
        isLine && isRaw, [isLine, line, isRaw, opening.state, closing.state].join(" | "));
});

test("CodeEditor: Ruby is a language: its words, a symbol, a named value, #{} in a string, a heredoc and a =begin comment", async function () {
    const line = kindsOf("ruby", 'def total(items, font_size: 12) = @count + PRICES.size(:all) # sum');
    const isLine = line === "keyword:def function:total property:font_size: number:12 variable:@count builtin:PRICES function:size property::all comment:# sum";
    const text = kindsOf("ruby", 'puts "Hi #{name}!"');
    const isText = text === 'builtin:puts string:"Hi  variable:#{ variable:} string:!"';
    const heredoc = partsOf("ruby", "text = <<~TEXT.strip");
    const heredocLine = partsOf("ruby", "  first", heredoc.state);
    const heredocEnd = partsOf("ruby", "  TEXT", heredocLine.state);
    const isHeredoc = heredoc.state === "<<~TEXT" && heredocLine.parts[0][0] === "string" && heredocEnd.state === null;
    const opening = partsOf("ruby", "=begin");
    const inside = partsOf("ruby", "a note", opening.state);
    const closing = partsOf("ruby", "=end", inside.state);
    const isComment = opening.state === "=end" && inside.parts[0][0] === "comment" && closing.state === null;
    check("CodeEditor: Ruby is a language: its words, a symbol, a named value, #{} in a string, a heredoc and a =begin comment",
        isLine && isText && isHeredoc && isComment, [isLine, line, isText, text, isHeredoc, heredoc.state, isComment].join(" | "));
});

test("CodeEditor: the colors of a line by its language; a string or a comment of many lines goes on in the next line", async function () {
    const python = kindsOf("python", 'def add(a, b=1):  # sum "x"');
    const isPython = python === 'keyword:def function:add number:1 comment:# sum "x"';
    const words = kindsOf("python", "şif = print(self.if_x) if True else 'a\\'b'");
    const isUnicode = words === "builtin:print builtin:self keyword:if keyword:True keyword:else string:'a\\'b'";
    const opening = partsOf("python", 'x = """first');
    const middle = partsOf("python", "second", opening.state);
    const closing = partsOf("python", 'third""" + 1', middle.state);
    const isMultiLine = opening.state === '"""' && middle.state === '"""' && middle.parts[0][0] === "string" && closing.state === null && closing.parts[0][1] === 'third"""' && closing.parts[closing.parts.length - 1][0] === "number";
    const js = partsOf("javascript", "const a = `x /* y");
    const jsBlock = partsOf("javascript", "/* one", null);
    const jsBlockEnd = partsOf("javascript", "two */ let b", jsBlock.state);
    const isJs = js.state === "`" && jsBlock.state === "*/" && jsBlockEnd.state === null && jsBlockEnd.parts[0][1] === "two */" && kindsOf("javascript", "two */ let b", "*/").includes("keyword:let");
    const json = kindsOf("json", '{"name": "Ada", "age": 36, "ok": true}');
    const isJson = json === 'property:"name" string:"Ada" property:"age" number:36 property:"ok" keyword:true';
    const sql = kindsOf("sql", "SELECT name FROM t WHERE id = 1 -- x");
    const isSql = sql === "keyword:SELECT keyword:FROM keyword:WHERE number:1 comment:-- x";
    const css = kindsOf("css", 'color: #fff; /* c */');
    const isCss = css === "property:color variable:#fff comment:/* c */";
    const html = partsOf("html", '<a href="x">t</a> <!-- c');
    const htmlKinds = html.parts.filter(function (part) { return part[0]; }).map(function (part) { return part[0] + ":" + part[1]; }).join(" ");
    const isHtml = htmlKinds === 'tag:<a attribute:href string:"x" tag:> tag:</a tag:> comment:<!-- c' && html.state === "-->";
    const isText = kindsOf("text", "def if 1 'x' # y") === "";
    const bash = kindsOf("bash", 'echo "$HOME" $USER # c');
    const isBash = bash === 'builtin:echo string:"$HOME" variable:$USER comment:# c';
    check("CodeEditor: the colors of a line by its language; a string or a comment of many lines goes on in the next line",
        isPython && isUnicode && isMultiLine && isJs && isJson && isSql && isCss && isHtml && isText && isBash,
        [isPython, python, isUnicode, words, isMultiLine, isJs, isJson, json, isSql, sql, isCss, css, isHtml, htmlKinds, isText, isBash, bash].join(" | "));
});

test("CodeEditor: a Markdown text has a color for each of its parts, in a list and a quote too; a code keeps its signs, a name its _", async function () {
    const { tokenize } = CodeEditor.languages.markdown;
    const partsOf = function (line, state = null) {
        return tokenize(line, state).parts.map(function (part) { return part[0] + "=" + part[1]; }).join("|");
    };
    const lines = [
        ["# A **big** name", "mark=# |heading=A **big** name"],
        ["> said *so*", "mark=> |quote=said |italic=*so*"],
        ["- [ ] buy **bread** at https://a.com/x", "mark=- [ ] |=buy |bold=**bread**|= at |link=https://a.com/x"],
        ["2. `a*b*c` and [the page](b.md)!", "mark=2. |code=`a*b*c`|= and |link=[the page](b.md)|=!"],
        ["my_file_name and _so_ __very__", "=my_file_name and |italic=_so_|= |bold=__very__"],
        ["2 * 3 * 4", "=2 * 3 * 4"],
        ["---", "mark=---"],
        ["```js", "mark=```js"],
    ];
    const wrong = lines.filter(function ([line, wanted]) { return partsOf(line) !== wanted; }).map(function ([line]) { return partsOf(line); });
    const isCode = partsOf("# no name", "code") === "code=# no name" && tokenize("```js", null).state === "code" && tokenize("```", "code").state === null;
    // The text is the same, and a page can give every part its own color
    const text = lines.map(function ([line]) { return line; }).join("\n");
    const editor = makeEditor({ language: "markdown", value: text, style: { kinds: { heading: "rgb(1, 2, 3)" } } });
    await wait(50);
    const heading = editor.codeLayer.elem.querySelector(".code-editor-heading");
    const isOwn = getComputedStyle(heading).color === "rgb(1, 2, 3)" && editor.codeLayer.elem.textContent.trimEnd() === text;
    check("CodeEditor: a Markdown text has a color for each of its parts, in a list and a quote too; a code keeps its signs, a name its _",
        wrong.length === 0 && isCode && isOwn, wrong.join(" ") + [isCode, isOwn].join());
    editor.remove();
});

test("CodeEditor.colorHtml: a code as HTML in the colors of a package, escaped, a comment of many lines goes on; no editor", async function () {
    const html = CodeEditor.colorHtml("ALTER TABLE `<b>x</b>` ADD note text DEFAULT 'a&b' /* one\ntwo */ -- 5", "sql", "minimalDark");
    const keyword = CodeEditor.styles.minimalDark.kinds.keyword;
    const comment = CodeEditor.styles.minimalDark.kinds.comment;
    const isColored = html.includes('<span style="color: ' + keyword + '">ALTER</span>') && html.includes("&#39;a&amp;b&#39;") && html.includes("&lt;b&gt;x&lt;/b&gt;") && !html.includes("<b>");
    const isComment = html.includes('<span style="color: ' + comment + '">two */</span>');
    const lightComment = CodeEditor.colorHtml("-- c", "sql", "minimal");
    const isMerged = lightComment.includes(CodeEditor.MINIMAL_COLORS.kinds.comment) && CodeEditor.colorHtml("SELECT", "sql", "minimal").includes(CodeEditorDefaults.style.kinds.keyword);
    const label = Label({ left: 0, top: 0, width: 300, text: html });
    const isSameText = label.elem.textContent === "ALTER TABLE `<b>x</b>` ADD note text DEFAULT 'a&b' /* one\ntwo */ -- 5";
    check("CodeEditor.colorHtml: a code as HTML in the colors of a package, escaped, a comment of many lines goes on; no editor",
        isColored && isComment && isMerged && isSameText && CodeEditor.colorHtml("x", "nothing") === "x", html.slice(0, 160));
    label.remove();
});

test("CodeEditor: the words of a transaction are keywords of SQL (START TRANSACTION, BEGIN, COMMIT, ROLLBACK)", async function () {
    const kinds = kindsOf("sql", "START TRANSACTION; BEGIN; UPDATE t SET a = 1; COMMIT; ROLLBACK;");
    const expected = "keyword:START keyword:TRANSACTION keyword:BEGIN keyword:UPDATE keyword:SET number:1 keyword:COMMIT keyword:ROLLBACK";
    check("CodeEditor: the words of a transaction are keywords of SQL (START TRANSACTION, BEGIN, COMMIT, ROLLBACK)", kinds === expected, kinds);
});

test("CodeEditor: the text stays text; the drawn text lies exactly under the text of the textarea", async function () {
    const editor = makeEditor({ value: "<b>not bold</b>\n\tx = 'şğü'  # " + "long ".repeat(60) });
    await wait(30);
    const layer = editor.codeLayer.elem;
    const hasNoHtml = !layer.querySelector("b") && layer.textContent.includes("<b>not bold</b>");
    const area = editor.textareaElem;
    const style = editor.style.text;
    // WHY both: a browser may or may not count the padding at the right of a textarea in its scrollWidth.
    const widthWithOnePadding = area.scrollWidth - style.paddingX;
    const widthWithTwoPaddings = area.scrollWidth - 2 * style.paddingX;
    const isSameWidth = Math.min(Math.abs(layer.scrollWidth - widthWithOnePadding), Math.abs(layer.scrollWidth - widthWithTwoPaddings)) <= 1;
    const isSameFont = getComputedStyle(layer).fontFamily === getComputedStyle(area).fontFamily && getComputedStyle(layer).fontSize === getComputedStyle(area).fontSize && getComputedStyle(layer).lineHeight === getComputedStyle(area).lineHeight && getComputedStyle(layer).tabSize === getComputedStyle(area).tabSize;
    area.scrollLeft = 120;
    area.dispatchEvent(new Event("scroll"));
    const followsX = new DOMMatrix(getComputedStyle(layer).transform).m41 === style.paddingX - area.scrollLeft;
    check("CodeEditor: the text stays text; the drawn text lies exactly under the text of the textarea", hasNoHtml && isSameWidth && isSameFont && followsX,
        [hasNoHtml, layer.scrollWidth, area.scrollWidth, isSameFont, followsX].join(" "));
    editor.remove();
});

test("CodeEditor: setTextSize changes the letters, the lines and the numbers at once; the undo, the line at the top and the next style package keep it", async function () {
    const editor = CodeEditor({ left: 0, top: 0, width: 500, height: 200, value: Array.from({ length: 80 }, (_, i) => "line" + i).join("\n") });
    editor.focusEditor();
    editor.insertText("x");
    editor.scrollToLine(30);
    const before = editor.getPlaceOf(1, 5);
    editor.setTextSize(26, 40);
    const after = editor.getPlaceOf(1, 5);
    const topLine = editor.getTopLine();
    editor.setTheme("dark");
    const themed = editor.getPlaceOf(1, 5);
    const letterSize = getComputedStyle(editor.textareaElem).fontSize;
    document.execCommand("undo");
    const undone = editor.getValue().slice(0, 5);
    editor.setTextSize(20);
    const ownHeight = editor.getPlaceOf(1, 5).height;
    const small = CodeEditor({ left: 0, top: 0, width: 300, height: 100, style: { text: { fontSize: 12 }, gutter: { fontSize: 11 } } });
    small.setTextSize(16);
    const numberSizes = [editor.style.gutter.fontSize, small.style.gutter.fontSize].join();
    const isRight = before.height === 20 && after.height === 40 && themed.height === 40 && after.left > before.left * 1.8 && topLine === 30 &&
        letterSize === "26px" && undone === "line0" && ownHeight === 31 && numberSizes === "0,15";
    check("CodeEditor: setTextSize changes the letters, the lines and the numbers at once; the undo, the line at the top and the next style package keep it",
        isRight, [before.height, after.height, themed.height, before.left, after.left, topLine, letterSize, undone, ownHeight, numberSizes].join(" | "));
    editor.remove();
    small.remove();
});

test("CodeEditor ownUndo: the editor keeps its undo by itself: words, erased letters, its own keys, an input method; redo, a menu of the system and a closed iframe", async function () {
    let changes = 0;
    const editor = makeEditor({ value: "one\n", ownUndo: 1, onChange: function () { changes++; } });
    const area = editor.textareaElem;
    const type = function (text) { for (const letter of text) document.execCommand("insertText", false, letter); };
    const undoKey = function (extra) { return editorKey(editor, "z", Object.assign({ ctrlKey: true }, extra)); };
    area.focus();
    area.setSelectionRange(4, 4);
    type("two words");
    const frame = document.createElement("iframe"); // WebKit forgets the undo of the browser with it
    document.body.append(frame);
    frame.remove();
    const wasStopped = undoKey().defaultPrevented;
    const steps = [editor.getValue()];
    undoKey();
    steps.push(editor.getValue(), area.selectionStart);
    editor.undo(); // nothing is left: the text stays
    steps.push(editor.getValue());
    undoKey({ shiftKey: true });
    editor.redo();
    steps.push(editor.getValue(), area.selectionStart);
    const isWordByWord = steps.join("|") === "one\ntwo |one\n|4|one\n|one\ntwo words|13";

    document.execCommand("delete");
    document.execCommand("delete");
    editorKey(editor, "Enter");
    editor.insertText("x = 1");
    const written = editor.getValue();
    undoKey();
    undoKey();
    const isErased = editor.getValue() === "one\ntwo wor";
    undoKey();
    const isBack = written === "one\ntwo wor\nx = 1" && isErased && editor.getValue() === "one\ntwo words";

    // The menu of the browser asks with an event; a change after an undo ends the redo
    const menu = new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true });
    area.dispatchEvent(menu);
    const isOfMenu = menu.defaultPrevented && editor.getValue() === "one\ntwo ";
    type("!");
    editor.redo();
    const isNewWay = editor.getValue() === "one\ntwo !";

    // An input method writes a letter in more than one change
    for (const text of ["one\ntwo !k", "one\ntwo !ka"]) {
        area.value = text;
        area.dispatchEvent(new InputEvent("input", { isComposing: true, bubbles: true }));
    }
    area.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    editor.undo();
    const isOneLetter = editor.getValue() === "one\ntwo !";

    const changesBefore = changes;
    editor.undo();
    const tellsChange = changes === changesBefore + 1 && editor.value === editor.getValue();
    editor.setValue("new");
    editor.undo();
    const startsAgain = editor.getValue() === "new";

    // Without ownUndo the same function is the undo of the browser
    const plain = makeEditor({ value: "a" });
    plain.focusEditor();
    plain.insertText("b");
    plain.undo();
    const isOfBrowser = plain.getValue() === "a";
    plain.redo();
    const isAgain = plain.getValue().length === 2;

    const facts = [wasStopped, isWordByWord, isBack, isOfMenu, isNewWay, isOneLetter, tellsChange, startsAgain, isOfBrowser, isAgain];
    check("CodeEditor ownUndo: the editor keeps its undo by itself: words, erased letters, its own keys, an input method; redo, a menu of the system and a closed iframe",
        facts.every(Boolean), facts.join(" ") + " " + JSON.stringify(steps));
    editor.remove();
    plain.remove();
});

test("CodeEditor ownUndo: canUndo() and canRedo() say what the buttons of a page can do, onUndoChange tells only a change of them", async function () {
    const told = [];
    const editor = makeEditor({ value: "one", ownUndo: 1, onUndoChange: function (self) { told.push(self.canUndo() + "" + self.canRedo()); } });
    const isNothing = editor.canUndo() === 0 && editor.canRedo() === 0;
    editor.focusEditor();
    editor.textareaElem.setSelectionRange(3, 3);
    for (const letter of "two three") document.execCommand("insertText", false, letter);
    const isToldOnce = told.join() === "10"; // (two words: two steps)
    editor.undo();
    editor.undo();
    editor.redo();
    editor.redo();
    const isToldAtTheEnds = told.join() === "10,11,01,11,10";
    editor.setValue("new");
    const isOver = told.at(-1) === "00" && told.length === 6;
    const plain = makeEditor({ value: "a" });
    const isUnknown = plain.canUndo() === 1 && plain.canRedo() === 1;
    check("CodeEditor ownUndo: canUndo() and canRedo() say what the buttons of a page can do, onUndoChange tells only a change of them",
        isNothing && isToldOnce && isToldAtTheEnds && isOver && isUnknown, told.join(" "));
    editor.remove();
    plain.remove();
});

test("CodeEditor startRename: a name is written once for all its places, as one step of undo; its keys, a sign that is no letter, an empty name, a click and a change outside", async function () {
    const code = "let btnName;\n\nbtnName = Button({});\nbtnName.on(1, btnName);\n";
    const places = [{ line: 3, column: 1 }, { line: 1, column: 5 }, { line: 4, column: 1 }, { line: 4, column: 15 }];
    let ends = 0;
    const editor = makeEditor({ value: code, ownUndo: 1 });
    const area = editor.textareaElem;
    const named = function (name) { return code.replaceAll("btnName", name); };
    const begin = function () { return editor.startRename(places, 7, function () { ends++; }); };
    const type = function (text) { for (const letter of text) document.execCommand("insertText", false, letter); };

    const hasBegun = begin() === 1 && editor.isRenaming() && editor.getSelectedText() === "btnName" && editor.overLayer.children.length === 4;
    type("gün");
    const isWritten = editor.getValue() === named("gün") && area.selectionStart === named("gün").indexOf("gün = ") + 3 && editor.cursorLine === 3;
    const space = new InputEvent("beforeinput", { inputType: "insertText", data: " ", bubbles: true, cancelable: true });
    area.dispatchEvent(space);
    const enter = editorKey(editor, "Enter");
    const isEnded = space.defaultPrevented && enter.defaultPrevented && !editor.isRenaming() && ends === 1 && editor.overLayer.children.length === 0 && editor.getValue() === named("gün");
    editor.undo();
    const isOneStep = editor.getValue() === code;
    editor.redo();
    const isAgain = editor.getValue() === named("gün");
    editor.undo();

    // An empty name gets its old word back, and leaves no step of undo
    begin();
    document.execCommand("delete");
    const isEmpty = editor.getValue() === named("");
    editorKey(editor, "Escape");
    const isOldBack = isEmpty && editor.getValue() === code && ends === 2;
    editor.undo();
    const hasNoStep = editor.getValue() === code;

    // Undo while it goes on; the caret outside the name; a change outside it
    begin();
    type("a");
    editorKey(editor, "z", { ctrlKey: true });
    const isTakenBack = editor.getValue() === code && !editor.isRenaming();
    begin();
    type("b");
    area.setSelectionRange(0, 0);
    document.dispatchEvent(new Event("selectionchange"));
    type("// ");
    const isOutside = !editor.isRenaming() && editor.getValue() === "// " + named("b");
    editor.setValue(code);
    begin();
    area.setSelectionRange(code.length, code.length);
    type("x");
    const isEndedByChange = !editor.isRenaming() && editor.getValue() === code + "x";

    // An input method, and what can not begin
    editor.setValue(code);
    begin();
    area.setRangeText("か", area.selectionStart, area.selectionEnd, "end");
    area.dispatchEvent(new InputEvent("input", { isComposing: true, bubbles: true }));
    area.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    const isComposed = editor.getValue() === named("か");
    editor.endRename();
    editor.undo();
    const isComposedBack = editor.getValue() === code;
    const plain = makeEditor({ value: code });
    const isRefused = editor.startRename([{ line: 3, column: 1 }, { line: 3, column: 2 }], 7) === 0 && plain.startRename(places, 7) === 0;

    const facts = [hasBegun, isWritten, isEnded, isOneStep, isAgain, isOldBack, hasNoStep, isTakenBack, isOutside, isEndedByChange, isComposed, isComposedBack, isRefused];
    check("CodeEditor startRename: a name is written once for all its places, as one step of undo; its keys, a sign that is no letter, an empty name, a click and a change outside",
        facts.every(Boolean), facts.join(" ") + " " + JSON.stringify(editor.getValue()));
    editor.remove();
    plain.remove();
});

test("CodeEditor: getPlaceOf and getPositionAt name the same letter, also after a scroll and in wrapped lines; createOverCode goes with the scroll", async function () {
    const text = Array.from({ length: 40 }, function (_, i) { return "left: " + (100 + i) + ", // " + "word ".repeat(30); }).join("\n");
    const results = [0, 1].map(function (wrapLines) {
        const editor = makeEditor({ value: text, wrapLines: wrapLines });
        const area = editor.textareaElem;
        const mark = editor.createOverCode(function () { return Box({ left: 0, top: 0, width: 10, height: 10 }); });
        const markTop = mark.elem.getBoundingClientRect().top;
        area.scrollTop = 200;
        area.dispatchEvent(new Event("scroll"));
        const isFollowing = Math.abs(markTop - mark.elem.getBoundingClientRect().top - area.scrollTop) < 1;
        const line = editor.getTopLine() + 2;
        const isSame = [1, 7, 40, 100].every(function (column) {
            const place = editor.getPlaceOf(line, column);
            const layer = editor.overLayer.elem.getBoundingClientRect();
            if (layer.left + place.left > area.getBoundingClientRect().right - 20) return true; // not seen: scrolled sideways
            const found = editor.getPositionAt(layer.left + place.left + 1, layer.top + place.top + 3);
            return found && found.line === line && found.column === column;
        });
        const areaBox = area.getBoundingClientRect();
        const isNoLetter = editor.getPositionAt(areaBox.left - 5, areaBox.top + 20) === null;
        const isRemoved = (editor.remove(), !mark.elem.isConnected);
        return [isFollowing, isSame, isNoLetter, isRemoved].join();
    });
    const empty = makeEditor({ value: "" });
    const place = empty.getPlaceOf(9, 9);
    empty.remove();
    check("CodeEditor: getPlaceOf and getPositionAt name the same letter, also after a scroll and in wrapped lines; createOverCode goes with the scroll",
        results.every(function (result) { return result === "true,true,true,true"; }) && place.left === 0 && place.top === 0, results.join(" | ") + " " + JSON.stringify(place));
});

test("CodeEditor: only the lines that are seen are drawn; a big text stays fast; goToLine shows its line", async function () {
    const manyLines = [];
    for (let i = 1; i <= 100000; i++) manyLines.push("value_" + i + " = " + i + "  # line");
    const startedAt = performance.now();
    const editor = makeEditor({ value: manyLines.join("\n") });
    const createTime = performance.now() - startedAt;
    await wait(30);
    const drawnLines = editor.codeLayer.elem.textContent.split("\n").length;
    const isFew = drawnLines < 80 && editor.gutterLayer.elem.textContent.startsWith("1\n");
    editor.goToLine(50000);
    const area = editor.textareaElem;
    const lineTop = 49999 * editor.style.text.lineHeight;
    const isSeen = lineTop >= area.scrollTop && lineTop < area.scrollTop + area.clientHeight;
    const isCursorThere = editor.cursorLine === 50000 && editor.cursorColumn === 1;
    const hasItsText = editor.codeLayer.elem.textContent.includes("value_50000 = 50000");
    const isNumbered = editor.gutterLayer.elem.textContent.split("\n").includes("50000");
    const isMarked = editor.gutterLayer.elem.querySelector(".code-editor-active-number").textContent === "50000";
    const typeStart = performance.now();
    editor.insertText("x");
    const typeTime = performance.now() - typeStart;
    check("CodeEditor: only the lines that are seen are drawn; a big text stays fast; goToLine shows its line",
        isFew && isSeen && isCursorThere && hasItsText && isNumbered && isMarked && createTime < 2000 && typeTime < 1000,
        [isFew, drawnLines, isSeen, isCursorThere, hasItsText, isNumbered, isMarked, Math.round(createTime), Math.round(typeTime)].join(" "));
    editor.remove();
});

const FIND_KEY = (/mac/i.test(navigator.platform)) ? { metaKey: true } : { ctrlKey: true };

const findKey = function (elem, name, extra) {
    const event = new KeyboardEvent("keydown", Object.assign({ key: name, bubbles: true, cancelable: true }, extra || {}));
    elem.dispatchEvent(event);
    return event;
};

const typeFind = function (editor, text) {
    const input = editor.findField.inputElement;
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
};

const foundCountOf = function (editor) {
    const text = editor.lblFindCount.plainText;
    return (text === "No results") ? "0" : text.split(" / ").pop();
};

const marksOf = function (editor) {
    return [...editor.foundLayer.elem.querySelectorAll(".code-editor-found")].map(function (mark) { return mark.textContent; }).join(",");
};

test("CodeEditor find: Ctrl (Cmd) + F opens the bar with the selected word, the page does not get the key; Escape closes it", async function () {
    let pageKeys = 0;
    const countPageKey = function () { pageKeys++; };
    document.addEventListener("keydown", countPageKey);
    const editor = makeEditor({ value: "total = 1\nx = Total + total\n" });
    const hasNoBar = !editor.findBar && !editor.foundLayer;
    editor.textareaElem.focus();
    editor.textareaElem.setSelectionRange(14, 19);
    const opening = findKey(editor.textareaElem, "f", FIND_KEY);
    const input = editor.findField.inputElement;
    const isOpened = opening.defaultPrevented && editor.isFindOpen() === 1 && document.activeElement === input && input.value === "Total";
    const isMarked = marksOf(editor) === "total,Total,total" && editor.lblFindCount.plainText === "2 / 3";
    const isUnder = editor.codeArea.elem.getBoundingClientRect().top >= editor.findBar.elem.getBoundingClientRect().bottom - 1;
    const closing = findKey(input, "Escape");
    const isClosed = closing.defaultPrevented && !editor.isFindOpen() && document.activeElement === editor.textareaElem && editor.getSelectedText() === "Total" &&
        editor.codeArea.elem.offsetTop === 0;
    const isQuiet = pageKeys === 0;
    editor.setSearchable(0);
    const left = findKey(editor.textareaElem, "f", FIND_KEY);
    const isLeft = !left.defaultPrevented && !editor.isFindOpen() && pageKeys === 1;
    document.removeEventListener("keydown", countPageKey);
    check("CodeEditor find: Ctrl (Cmd) + F opens the bar with the selected word, the page does not get the key; Escape closes it",
        hasNoBar && isOpened && isMarked && isUnder && isClosed && isQuiet && isLeft,
        [hasNoBar, isOpened, isMarked, marksOf(editor), editor.lblFindCount.plainText, isUnder, isClosed, isQuiet, isLeft].join(" | "));
    editor.remove();
});

test("CodeEditor find: onFindToggle tells every opening and closing once (a key, a button of the page, Escape), not a new look", async function () {
    const told = [];
    const editor = makeEditor({ value: "one two", language: "text", onFindToggle: function (self) { told.push((self === editor) + ":" + self.isFindOpen()); } });
    editor.focusEditor();
    editorKey(editor, "f", { ctrlKey: true, metaKey: true });
    if (!editor.isFindOpen()) editor.openFind(); // (the other system)
    editor.openFind();
    editor.setTheme("dark");
    const isOpenOnce = told.join() === "true:1";
    editor.findField.inputElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    editor.closeFind();
    const isClosedOnce = told.join() === "true:1,true:0";
    editor.openFind();
    editor.setSearchable(0);
    check("CodeEditor find: onFindToggle tells every opening and closing once (a key, a button of the page, Escape), not a new look",
        isOpenOnce && isClosedOnce && told.join() === "true:1,true:0,true:1,true:0", told.join(" "));
    editor.remove();
});

test("CodeEditor find: Enter goes from place to place and around, a line far away and a place far at the right come into sight", async function () {
    const manyLines = [];
    for (let i = 1; i <= 3000; i++) manyLines.push((i % 1000 === 0) ? " ".repeat(300) + "needle" + i : "line " + i);
    const editor = makeEditor({ value: manyLines.join("\n"), language: "text" });
    editor.openFind();
    const input = editor.findField.inputElement;
    typeFind(editor, "needle");
    const seenAt = function () {
        const mark = editor.foundLayer.elem.querySelector(".code-editor-found-active");
        if (!mark) return "none";
        const rect = mark.getBoundingClientRect();
        const area = editor.textareaElem.getBoundingClientRect();
        const isSeen = rect.left >= area.left && rect.right <= area.right && rect.top >= area.top && rect.bottom <= area.bottom;
        return editor.cursorLine + ((isSeen) ? "" : "?");
    };
    const steps = [seenAt()];
    findKey(input, "Enter");
    steps.push(seenAt());
    findKey(input, "Enter");
    findKey(input, "Enter");
    steps.push(seenAt());
    findKey(input, "Enter", { shiftKey: true });
    steps.push(seenAt());
    findKey(input, "F3");
    steps.push(seenAt());
    const keepsFocus = document.activeElement === input;
    typeFind(editor, "nothing like it");
    const isEmpty = editor.lblFindCount.plainText === "No results" && marksOf(editor) === "";
    check("CodeEditor find: Enter goes from place to place and around, a line far away and a place far at the right come into sight",
        steps.join() === "1000,2000,1000,3000,1000" && keepsFocus && isEmpty, [steps.join(), keepsFocus, isEmpty].join(" | "));
    editor.remove();
});

test("CodeEditor find: match case, whole word, the letters i of Turkish and the marks of a pattern as plain letters", async function () {
    const editor = makeEditor({ value: "İstanbul istanbul ISTANBUL ıstanbul istanbullu\na.b a+b (a.b) axb\n<b>x</b>", language: "text" });
    editor.setFindText("istanbul");
    const isAnyCase = editor.lblFindCount.plainText === "1 / 5";
    editor.btnWholeWord.elem.click();
    const isWholeWord = editor.lblFindCount.plainText === "1 / 4" && editor.btnWholeWord.elem.getAttribute("aria-pressed") === "true";
    editor.btnMatchCase.elem.click();
    const isExact = marksOf(editor) === "istanbul";
    editor.btnWholeWord.elem.click();
    editor.btnMatchCase.elem.click();
    editor.setFindText("a.b");
    const isPlain = marksOf(editor) === "a.b,a.b";
    editor.setFindText("<b>");
    const isText = marksOf(editor) === "<b>" && !editor.foundLayer.elem.querySelector("b");
    check("CodeEditor find: match case, whole word, the letters i of Turkish and the marks of a pattern as plain letters",
        isAnyCase && isWholeWord && isExact && isPlain && isText, [isAnyCase, isWholeWord, isExact, isPlain, isText, marksOf(editor)].join(" | "));
    editor.remove();
});

test("CodeEditor find: the marks lie on the text, also in wrapped lines and after a scroll", async function () {
    const value = Array.from({ length: 60 }, function (_, i) { return "a note number " + i + " " + "with many words that go on ".repeat(6) + "needle"; }).join("\n");
    const results = [];
    for (const wrapLines of [0, 1]) {
        const editor = makeEditor({ value: value, language: "text", wrapLines: wrapLines, width: 360 });
        editor.setFindText("needle");
        for (let i = 0; i < 20; i++) editor.findNext();
        await wait(30);
        const mark = editor.foundLayer.elem.querySelector(".code-editor-found-active").getBoundingClientRect();
        // The same letters in the layer of the code
        const node = editor.codeLayer.elem.firstChild;
        const start = editor.foundLayer.elem.textContent.indexOf("needle", 0);
        const range = document.createRange();
        const places = [];
        for (let at = node.textContent.indexOf("needle"); at >= 0; at = node.textContent.indexOf("needle", at + 1)) {
            range.setStart(node, at);
            range.setEnd(node, at + 6);
            const rect = range.getBoundingClientRect();
            places.push(Math.abs(rect.left - mark.left) + Math.abs(rect.top - mark.top) + Math.abs(rect.width - mark.width));
        }
        results.push(start >= 0 && Math.min(...places) < 1.5 && editor.cursorLine === 21);
        editor.remove();
    }
    check("CodeEditor find: the marks lie on the text, also in wrapped lines and after a scroll", results.every(Boolean), results.join());
});

test("CodeEditor replace: one and the next, all of them in one step of undo and its redo; a read only editor has none", async function () {
    let changes = 0;
    const value = "one two one\nthree one\n";
    const editor = makeEditor({ value: value, language: "text", onChange: function () { changes++; } });
    editor.openFind(1);
    const isShown = editor.replaceRow.visible === 1 && editor.btnShowReplace.elem.getAttribute("aria-pressed") === "true";
    typeFind(editor, "one");
    const replaceInput = editor.replaceField.inputElement;
    replaceInput.focus();
    replaceInput.value = "1";
    findKey(replaceInput, "Enter");
    const isOne = editor.getValue() === "1 two one\nthree one\n" && document.activeElement === replaceInput && editor.lblFindCount.plainText === "1 / 2" && changes === 1;
    const count = editor.replaceAllFound("one more");
    const afterAll = "1 two one more\nthree one more\n";
    const isAll = count === 2 && editor.getValue() === afterAll && changes === 2 && document.activeElement === editor.textareaElem;
    const isTold = editor.lblFindCount.plainText === "2 replaced";
    const undo = findKey(editor.textareaElem, "z", { ctrlKey: true });
    const isBack = undo.defaultPrevented && editor.getValue() === "1 two one\nthree one\n" && changes === 3;
    findKey(editor.textareaElem, "z", { ctrlKey: true, shiftKey: true });
    const isAgain = editor.getValue() === afterAll;
    editor.insertText("x");
    const isOthers = !findKey(editor.textareaElem, "z", { ctrlKey: true }).defaultPrevented;
    // In one line: the undo of the browser
    editor.setValue("a b a", 1);
    editor.setFindText("a");
    editor.replaceAllFound("");
    const isLine = editor.getValue() === " b ";
    document.execCommand("undo");
    const isLineBack = editor.getValue() === "a b a";
    editor.setReadOnly(1);
    const isReadOnly = editor.replaceRow.visible === 0 && editor.btnShowReplace.visible === 0 && editor.replaceAllFound("z") === 0 && editor.getValue() === "a b a";
    check("CodeEditor replace: one and the next, all of them in one step of undo and its redo; a read only editor has none",
        isShown && isOne && isAll && isTold && isBack && isAgain && isOthers && isLine && isLineBack && isReadOnly,
        [isShown, isOne, isAll, isTold, isBack, isAgain, isOthers, isLine, isLineBack, isReadOnly, changes].join(" | "));
    editor.remove();
});

test("CodeEditor find: it follows a new text, a typed one and a new look; a text of 100000 lines stays fast", async function () {
    const editor = makeEditor({ value: "x = 1\ny = x\n" });
    editor.openFind(1);
    typeFind(editor, "x");
    editor.replaceField.text = "z";
    editor.setTheme("minimalDark");
    const isRemade = editor.isFindOpen() === 1 && editor.findField.text === "x" && editor.replaceField.text === "z" && marksOf(editor) === "x,x" && editor.replaceRow.visible === 1 &&
        editor.elem.querySelectorAll(".code-editor-find-field").length === 2;
    editor.insertText("x x");
    await wait(220);
    const isTyped = foundCountOf(editor) === "3";
    const manyLines = Array.from({ length: 100000 }, function (_, i) { return "value_" + i + " = " + i; }).join("\n");
    editor.setValue(manyLines);
    const isNew = foundCountOf(editor) === "0";
    let startedAt = performance.now();
    typeFind(editor, "value");
    const findTime = performance.now() - startedAt;
    startedAt = performance.now();
    const count = editor.replaceAllFound("result");
    const replaceTime = performance.now() - startedAt;
    const isReplaced = count === 100000 && editor.getValue() === manyLines.split("value").join("result");
    check("CodeEditor find: it follows a new text, a typed one and a new look; a text of 100000 lines stays fast",
        isRemade && isTyped && isNew && isReplaced && findTime < 1000 && replaceTime < 2000,
        [isRemade, isTyped, isNew, isReplaced, Math.round(findTime), Math.round(replaceTime), editor.lblFindCount.plainText].join(" | "));
    editor.remove();
});

// The numbers with the empty rows between them: "1..2" = line 1 has three rows
const editorRowsOf = function (editor) {
    return editor.gutterLayer.elem.textContent.replace(/\n/g, ".").replace(/\.(?=\d)/g, " ");
};

test("CodeEditor: goToLine(line, 0) shows the line and leaves the keyboard where it is", async function () {
    const other = Input({ left: 0, top: 0, width: 100, height: 30 });
    const editor = CodeEditor({ left: 0, top: 40, width: 400, height: 200, value: Array.from({ length: 300 }, function (_, i) { return "line " + (i + 1); }).join("\n") });
    await wait(50);
    other.inputElement.focus();
    editor.goToLine(200, 0);
    await wait(50);
    const isLeft = (document.activeElement == other.inputElement);
    const topLine = editor.getTopLine();
    const line = editor.cursorLine;
    editor.goToLine(10);
    const isTaken = (document.activeElement == editor.textareaElem);
    editor.remove();
    other.remove();
    check("CodeEditor: goToLine(line, 0) shows the line and leaves the keyboard where it is",
        isLeft && isTaken && line == 200 && topLine > 185 && topLine < 200,
        "left: " + isLeft + ", taken: " + isTaken + ", line: " + line + ", top: " + topLine);
});

test("CodeEditor wrapLines: a long line goes on in the next row under one number, its rows are the rows of the textarea at every width; typing, goToLine, a new width, a hidden editor", async function () {
    const LONG_LINE = "Thin leaves, silver-green on both sides; the first flowers opened a week earlier. ";
    const text = ["short", LONG_LINE.repeat(3), "", "\tşğü 😀 " + LONG_LINE, "x".repeat(150), "a    b    ".repeat(30), "last"].join("\n");
    const editor = makeEditor({ language: "text", value: text, wrapLines: 1, height: 100,
        style: { text: { fontFamily: "opensans", fontSize: 20, lineHeight: 30 } } });
    await document.fonts.ready;
    const area = editor.textareaElem;
    // WHY scrollHeight: the only number the browser gives of the rows of a textarea
    const isSameRows = function () {
        const rows = editor.gutterLayer.elem.textContent.split("\n").length;
        const height = area.scrollHeight - 2 * editor.style.text.paddingY;
        return height === rows * 30 && editor.codeLayer.elem.offsetHeight === height;
    };
    const wrongWidths = [];
    for (let width = 260; width < 560; width += 9.7) {
        editor.width = width;
        await waitForFrames(20); // onResize
        if (!isSameRows()) wrongWidths.push(width);
    }
    const isNeverSideways = area.scrollWidth === area.clientWidth;

    editor.width = 500;
    await waitForFrames(20);
    const rowsBefore = editorRowsOf(editor);
    area.focus();
    area.setSelectionRange(5, 5);
    editor.insertText(" " + LONG_LINE);
    const isTyped = isSameRows() && editorRowsOf(editor).startsWith("1.") && !rowsBefore.startsWith("1.");
    const isWholeLineMarked = editor.activeLine.height > 30 && editor.activeLine.height % 30 === 0;
    document.execCommand("undo");
    const isUndone = editorRowsOf(editor) === rowsBefore;

    editor.goToLine(7);
    const lastTop = editor.codeLayer.elem.offsetHeight - 30;
    const isLineSeen = lastTop >= area.scrollTop && lastTop < area.scrollTop + area.clientHeight && editor.cursorLine === 7;

    editor.setWrapLines(0);
    const isOneRow = editorRowsOf(editor) === "1 2 3 4 5 6 7" && area.scrollWidth > area.clientWidth && editor.activeLine.height === 30;
    editor.setWrapLines(1);
    const isBack = editorRowsOf(editor) === rowsBefore;

    editor.scrollToLine(4);
    await waitForFrames(30); // the scroll event
    editor.width = 300;
    await waitForFrames(40);
    const staysAtTop = editor.getTopLine() === 4 && area.scrollTop % 30 === 0 && isSameRows() && editor.cursorLine === 7;
    editor.width = 500;
    await waitForFrames(40);

    editor.visible = 0;
    await waitForFrames(30);
    editor.setValue("one\n" + LONG_LINE.repeat(4), 1);
    editor.visible = 1;
    await waitForFrames(40);
    const isRightAfterHidden = isSameRows() && editorRowsOf(editor).startsWith("1 2..");
    check("CodeEditor wrapLines: a long line goes on in the next row under one number, its rows are the rows of the textarea at every width; typing, goToLine, a new width, a hidden editor",
        wrongWidths.length === 0 && isNeverSideways && isTyped && isWholeLineMarked && isUndone && isLineSeen && isOneRow && isBack && staysAtTop && isRightAfterHidden,
        [wrongWidths.join(","), isNeverSideways, isTyped, isWholeLineMarked, isUndone, isLineSeen, isOneRow, isBack, staysAtTop, isRightAfterHidden, rowsBefore, editorRowsOf(editor)].join(" | "));
    editor.remove();
});

test("CodeEditor wrapLines: a text of 1 MB opens and takes a letter fast; the completion list is under the word in its row", async function () {
    const paragraph = "The first flowers opened on the south side of the garden, a week earlier than in the year before. ".repeat(5);
    const startedAt = performance.now();
    const editor = makeEditor({ language: "text", value: (paragraph + "\n\n").repeat(2100), wrapLines: 1 });
    const createTime = performance.now() - startedAt;
    await wait(30);
    editor.goToLine(2001);
    const typeStart = performance.now();
    editor.insertText("x");
    const typeTime = performance.now() - typeStart;
    const isNumbered = editor.gutterLayer.elem.querySelector(".code-editor-active-number").textContent === "2001";
    editor.remove();

    const FIRST_WORDS = "SELECT name, city, country, birthday, telephone, address, note, email FROM ";
    const sql = makeEditor({ language: "sql", value: FIRST_WORDS + "cus", wrapLines: 1, width: 300, completionItems: ["customers"] });
    const area = sql.textareaElem;
    area.focus();
    area.setSelectionRange(FIRST_WORDS.length + 3, FIRST_WORDS.length + 3);
    sql.openCompletion();
    const { paddingX, paddingY, lineHeight } = sql.style.text;
    // The word as the browser draws it in the code layer
    const drawn = document.createRange();
    const texts = document.createTreeWalker(sql.codeLayer.elem, NodeFilter.SHOW_TEXT);
    let lastText = null;
    while (texts.nextNode()) lastText = texts.currentNode;
    drawn.setStart(lastText, lastText.length - 3);
    drawn.setEnd(lastText, lastText.length);
    const wordRect = drawn.getBoundingClientRect();
    const itemRect = sql.completionRows.elem.querySelector(".code-editor-completion-text").getBoundingClientRect();
    const row = Math.floor((wordRect.top - area.getBoundingClientRect().top - paddingY) / lineHeight);
    const lineBottom = area.getBoundingClientRect().top + paddingY + (row + 1) * lineHeight;
    const isUnderTheWord = row > 0 && Math.abs(itemRect.left - wordRect.left) < 1 && Math.abs(sql.completionList.elem.getBoundingClientRect().top - lineBottom - 2) < 1;
    check("CodeEditor wrapLines: a text of 1 MB opens and takes a letter fast; the completion list is under the word in its row",
        createTime < 2000 && typeTime < 400 && isNumbered && isUnderTheWord,
        [Math.round(createTime), Math.round(typeTime), isNumbered, isUnderTheWord, row, wordRect.left, itemRect.left, paddingX].join(" "));
    sql.remove();
});

test("CodeEditor: Tab, Shift + Tab, Enter, Backspace and Ctrl + / edit the lines, and undo takes them back", async function () {
    const changes = [];
    const editor = makeEditor({ value: "def f():\n    a\n    b\nc", onChange: function (self) { changes.push(self.value.length); } });
    const area = editor.textareaElem;
    area.focus();

    area.setSelectionRange(0, 0);
    editorKey(editor, "Tab");
    const tabAtStart = area.value.startsWith("    def f");
    document.execCommand("undo");
    const undone = area.value.startsWith("def f") && editor.value === area.value;

    area.setSelectionRange(1, 1); // in "def": to the next stop
    editorKey(editor, "Tab");
    const tabToStop = area.value.startsWith("d   ef f");
    document.execCommand("undo");

    area.setSelectionRange(8, 8); // the end of "def f():"
    const enterEvent = editorKey(editor, "Enter");
    const opensLevel = area.value.startsWith("def f():\n    \n    a") && enterEvent.defaultPrevented;
    document.execCommand("undo");

    const lineB = area.value.indexOf("    b") + 5;
    area.setSelectionRange(lineB, lineB);
    editorKey(editor, "Enter");
    const keepsIndent = area.value.includes("    b\n    \nc");
    editorKey(editor, "Backspace");
    const backOneLevel = area.value.includes("    b\n\nc");
    document.execCommand("undo");
    document.execCommand("undo");

    const allStart = area.value.indexOf("    a");
    area.setSelectionRange(allStart, area.value.indexOf("c"));
    editorKey(editor, "Tab");
    const manyIndented = area.value === "def f():\n        a\n        b\nc" && area.selectionEnd - area.selectionStart === "        a\n        b".length;
    editorKey(editor, "Tab", { shiftKey: true });
    const manyBack = area.value === "def f():\n    a\n    b\nc";

    area.setSelectionRange(allStart, allStart);
    editorKey(editor, "/", { ctrlKey: true });
    const commented = area.value.includes("    # a\n");
    editorKey(editor, "/", { metaKey: true });
    const uncommented = area.value.includes("    a\n");

    editorKey(editor, "Escape");
    const tabLeaves = !editorKey(editor, "Tab").defaultPrevented;
    const tabStaysAfter = editorKey(editor, "Tab").defaultPrevented;

    const hasChanges = changes.length > 5 && editor.value === area.value;
    check("CodeEditor: Tab, Shift + Tab, Enter, Backspace and Ctrl + / edit the lines, and undo takes them back",
        tabAtStart && undone && tabToStop && opensLevel && keepsIndent && backOneLevel && manyIndented && manyBack && commented && uncommented && tabLeaves && tabStaysAfter && hasChanges,
        [tabAtStart, undone, tabToStop, opensLevel, keepsIndent, backOneLevel, manyIndented, manyBack, commented, uncommented, tabLeaves, tabStaysAfter, hasChanges, JSON.stringify(area.value)].join(" "));
    editor.remove();
});

test("CodeEditor: Shift + Tab and Ctrl + / with a caret alone keep it at its letter: the next letter does not take the place of the line", async function () {
    const start = "SELECT 1\n        WHERE a = 1\n    b";
    const editor = makeEditor({ value: start, language: "sql" });
    const area = editor.textareaElem;
    area.focus();
    // The key with the caret after the letters of before; what the text is, with a "|" at the caret, after the key and an "x"
    const pressAt = function (before, key, options) {
        editor.setValue(start, 1);
        const caret = start.indexOf(before) + before.length;
        area.setSelectionRange(caret, caret);
        editorKey(editor, key, options);
        const isCaret = (area.selectionStart === area.selectionEnd);
        document.execCommand("insertText", false, "x");
        return (isCaret ? "" : "SELECTED ") + area.value;
    };
    const results = [
        pressAt("a = 1", "Tab", { shiftKey: true }) === "SELECT 1\n    WHERE a = 1x\n    b",
        pressAt("SELECT 1\n      ", "Tab", { shiftKey: true }) === "SELECT 1\n    xWHERE a = 1\n    b", // in the indent
        pressAt("SELECT 1", "Tab", { shiftKey: true }) === "SELECT 1x\n        WHERE a = 1\n    b", // no indent: nothing to do
        pressAt("WHERE a", "/", { ctrlKey: true }) === "SELECT 1\n        -- WHERE ax = 1\n    b",
        pressAt("SELECT 1\n  ", "/", { ctrlKey: true }) === "SELECT 1\n  x      -- WHERE a = 1\n    b", // before the mark
    ];

    // The mark goes again, and one undo takes a change back with no line selected
    editor.setValue("-- SELECT 1", 1);
    area.setSelectionRange(11, 11);
    editorKey(editor, "/", { ctrlKey: true });
    results.push(area.value === "SELECT 1" && area.selectionStart === 8 && area.selectionEnd === 8);
    document.execCommand("undo");
    results.push(area.value === "-- SELECT 1" && area.selectionEnd - area.selectionStart < area.value.length && editor.value === area.value);

    check("CodeEditor: Shift + Tab and Ctrl + / with a caret alone keep it at its letter: the next letter does not take the place of the line",
        results.every(Boolean), results.join(" ") + " " + JSON.stringify(area.value));
    editor.remove();
});

test("CodeEditor: read only; setValue silent; changeDelay waits; the line and the column; the width of the numbers", async function () {
    let changes = 0;
    let cursors = 0;
    const editor = makeEditor({ value: "a\nb", changeDelay: 40, onChange: function () { changes++; }, onCursorChange: function () { cursors++; } });
    const area = editor.textareaElem;
    area.focus();
    editor.insertText("x");
    editor.insertText("y");
    const waits = changes === 0;
    await wait(120);
    const toldOnce = changes === 1;
    editor.setValue("one\ntwo\nthree", 1);
    await wait(80);
    const silent = changes === 1 && editor.value === "one\ntwo\nthree" && editor.getValue() === "one\ntwo\nthree";
    area.setSelectionRange(9, 9);
    area.dispatchEvent(new Event("keyup"));
    const isPlace = editor.cursorLine === 3 && editor.cursorColumn === 2 && cursors > 0;
    const activeTop = editor.activeLine.top;
    const isActivePlaced = activeTop === editor.style.text.paddingY + 2 * editor.style.text.lineHeight - area.scrollTop;
    area.setSelectionRange(0, 3);
    const isSelected = editor.getSelectedText() === "one";
    const narrow = editor.gutter.elem.offsetWidth;
    editor.setValue(new Array(1200).fill("x").join("\n"), 1);
    const wider = editor.gutter.elem.offsetWidth > narrow && editor.codeArea.elem.offsetLeft === editor.gutter.elem.offsetWidth;
    editor.setShowLineNumbers(0);
    const noNumbers = editor.gutter.elem.getClientRects().length === 0 && editor.codeArea.elem.offsetLeft === 0;
    editor.setShowLineNumbers(1);
    editor.setValue("abc", 1);
    editor.setReadOnly(1);
    area.setSelectionRange(0, 0);
    const tabEvent = editorKey(editor, "Tab");
    const readOnly = area.value === "abc" && area.readOnly && !tabEvent.defaultPrevented;
    editor.setReadOnly(0);
    area.focus();
    area.setSelectionRange(0, 0);
    editorKey(editor, "Tab");
    const editable = area.value === "    abc";
    check("CodeEditor: read only; setValue silent; changeDelay waits; the line and the column; the width of the numbers",
        waits && toldOnce && silent && isPlace && isActivePlaced && isSelected && wider && noNumbers && readOnly && editable,
        [waits, toldOnce, silent, isPlace, isActivePlaced, isSelected, wider, noNumbers, readOnly, editable].join(" "));
    editor.remove();
});

test("CodeEditor: setLanguage and setTheme change the colors; the text, the undo and a style of the page stay", async function () {
    const editor = makeEditor({ value: "def f(): pass", language: "text", style: { kinds: { string: "rgb(1, 2, 3)" } } });
    const area = editor.textareaElem;
    const spanCount = function () { return editor.codeLayer.elem.querySelectorAll("span").length; };
    const noColors = spanCount() === 0;
    editor.setLanguage("python");
    const hasColors = spanCount() >= 2;
    const keyword = editor.codeLayer.elem.querySelector(".code-editor-keyword");
    const lightColor = getComputedStyle(keyword).color;
    const lightGround = getComputedStyle(editor.elem).backgroundColor;
    area.focus();
    area.setSelectionRange(0, 0);
    editor.insertText("# x\n");
    editor.setTheme("dark");
    const darkKeyword = editor.codeLayer.elem.querySelector(".code-editor-keyword");
    const isDarker = getComputedStyle(darkKeyword).color !== lightColor && getComputedStyle(editor.elem).backgroundColor !== lightGround && editor.styleName === "dark";
    const keepsText = area.value === "# x\ndef f(): pass" && editor.value === area.value;
    const keepsPageStyle = editor.elem.style.getPropertyValue("--code-editor-string") === "rgb(1, 2, 3)";
    document.execCommand("undo");
    const undoWorks = area.value === "def f(): pass";
    editor.setTheme("light");
    const isBack = getComputedStyle(editor.elem).backgroundColor === lightGround;
    check("CodeEditor: setLanguage and setTheme change the colors; the text, the undo and a style of the page stay",
        noColors && hasColors && isDarker && keepsText && keepsPageStyle && undoWorks && isBack, [noColors, hasColors, isDarker, keepsText, keepsPageStyle, undoWorks, isBack].join(" "));
    editor.remove();
});

test("CodeEditor: minimal and minimalDark are lines with no fill; the code keeps its colors; setTheme goes back to light; MinimalAccent gives the caret its color", async function () {
    const editor = makeEditor({ styleName: "minimal", language: "sql", value: "-- the best\nSELECT name FROM people" });
    const groundOf = function (obj) { return getComputedStyle(obj.elem).backgroundColor; };
    const colorOf = function (kind) { return getComputedStyle(editor.codeLayer.elem.querySelector(".code-editor-" + kind)).color; };
    const lookOf = function () {
        const boxCss = getComputedStyle(editor.elem);
        return [groundOf(editor), groundOf(editor.gutter), boxCss.borderTopWidth, boxCss.borderTopLeftRadius].join(" ");
    };
    const NO_FILL = "rgba(0, 0, 0, 0)";
    const isMinimalLines = lookOf() === [NO_FILL, NO_FILL, "1px", "4px"].join(" ");
    const isReadableComment = colorOf("comment") === "rgb(104, 109, 117)" && colorOf("keyword") === "rgb(138, 47, 142)";
    editor.setTheme("minimalDark");
    const isDarkLines = lookOf() === [NO_FILL, NO_FILL, "1px", "4px"].join(" ") && colorOf("keyword") === "rgb(215, 162, 232)";
    editor.setTheme("light");
    const isLightBack = lookOf() === ["rgb(255, 255, 255)", "rgb(246, 246, 244)", "1px", "8px"].join(" ") && colorOf("comment") === "rgb(122, 127, 135)";
    MinimalAccent.addPackages("minimalTestCode", "#2A78D6");
    editor.setTheme("minimalTestCode");
    const caretColor = getComputedStyle(editor.textareaElem).caretColor;
    check("CodeEditor: minimal and minimalDark are lines with no fill; the code keeps its colors; setTheme goes back to light; MinimalAccent gives the caret its color",
        isMinimalLines && isReadableComment && isDarkLines && isLightBack && caretColor === "rgb(42, 120, 214)",
        [isMinimalLines, isReadableComment, isDarkLines, isLightBack, caretColor, lookOf()].join(" "));
    editor.remove();
});

// Typing as a person: one letter at a time (an input event of "insertText" for each)
const typeInEditor = function (text) {
    for (const letter of text) document.execCommand("insertText", false, letter);
};

// The texts of the rows of the completion list, or "" when it is closed
const completionTextsOf = function (editor) {
    if (!editor.isCompletionOpen()) return "";
    const rows = [...editor.completionRows.elem.children];
    return rows.map(function (row) { return row.querySelector(".code-editor-completion-text").textContent; }).join(",");
};

const pressCtrlSpace = function (editor) {
    return editorKey(editor, " ", { ctrlKey: true, code: "Space" });
};

test("CodeEditor completion: Ctrl + Space opens the list of the word; the typed letters narrow it (the items that start with them first); Enter puts the item in place of the whole word, in its case; one undo takes it back", async function () {
    const changes = [];
    const items = ["customers", { text: "Customer_Notes", kind: "table" }, { text: "my_customers", kind: "view" }, "orders"];
    const editor = makeEditor({ language: "sql", completeKeywords: 0, value: "SELECT * FROM cuxyz WHERE 1", completionItems: items, onChange: function (self) { changes.push(self.value); } });
    const area = editor.textareaElem;
    area.focus();
    area.setSelectionRange(16, 16); // after "cu"
    const shortcut = pressCtrlSpace(editor);
    const rowsAtFirst = completionTextsOf(editor);
    const firstRow = editor.completionRows.elem.children[0];
    const opened = shortcut.defaultPrevented && rowsAtFirst === "customers,Customer_Notes,my_customers";
    const hasAria = area.getAttribute("aria-expanded") === "true" && area.getAttribute("aria-activedescendant") === firstRow.id &&
        area.getAttribute("aria-controls") === editor.completionRows.elem.id && editor.completionRows.elem.getAttribute("role") === "listbox" &&
        firstRow.getAttribute("role") === "option" && firstRow.getAttribute("aria-selected") === "true" && document.activeElement === area;
    const isMarked = firstRow.querySelector(".code-editor-completion-match").textContent === "cu";
    typeInEditor("s");
    const rowsWithS = completionTextsOf(editor);
    typeInEditor("tomer_");
    const narrowed = rowsWithS === "customers,Customer_Notes,my_customers" && completionTextsOf(editor) === "Customer_Notes";
    const changesBefore = changes.length;
    const enterEvent = editorKey(editor, "Enter");
    const accepted = area.value === "SELECT * FROM Customer_Notes WHERE 1" && enterEvent.defaultPrevented && !editor.isCompletionOpen() &&
        area.selectionStart === 28 && editor.value === area.value && changes.length === changesBefore + 1;
    document.execCommand("undo");
    const undone = area.value === "SELECT * FROM customer_xyz WHERE 1" && !editor.isCompletionOpen();
    check("CodeEditor completion: Ctrl + Space opens the list of the word; the typed letters narrow it (the items that start with them first); Enter puts the item in place of the whole word, in its case; one undo takes it back",
        opened && hasAria && isMarked && narrowed && accepted && undone,
        [opened, rowsAtFirst, hasAria, isMarked, narrowed, rowsWithS, accepted, undone, JSON.stringify(area.value)].join(" | "));
    editor.remove();
});

test("CodeEditor completion: after \"parent.\" only its items, opened by the dot; a plain word never gets them; the keywords come after the items, in the case of the typed letters", async function () {
    const items = [
        { text: "customers", kind: "table" },
        { text: "email", kind: "column", description: "varchar(120)", parent: "customers" },
        { text: "name", kind: "column", parent: "Customers" },
        { text: "total", kind: "column", parent: "orders" },
        { text: "selected_rows", kind: "table" },
    ];
    const editor = makeEditor({ language: "sql", value: "", completionItems: items });
    const area = editor.textareaElem;
    area.focus();
    typeInEditor("SELECT customers.");
    const afterDot = completionTextsOf(editor);
    const firstRowText = editor.isCompletionOpen() ? editor.completionRows.elem.children[0].textContent : "";
    typeInEditor("na");
    const narrowed = completionTextsOf(editor);
    editorKey(editor, "Enter");
    const accepted = area.value === "SELECT customers.name";
    typeInEditor(" FROM na");
    const plainWord = completionTextsOf(editor); // no item, no keyword holds "na", and the columns are not for a plain word
    editor.setValue("", 1);
    area.focus();
    typeInEditor("SEL");
    const upperCase = completionTextsOf(editor);
    editor.setValue("", 1);
    area.focus();
    typeInEditor("sel");
    const lowerCase = completionTextsOf(editor);
    const isRight = afterDot === "email,name" && firstRowText === "emailvarchar(120)column" && narrowed === "name" && accepted &&
        plainWord === "" && upperCase === "selected_rows,SELECT" && lowerCase === "selected_rows,select";
    check("CodeEditor completion: after \"parent.\" only its items, opened by the dot; a plain word never gets them; the keywords come after the items, in the case of the typed letters",
        isRight, [afterDot, firstRowText, narrowed, accepted, plainWord, upperCase, lowerCase, JSON.stringify(area.value)].join(" | "));
    editor.remove();
});

test("CodeEditor completion: insertText is written in place of the text the list shows (a name that needs quotes); quotes typed already are not doubled; a parent in quotes has its items; a whole keyword comes before the name written like it", async function () {
    const TITLE = "CodeEditor completion: insertText is written in place of the text the list shows (a name that needs quotes); quotes typed already are not doubled; a parent in quotes has its items; a whole keyword comes before the name written like it";
    const items = [
        { text: "Users", insertText: '"Users"', kind: "table" },
        { text: "my table", insertText: '"my table"', kind: "table" },
        { text: "order", insertText: "`order`", kind: "table" },
        { text: "createdAt", insertText: '"createdAt"', kind: "column", parent: "Users" },
        { text: "a", kind: "column", parent: 'odd "name' },
    ];
    const editor = makeEditor({ language: "sql", value: "", completionItems: items });
    const area = editor.textareaElem;
    // text: typed letter by letter (after: the text behind the caret). Returns the list, then the text after Enter
    const complete = function (text, after = "") {
        editor.setValue(after, 1);
        area.focus();
        area.setSelectionRange(0, 0);
        typeInEditor(text);
        const shown = completionTextsOf(editor);
        const enter = editorKey(editor, "Enter");
        return shown + " > " + area.value + (enter.defaultPrevented && shown ? "" : " (no list)");
    };
    const results = [
        complete("us"),
        complete('"Us'),
        complete('"Us', '" u'),
        complete('"my ta'),
        complete('"Users".cr'),
        complete('u.x, "odd ""name".'),
        complete("ord"),
    ];
    const expected = [
        'Users > "Users"',
        'Users > "Users"',
        'Users > "Users" u',
        'my table,table,start > "my table"',
        'createdAt > "Users"."createdAt"',
        'a > u.x, "odd ""name".a',
        "order,order > `order`",
    ];
    editor.setValue("", 1);
    area.focus();
    typeInEditor("ORDER");
    const wholeKeyword = completionTextsOf(editor);
    editorKey(editor, "Enter");
    const isKeywordKept = wholeKeyword === "ORDER,order" && area.value.startsWith("ORDER") && !area.value.includes("`");
    const isRight = JSON.stringify(results) === JSON.stringify(expected) && isKeywordKept;
    check(TITLE, isRight, results.join(" | ") + " | " + wholeKeyword + " > " + JSON.stringify(area.value));
    editor.remove();
});

test("CodeEditor completion: Up and Down choose, Tab and a click put the item in; Escape closes only the list (the next Tab indents); on an item that is already the word, and with the list closed, Enter and Tab do their own work", async function () {
    const editor = makeEditor({ language: "python", value: "", completionItems: ["print_all", "printer", "pr_value"] });
    const area = editor.textareaElem;
    const activeIndex = function () {
        const rows = [...editor.completionRows.elem.children];
        return rows.findIndex(function (row) { return row.id === area.getAttribute("aria-activedescendant"); });
    };
    area.focus();
    typeInEditor("pri");
    const opened = completionTextsOf(editor) === "print_all,printer";
    editorKey(editor, "ArrowDown");
    const down = activeIndex();
    editorKey(editor, "ArrowDown");
    const wrapsDown = activeIndex();
    editorKey(editor, "ArrowUp");
    const wrapsUp = activeIndex();
    const tabEvent = editorKey(editor, "Tab");
    const tabAccepts = area.value === "printer" && tabEvent.defaultPrevented && !editor.isCompletionOpen();

    typeInEditor("\npr");
    const escapeEvent = editorKey(editor, "Escape");
    const escapeCloses = escapeEvent.defaultPrevented && !editor.isCompletionOpen();
    const tabAfterEscape = editorKey(editor, "Tab");
    const tabIndents = tabAfterEscape.defaultPrevented && area.value === "printer\npr  ";

    typeInEditor("\nprinter");
    const sameWordOpen = completionTextsOf(editor) === "printer";
    const enterOnWord = editorKey(editor, "Enter");
    const enterIsNewLine = enterOnWord.defaultPrevented && area.value === "printer\npr  \nprinter\n" && !editor.isCompletionOpen();

    typeInEditor("pr");
    editor.completionRows.elem.children[2].click();
    const clickAccepts = area.value === "printer\npr  \nprinter\npr_value" && !editor.isCompletionOpen() && document.activeElement === area;

    editor.setValue("def f():", 1);
    area.focus();
    area.setSelectionRange(8, 8);
    editorKey(editor, "Enter");
    editorKey(editor, "Tab");
    const closedKeys = area.value === "def f():\n        " && !editor.isCompletionOpen();
    check("CodeEditor completion: Up and Down choose, Tab and a click put the item in; Escape closes only the list (the next Tab indents); on an item that is already the word, and with the list closed, Enter and Tab do their own work",
        opened && down === 1 && wrapsDown === 0 && wrapsUp === 1 && tabAccepts && escapeCloses && tabIndents && sameWordOpen && enterIsNewLine && clickAccepts && closedKeys,
        [opened, down, wrapsDown, wrapsUp, tabAccepts, escapeCloses, tabIndents, sameWordOpen, enterIsNewLine, clickAccepts, closedKeys, JSON.stringify(area.value)].join(" | "));
    editor.remove();
});

test("CodeEditor completion: it opens while typing after minCompletionLetters (completeWhileTyping: 0: only Ctrl + Space), never in read only; the caret out of the word, a click outside, the wheel, blur and setValue close it; remove() takes it away", async function () {
    const FIRST_LINE = "SELECT 1;\n";
    const WORD_END = FIRST_LINE.length + 3; // after "cus"
    const editor = makeEditor({ language: "sql", value: FIRST_LINE, completionItems: ["customers", "cupboards"], minCompletionLetters: 3 });
    const area = editor.textareaElem;
    area.focus();
    area.setSelectionRange(FIRST_LINE.length, FIRST_LINE.length);
    typeInEditor("cu");
    const notYet = !editor.isCompletionOpen();
    typeInEditor("s");
    const opensAtThree = completionTextsOf(editor) === "customers";
    const listRect = editor.completionList.elem.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();
    const textRect = editor.completionRows.elem.querySelector(".code-editor-completion-text").getBoundingClientRect();
    const lineBottom = areaRect.top + editor.style.text.paddingY + 2 * editor.style.text.lineHeight; // the second line
    const isUnderTheWord = Math.abs(listRect.top - lineBottom - 2) < 1 && Math.abs(textRect.left - areaRect.left - editor.style.text.paddingX) < 1;

    area.setSelectionRange(0, 0); // in "SELECT"
    await wait(30); // WHY: selectionchange comes after the change of the caret
    const caretOut = !editor.isCompletionOpen();

    const reopen = function () {
        area.focus();
        area.setSelectionRange(WORD_END, WORD_END);
        pressCtrlSpace(editor);
        return editor.isCompletionOpen();
    };
    const opensAgain = reopen();
    pointer(document.body, "pointerdown", 1, 1, "mouse");
    const clickOutside = !editor.isCompletionOpen();
    reopen();
    area.dispatchEvent(new WheelEvent("wheel", { deltaY: 40, bubbles: true }));
    const wheel = !editor.isCompletionOpen();
    reopen();
    area.blur();
    const blur = !editor.isCompletionOpen();
    reopen();
    editor.setValue("SELECT 2;\ncus", 1);
    const setValue = !editor.isCompletionOpen();

    editor.setReadOnly(1);
    const readOnlyByKey = !reopen();
    editor.openCompletion();
    const readOnlyNever = readOnlyByKey && !editor.isCompletionOpen();
    editor.setReadOnly(0);

    const quiet = makeEditor({ language: "sql", value: "", completionItems: ["customers"], completeWhileTyping: 0 });
    quiet.textareaElem.focus();
    typeInEditor("cust");
    const quietWhileTyping = !quiet.isCompletionOpen();
    pressCtrlSpace(quiet);
    const quietByShortcut = completionTextsOf(quiet) === "customers";
    quiet.remove();

    const wasOpen = reopen();
    const listElem = editor.completionList.elem;
    editor.remove();
    const removed = wasOpen && !listElem.isConnected;
    check("CodeEditor completion: it opens while typing after minCompletionLetters (completeWhileTyping: 0: only Ctrl + Space), never in read only; the caret out of the word, a click outside, the wheel, blur and setValue close it; remove() takes it away",
        notYet && opensAtThree && isUnderTheWord && caretOut && opensAgain && clickOutside && wheel && blur && setValue && readOnlyNever && quietWhileTyping && quietByShortcut && removed,
        [notYet, opensAtThree, isUnderTheWord, caretOut, opensAgain, clickOutside, wheel, blur, setValue, readOnlyNever, quietWhileTyping, quietByShortcut, removed, listRect.top, lineBottom, textRect.left, areaRect.left].join(" "));
});

test("CodeEditor completion: the list has the look of the package (minimal: a line and no shadow, 28 px rows of 13 px, a line around the chosen row, the typed letters bold in the ink); setTheme makes it again; MinimalAccent gives the letters its color", async function () {
    const editor = makeEditor({ styleName: "minimal", language: "sql", value: "cu", completionItems: ["customers", "cups"] });
    const area = editor.textareaElem;
    const openAndRead = function () {
        area.focus();
        area.setSelectionRange(2, 2);
        editor.openCompletion();
        const row = editor.completionRows.elem.children[0];
        const listCss = getComputedStyle(editor.completionList.elem);
        const rowCss = getComputedStyle(row);
        const matchCss = getComputedStyle(row.querySelector(".code-editor-completion-match"));
        return [listCss.backgroundColor, listCss.borderTopWidth, listCss.borderTopLeftRadius, listCss.boxShadow, row.offsetHeight, rowCss.fontSize, rowCss.borderTopColor, matchCss.color, matchCss.fontWeight].join(" ");
    };
    const minimal = openAndRead();
    const isMinimal = minimal === "rgb(255, 255, 255) 1px 4px none 28 13px rgba(0, 0, 0, 0.45) rgb(31, 31, 31) 700";
    editor.setTheme("dark");
    const isListRemoved = editor.completionList === null;
    const dark = openAndRead();
    const isDark = dark.startsWith("rgb(35, 35, 34) 1px 8px") && dark.includes("rgb(111, 198, 205) 700");
    MinimalAccent.addPackages("minimalTestCompletion", "#2A78D6");
    editor.setTheme("minimalTestCompletion");
    const accent = openAndRead();
    const isAccent = accent.endsWith("rgb(42, 120, 214) 700");
    check("CodeEditor completion: the list has the look of the package (minimal: a line and no shadow, 28 px rows of 13 px, a line around the chosen row, the typed letters bold in the ink); setTheme makes it again; MinimalAccent gives the letters its color",
        isMinimal && isListRemoved && isDark && isAccent, [minimal, isListRemoved, dark, accent].join(" || "));
    editor.remove();
});

test("setTheme: LogView, ImageView, MenuBar and StatusBar change their package in place; the style of the page and the content stay", async function () {
    const groundOf = function (obj) { return getComputedStyle(obj.elem).backgroundColor; };
    const isDark = function (color) {
        const parts = color.match(/\d+/g).map(Number);
        return parts[0] + parts[1] + parts[2] < 3 * 128;
    };

    const log = LogView({ left: 0, top: 0, width: 400, height: 120, lines: [{ text: "Bad", level: "error", time: "01:02:03" }] });
    const logRow = logRows(log)[0];
    const logAtFirst = groundOf(log);
    const logTextAtFirst = getComputedStyle(logRow).color;
    log.setTheme("dark");
    const logIsDark = isDark(groundOf(log)) && log.styleName === "dark" && logRows(log)[0] === logRow;
    const logTextChanged = getComputedStyle(logRow).color !== logTextAtFirst && logRow.textContent === "01:02:03 ERROR Bad";
    log.setTheme("light");
    const logIsBack = groundOf(log) === logAtFirst && getComputedStyle(logRow).color === logTextAtFirst;
    log.remove();

    const view = await makeLoadedView(1000, 500, { style: { image: { color: "rgb(1, 2, 3)" } } });
    view.setZoomLevel(2);
    view.setTheme("dark");
    const viewIsDark = isDark(groundOf(view)) && isDark(groundOf(view.toolbar));
    const viewKeeps = view.zoomLevel === 2 && getComputedStyle(view.image.elem).backgroundColor === "rgb(1, 2, 3)" && view.image.elem.getClientRects().length > 0;
    view.clearImage();
    const noteAtDark = getComputedStyle(view.lblEmpty.elem).color;
    view.setTheme("light");
    const noteChanged = getComputedStyle(view.lblEmpty.elem).color !== noteAtDark;
    view.remove();

    const bar = StatusBar({ messageText: "Saved", messageTone: "success", items: ["UTF-8", { key: "z", text: "100%", onClick: function () { } }] });
    bar.setItemText("z", "125%");
    bar.setTheme("dark");
    const barIsDark = isDark(groundOf(bar)) && bar.lblMessage.plainText === "Saved" && bar.partList[1].obj.elem.textContent === "125%" && bar.partList[1].obj.elem.tagName === "BUTTON";
    bar.remove();

    const clicks = [];
    const menuBar = MenuBar({ menus: makeTestMenus(), onClick: function (self, item) { clicks.push(item.key); } });
    await wait(10);
    menuBar.setItemChecked("wrap", 0);
    const view3 = menuBar.menuList[3];
    const oldMenu = view3.contextMenu;
    view3.title.elem.focus();
    menuBar.setTheme("dark");
    const titleKeepsFocus = document.activeElement === view3.title.elem;
    const oldMenuGone = !document.body.contains(oldMenu.elem) && document.body.contains(menuBar.menuList[3].contextMenu.elem);
    const barDark = isDark(groundOf(menuBar)) && isDark(groundOf(menuBar.menuList[3].contextMenu));
    menuBar.menuList[3].title.elem.click();
    const keepsChecked = openMenuRows(menuBar.menuList[3].contextMenu)[0].getAttribute("aria-checked") === "false";
    menuBar.menuList[3].contextMenu.close();
    key(document.body, "keydown", "s", { ctrlKey: true });
    const shortcutRuns = clicks.join(" ") === "save";
    // setTheme in the onClick of an item: its menu is made again while its click runs.
    const selfBar = MenuBar({ menus: [{ text: "View", items: [{ text: "Dark", key: "d", onClick: function (self) { self.setTheme("dark"); } }] }] });
    await wait(10);
    selfBar.menuList[0].title.elem.click();
    let errorText = "";
    try { selfBar.menuList[0].contextMenu.clickItem(0); } catch (error) { errorText = error.message; }
    const selfIsDark = isDark(groundOf(selfBar)) && !errorText;
    selfBar.remove();
    menuBar.remove();

    check("setTheme: LogView, ImageView, MenuBar and StatusBar change their package in place; the style of the page and the content stay",
        logIsDark && logTextChanged && logIsBack && viewIsDark && viewKeeps && noteChanged && barIsDark && titleKeepsFocus && oldMenuGone && barDark && keepsChecked && shortcutRuns && selfIsDark,
        [logIsDark, logTextChanged, logIsBack, viewIsDark, viewKeeps, noteChanged, barIsDark, titleKeepsFocus, oldMenuGone, barDark, keepsChecked, shortcutRuns, selfIsDark, errorText].join(" "));
});

test("LogView, ImageView, MenuBar and StatusBar: the dark package changes their colors, and never the light one", async function () {
    const colorOf = function (obj) { return getComputedStyle(obj.elem).backgroundColor; };
    const pairs = [LogView, ImageView, MenuBar, StatusBar].map(function (Comp) {
        const light = Comp({});
        const dark = Comp({ styleName: "dark" });
        const lightAgain = Comp({ style: { box: { color: "rgb(1, 2, 3)" } } });
        const fresh = Comp({});
        const row = [colorOf(light), colorOf(dark), colorOf(lightAgain), colorOf(fresh)];
        light.remove();
        dark.remove();
        lightAgain.remove();
        fresh.remove();
        return row;
    });
    const isRight = pairs.every(function (row) { return row[0] !== row[1] && row[2] === "rgb(1, 2, 3)" && row[3] === row[0]; });
    check("LogView, ImageView, MenuBar and StatusBar: the dark package changes their colors, and never the light one", isRight, JSON.stringify(pairs));
});

test("CodeEditor: gutter.fontSize makes the line numbers smaller; the rows keep the height of the code and the code starts right after them", async function () {
    const make = function (fontSize) {
        return CodeEditor({ left: 0, top: 0, width: 400, height: 300, value: Array(12).fill("text").join("\n"),
            style: { text: { fontSize: 20, lineHeight: 30 }, gutter: { fontSize: fontSize } } });
    };
    const measure = function (editor) {
        const number = editor.gutterLayer.elem.querySelector(".code-editor-active-number");
        const gap = editor.codeArea.elem.getBoundingClientRect().left - editor.gutter.elem.getBoundingClientRect().right;
        return { size: getComputedStyle(number).fontSize, width: editor.gutter.elem.offsetWidth, gap: Math.abs(gap) < 1,
            rows: editor.gutterLayer.elem.offsetHeight === editor.codeLayer.elem.offsetHeight, numbers: editor.gutterLayer.elem.textContent.split("\n").length };
    };
    const same = make(0);
    const small = make(12);
    await wait(30);
    const a = measure(same);
    const b = measure(small);
    const isPlain = !same.gutterLayer.elem.querySelector("[style]");
    same.remove();
    small.remove();
    const isRight = a.size === "20px" && b.size === "12px" && b.width < a.width && a.gap && b.gap && a.rows && b.rows && b.numbers === 12 && isPlain;
    check("CodeEditor: gutter.fontSize makes the line numbers smaller; the rows keep the height of the code and the code starts right after them",
        isRight, JSON.stringify([a, b, isPlain])); // (the old code: 20px in both)
});
test("CodeEditor changeDelay: a silent new text is not told as a written one; the last letters come when the editor is left, or with flushChange()", async function () {
    const DELAY = 60;
    const told = [];
    const editor = CodeEditor({ width: 300, height: 120, value: "first note", changeDelay: DELAY, onChange: function (self) { told.push(self.value); } });
    const field = Input({ width: 100, height: 30 });
    const write = function (text) {
        editor.textareaElem.focus();
        editor.textareaElem.value = text;
        editor.textareaElem.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
    };

    // The page puts another text while an onChange waits: it is forgotten
    write("first note!");
    editor.setValue("second note", 1);
    await wait(DELAY * 2);
    const afterSilent = told.join();

    // The editor is left (a click on another note) before the typing rests
    write("second note!");
    field.inputElement.focus();
    const whenLeft = told.join();
    editor.setValue("third note", 1);
    await wait(DELAY * 2);
    const afterLeft = told.join();

    // A save by a key: the focus stays
    write("third note!");
    editor.flushChange();
    editor.flushChange();
    await wait(DELAY * 2);
    const afterFlush = told.join();

    // An editor that is removed tells nothing
    write("never told");
    editor.remove();
    await wait(DELAY * 2);
    check("CodeEditor changeDelay: a silent new text is not told as a written one",
        afterSilent === "" && whenLeft === "second note!" && afterLeft === "second note!" && afterFlush === "second note!,third note!" && told.length === 2,
        [afterSilent, whenLeft, afterLeft, afterFlush, told.length].join(" | "));
    field.remove();
});

test("CodeEditor: more file languages preserve the source", async function () {
    const source = "fn main() { /* sample */ }";
    for (const name of ["rust", "typescript", "markdown", "xml", "yaml", "toml", "c", "cpp", "java", "php"]) {
        const label = Label({ text: CodeEditor.colorHtml(source, name, "minimalDark") });
        check("CodeEditor: " + name, !!CodeEditor.languages[name] && label.elem.textContent === source);
        label.remove();
    }
});
