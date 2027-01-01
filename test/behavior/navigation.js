/* Bismillah */

/*
BEHAVIOR TESTS: NAVIGATION
The tests of test/behavior-test.htm for the ways through a page or an app (LeftMenu, BottomBar, AppBar, StepBar, SearchResults...).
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

// *** SEARCH RESULTS (comp/search-results.js)

test("SearchResults: the arrows choose a row and Escape keeps the list closed", async function () {
    const ITEMS = [{ text: "Dashboard" }, { text: "Orders" }, { text: "Reports" }];
    let selected = "";
    const input = document.createElement("input");
    page.elem.appendChild(input);
    input.style.cssText = "position: absolute; left: 10px; top: 10px; pointer-events: auto;";
    const results = SearchResults({ onSelect: function (self, item) { selected = item.text; } });
    results.attachTo(input);
    input.focus();
    // WHY setItems at every key: a SearchInput calls onSearch at every keyup, with the same text
    results.setItems(ITEMS, "a");
    key(input, "keydown", "ArrowDown");
    results.setItems(ITEMS, "a");
    key(input, "keydown", "ArrowDown");
    results.setItems(ITEMS, "a");
    key(input, "keydown", "Enter");
    check("SearchResults: the arrows choose a row (Enter opens the third one)", selected === "Reports", "opened: " + selected);
    results.setItems(ITEMS, "a");
    key(input, "keydown", "Escape");
    results.setItems(ITEMS, "a");
    check("SearchResults: Escape keeps the list closed for the same text", results.isOpened === 0);
    results.setItems(ITEMS, "ab");
    check("SearchResults: a new text opens it again", results.isOpened === 1);
    results.remove();
    input.remove();
});

// *** LEFT MENU (comp/left-menu.js)

test("LeftMenu: no ResizeObserver loop warning; the scrolling items get the room the bottom leaves, at once and after a resize", async function () {
    const warnings = [];
    const onError = function (event) { if (String(event.message).includes("ResizeObserver")) warnings.push(event.message); };
    window.addEventListener("error", onError);
    const menu = LeftMenu({ items: [{ key: "a", type: "button", text: "A", iconFile: "" }] });
    const bottomItem = menu.addItemToBottom({ key: "s", type: "button", text: "Settings", iconFile: "" });
    const roomAtOnce = menu.scrollableBox.height + menu.bottomBox.height;
    const scrollingAtOnce = menu.scrollableBox.height;
    await wait(60);
    bottomItem.height = bottomItem.height + 50; // (the bottom grows: its resize gives the room again)
    await wait(80);
    const roomAfter = menu.scrollableBox.height + menu.bottomBox.height;
    const shrink = scrollingAtOnce - menu.scrollableBox.height;
    window.removeEventListener("error", onError);
    menu.remove();
    const result = [warnings.length, roomAtOnce === roomAfter, shrink].join(" | ");
    check("LeftMenu: no ResizeObserver loop warning; the scrolling items get the room the bottom leaves, at once and after a resize",
        result === "0 | true | 50", result);
});

test("LeftMenu: a tap opens it first; direct selects at once", async function () {
    const clicked = [];
    const items = [{ key: "a", type: "button", text: "A", iconFile: "" }];
    const tapMenu = LeftMenu({ items: items, openOnClick: 1, itemHeight: 70, onItemClick: (self, item) => clicked.push(item.key) });
    const row = tapMenu.elem.querySelector("[style*='height: 70px']");
    check("LeftMenu: itemHeight is the height of a row", !!row);
    row.click();
    check("LeftMenu: the first tap only opens it", tapMenu.state === "expanded" && clicked.length === 0, tapMenu.state);
    row.click();
    check("LeftMenu: the second tap selects", clicked.length === 1 && tapMenu.state === "collapsed", clicked.length);
    tapMenu.remove();

    clicked.length = 0;
    const directMenu = LeftMenu({ items: items, openOnClick: "direct", itemHeight: 71, onItemClick: (self, item) => clicked.push(item.key) });
    directMenu.elem.querySelector("[style*='height: 71px']").click();
    check("LeftMenu: direct selects at once and stays closed", clicked.length === 1 && directMenu.state === "collapsed", clicked.length);
    directMenu.remove();
});

test("LeftMenu: iconSize and iconOpacity draw the icons as they are; without them the look keeps its own", async function () {
    const items = [{ key: "a", type: "button", text: "A", iconFile: "" }, { key: "b", type: "button", text: "B", iconFile: "" }];
    const own = LeftMenu({ styleName: "minimal", pinned: 1, items: items, iconSize: 16, iconOpacity: 1 });
    const plain = LeftMenu({ styleName: "minimal", pinned: 1, items: items });
    await wait(50);
    const iconOf = function (menu) { return basic.objectOf(menu.topBox.elem.children[0]).icon; };
    const lookOf = function (menu) { return [iconOf(menu).elem.offsetWidth, Number(iconOf(menu).elem.style.opacity)].join(); };
    check("LeftMenu: iconSize and iconOpacity draw the icons as they are; without them the look keeps its own",
        lookOf(own) === "16,1" && lookOf(plain) === "17,0.6", lookOf(own) + " / " + lookOf(plain));
    own.remove();
    plain.remove();
});

// An app with a text size of its own (90 to 120 %) left its menu at 13 px
test("LeftMenu: itemFontSize is the size of the items, the titles and the second lines grow with it; without it the look keeps its own", async function () {
    const items = [{ key: "title", type: "header", text: "Title" }, { key: "a", type: "button", text: "A", descriptionText: "Second", iconFile: "" }];
    const large = LeftMenu({ styleName: "minimal", pinned: 1, items: items, itemFontSize: 16 });
    const plain = LeftMenu({ styleName: "minimal", pinned: 1, items: items });
    const wide = LeftMenu({ pinned: 1, items: items });
    await wait(50);
    const sizesOf = function (menu) {
        const [header, row] = [...menu.topBox.elem.children].map(function (elem) { return basic.objectOf(elem); });
        const title = header.title ? header.title.elem : [...header.elem.querySelectorAll("*")].find(function (elem) { return elem.textContent === "Title" && !elem.children.length; });
        return [title, row.textLabel.elem, row.descriptionLabel.elem].map(function (elem) { return getComputedStyle(elem).fontSize; }).join(" ");
    };
    const sizes = [large, plain, wide].map(sizesOf);
    check("LeftMenu: itemFontSize is the size of the items, the titles and the second lines grow with it; without it the look keeps its own",
        sizes[0] === "15px 16px 14px" && sizes[1] === "12px 13px 11px" && sizes[2] === "12px 18px 13px", sizes.join(" / "));
    [large, plain, wide].forEach(function (menu) { menu.remove(); });
});

// The icon and the text of a compact row are a few px wider than the row: both gave way, and an icon of 16 px was drawn 15.56 px wide
test("LeftMenu: the text of a compact row gives way, its icon keeps its size", async function () {
    const items = [{ key: "a", type: "button", text: "A long name that has no room in the row", iconFile: "" },
        { key: "b", type: "button", text: "Two lines", descriptionText: "the second one", iconFile: "" }];
    const menu = LeftMenu({ styleName: "minimal", pinned: 1, expandedWidth: 182, items: items, iconSize: 16 });
    await wait(50);
    const rows = [...menu.topBox.elem.children].map(function (elem) { return basic.objectOf(elem); });
    const widths = rows.map(function (row) { return row.icon.elem.getBoundingClientRect().width; });
    const overs = rows.map(function (row) { return row.textLabel.elem.getBoundingClientRect().right - row.elem.getBoundingClientRect().right; });
    check("LeftMenu: the text of a compact row gives way, its icon keeps its size",
        widths.join() === "16,16" && overs.every(function (over) { return over <= -15; }), widths.join() + " / " + overs.join());
    menu.remove();
});

// 2026-11-05 (the user): a light theme for a light page
test("LeftMenu: the light package colors the menu, its line, its shadow while open and its scroll bar; a param wins; dark stays", async function () {
    const light = LeftMenu({ styleName: "light", openOnClick: 0 });
    const own = LeftMenu({ styleName: "light", openOnClick: 0, selectedColor: "#DCEBEC" });
    const dark = LeftMenu({ openOnClick: 0 });
    const closedShadow = light.elem.style.boxShadow;
    light.expand();
    const openShadow = light.elem.style.boxShadow;
    light.collapse();
    const isLight = light.backgroundColor === LeftMenu.styles.light.backgroundColor && Boolean(light.line) &&
        closedShadow === "" && openShadow !== "" && light.scrollBar.bar_color === LeftMenu.styles.light.scrollBarColor;
    const isOwn = own.selectedColor === "#DCEBEC" && own.backgroundColor === LeftMenu.styles.light.backgroundColor;
    const isDark = dark.backgroundColor === "#141414" && !dark.line && dark.scrollBar.bar_color === "#FFFFFF";
    check("LeftMenu: the light package colors the menu, its line, its shadow while open and its scroll bar; a param wins; dark stays",
        isLight && isOwn && isDark, "light: " + isLight + " (shadow closed / open: " + closedShadow + " / " + openShadow + "), own: " + isOwn + ", dark: " + isDark);
    light.remove();
    own.remove();
    dark.remove();
});

// 2026-12-22 (Ozden Files, the keyboard check): no item of the menu could be reached or pressed with the keyboard
test("LeftMenu: one stop of the Tab key; the arrows, Home and End go over the items, Enter and Space press; new items keep the focus", async function () {
    const pressed = [];
    const items = ["a", "b", "c"].map(function (key) { return { key: key, type: "button", text: key.toUpperCase(), iconFile: "" }; });
    items.splice(1, 0, { key: "title", type: "header", text: "Title" });
    const menu = LeftMenu({ pinned: 1, items: items, onItemClick: function (self, item) { pressed.push(item.key); } });
    menu.addItemToBottom({ key: "s", type: "button", text: "Settings", iconFile: "", dontSelect: 1 });
    const buttons = function () { return [...menu.elem.querySelectorAll('[role="button"]')]; };
    const stops = function () { return buttons().filter(function (elem) { return elem.tabIndex === 0; }).map(function (elem) { return elem.textContent; }).join(); };
    const press = function (key) {
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: key, bubbles: true, cancelable: true }));
        return document.activeElement.textContent;
    };
    const firstStop = stops();
    menu.setSelectedItem("b");
    const selectedStop = stops() + (buttons()[1].getAttribute("aria-current") || "");
    buttons()[0].focus({ focusVisible: true });
    const way = [press("ArrowDown"), press("ArrowDown"), press("ArrowDown"), press("ArrowDown"), press("Home"), press("ArrowUp"), press("End")].join();
    press("Enter");
    press("Home");
    press(" ");
    const isKept = menu.getSelectedItem().key === "a" && stops() === "A";
    press("ArrowDown");
    menu.setItems(items.slice().reverse());
    const afterItems = document.activeElement.textContent + stops();
    const result = [firstStop, selectedStop, way, pressed.join(), isKept, afterItems].join(" | ");
    menu.remove();
    check("LeftMenu: one stop of the Tab key; the arrows, Home and End go over the items, Enter and Space press; new items keep the focus",
        result === "A | Btrue | B,C,Settings,Settings,A,A,Settings | s,a | true | BB", result);
});

test("LeftMenu: a closed hover menu opens while the keyboard is in it; a click of the mouse gives no focus to an item", async function () {
    const menu = LeftMenu({ openOnClick: 0, items: [{ key: "a", type: "button", text: "A", iconFile: "" }] });
    const field = Input({ left: 300, top: 0 });
    const item = menu.elem.querySelector('[role="button"]');
    item.focus({ focusVisible: true });
    const opened = menu.state;
    field.inputElement.focus();
    const closed = menu.state;
    item.focus({ focusVisible: false }); // (as the press of a mouse does)
    const isGiven = document.activeElement === item;
    const result = [opened, closed, isGiven, menu.state].join(" | ");
    menu.remove();
    field.remove();
    check("LeftMenu: a closed hover menu opens while the keyboard is in it; a click of the mouse gives no focus to an item",
        result === "expanded | collapsed | false | collapsed", result);
});

// Ozden Files: the Eject of a disk stands at the end of its row
test("LeftMenu: the button at the end of a row does its work and does not open the item; the arrows reach it", async function () {
    const said = [];
    const items = [{ key: "a", type: "button", text: "A long name that has no room beside its button", iconFile: "", reorderable: 1,
            actionIconFile: "data:image/svg+xml;utf8,", actionText: "Eject" },
        { key: "b", type: "button", text: "B", iconFile: "" }];
    const create = function (params) {
        return LeftMenu({ styleName: "minimal", expandedWidth: 182, items: items, ...params,
            onReorder: function () { said.push("reorder"); },
            onItemClick: function (self, item) { said.push("open " + item.key); },
            onItemAction: function (self, item) { said.push("action " + item.key); } });
    };
    const menu = create({ pinned: 1 });
    await wait(50);
    const [first, second] = [...menu.topBox.elem.children].map(function (elem) { return basic.objectOf(elem); });
    const press = function (key) {
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: key, bubbles: true, cancelable: true }));
    };
    first.actionButton.elem.click();
    const byMouse = said.splice(0).join();
    check("LeftMenu: the button at the end of a row does its work and does not open the item", byMouse === "action a" && !second.actionButton, byMouse);

    first.elem.focus({ focusVisible: true });
    press("ArrowRight");
    const isReached = document.activeElement === first.actionButton.elem && first.elem.tabIndex === 0;
    press("Enter");
    press("ArrowLeft");
    const isBack = document.activeElement === first.elem;
    press("ArrowRight");
    press("ArrowDown");
    const isDown = document.activeElement === second.elem;
    press("ArrowRight");
    const isStill = document.activeElement === second.elem;
    const byKeys = [isReached, said.splice(0).join(), isBack, isDown, isStill].join(" | ");
    check("LeftMenu: the arrows go to the button of a row and back, Enter presses it", byKeys === "true | action a | true | true | true", byKeys);

    const textRect = first.textLabel.elem.getBoundingClientRect();
    const buttonRect = first.actionButton.elem.getBoundingClientRect();
    const menuRect = menu.elem.getBoundingClientRect();
    check("LeftMenu: a long name ends before the button of its row",
        textRect.right <= buttonRect.left && buttonRect.right < menuRect.right && first.elem.getAttribute("aria-label") === items[0].text,
        [textRect.right, buttonRect.left, buttonRect.right, menuRect.right].join());
    menu.remove();

    const isSeen = function (closedMenu) {
        const rect = basic.objectOf(closedMenu.topBox.elem.children[0]).actionButton.elem.getBoundingClientRect();
        const seen = closedMenu.elem.getBoundingClientRect();
        return rect.left < seen.right && rect.right > seen.left;
    };
    const closed = ["left", "right"].map(function (side) {
        const closedMenu = create({ side: side, openOnClick: 1 });
        const isSeenClosed = isSeen(closedMenu);
        closedMenu.expand();
        const isSeenOpen = isSeen(closedMenu);
        closedMenu.remove();
        return isSeenClosed + ">" + isSeenOpen;
    }).join();
    check("LeftMenu: a closed menu shows no button of a row, at both sides", closed === "false>true,false>true", closed);
});

// *** BOTTOM BAR (comp/bottom-bar.js) and BADGE (comp/badge.js)

const BOTTOM_BAR_ITEMS = [
    { iconFile: "../02-comp-examples/bottom-bar/icon1.png", text: "Home" },
    { iconFile: "../02-comp-examples/bottom-bar/icon2.png", text: "Basket" },
];

test("BottomBar: the selected box takes the color of the selected item", async function () {
    const ITEM_COLOR = "rgb(90, 187, 159)";
    const STYLE_COLOR = "rgb(20, 20, 20)";
    const items = [Object.assign({ color: ITEM_COLOR }, BOTTOM_BAR_ITEMS[0]), BOTTOM_BAR_ITEMS[1]];
    const bar = BottomBar({ bottom: 0, items: items, style: { selectedBox: { color: STYLE_COLOR } } });
    await wait(50);
    const firstColor = getComputedStyle(bar.selectedBox.elem).backgroundColor;
    bar.itemObjList[1].icon.elem.click();
    await wait(400);
    const secondColor = getComputedStyle(bar.selectedBox.elem).backgroundColor;
    check("BottomBar: the selected box takes the color of the selected item", firstColor === ITEM_COLOR && secondColor === STYLE_COLOR, "first: " + firstColor + ", second: " + secondColor);
    bar.remove();
});

test("BottomBar: without item colors, a color the page gives the selected box stays", async function () {
    const PAGE_COLOR = "rgb(205, 92, 92)";
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS });
    await wait(50);
    bar.selectedBox.color = PAGE_COLOR; // the default mobile template paints the circle itself
    bar.selectByIndex(1);
    await wait(400);
    const color = getComputedStyle(bar.selectedBox.elem).backgroundColor;
    check("BottomBar: without item colors, a color the page gives the selected box stays", color === PAGE_COLOR, "color: " + color);
    bar.remove();
});

test("BottomBar: a name of two words stays on one line, also while the bar grows", async function () {
    const items = BOTTOM_BAR_ITEMS.concat([{ iconFile: BOTTOM_BAR_ITEMS[0].iconFile, text: "Two Words" }]);
    const bar = BottomBar({ bottom: 0, items: items });
    await wait(50);
    const oneLineHeight = bar.itemObjList[0].label.elem.getBoundingClientRect().height;
    const lastItem = bar.itemObjList[2];
    lastItem.icon.elem.click();
    let highest = lastItem.label.elem.getBoundingClientRect().height;
    for (let frame = 0; frame < 30; frame++) {
        await basic.nextFrame();
        highest = Math.max(highest, lastItem.label.elem.getBoundingClientRect().height);
    }
    check("BottomBar: a name of two words stays on one line, also while the bar grows", highest <= oneLineHeight, highest + " / " + oneLineHeight);
    bar.remove();
});

test("BottomBar: selectedIconFile is the icon of the selected item; an item without it shows its iconFile there", async function () {
    const bar = BottomBar({ bottom: 0, items: [
        { iconFile: "../02-comp-examples/bottom-bar/icon1.png", selectedIconFile: "../02-comp-examples/bottom-bar/icon1s.png", text: "Home" },
        { iconFile: "../02-comp-examples/bottom-bar/icon2.png", text: "Basket" },
    ] });
    const selectedIcons = bar.itemObjList.map((item) => item.icon.i2.elem.getAttribute("src"));
    bar.remove();
    check("BottomBar: selectedIconFile is the icon of the selected item; an item without it shows its iconFile there",
        selectedIcons[0].endsWith("icon1s.png") && selectedIcons[1].endsWith("icon2.png"), selectedIcons.join(" | "));
});

test("BottomBar: the selected box is as wide after the name as before an icon smaller than its box", async function () {
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS,
        style: { layout: { iconBoxSize: 40, labelEndSpace: 0 }, icon: { width: 24, height: 24 } } });
    await wait(450);
    const item = bar.itemObjList[0];
    const selectedRect = bar.selectedBox.elem.getBoundingClientRect();
    const beforeIcon = item.icon.i1.elem.getBoundingClientRect().left - selectedRect.left;
    const afterName = selectedRect.right - item.label.elem.getBoundingClientRect().right;
    check("BottomBar: the selected box is as wide after the name as before an icon smaller than its box", Math.abs(beforeIcon - afterName) < 1, beforeIcon + " / " + afterName);
    bar.remove();
});

test("BottomBar: on a narrow screen the bar stays inside, its ends get smaller", async function () {
    const items = BOTTOM_BAR_ITEMS.concat(BOTTOM_BAR_ITEMS);
    const bar = BottomBar({ bottom: 0, width: 340, items: items });
    await wait(450);
    const barRect = bar.innerBox.elem.getBoundingClientRect();
    const boxRect = bar.elem.getBoundingClientRect();
    check("BottomBar: on a narrow screen the bar stays inside, its ends get smaller", barRect.left >= boxRect.left && barRect.right <= boxRect.right, barRect.width);
    bar.remove();
});

test("BottomBar: labelMode float shows the name over the selected item, then hides it", async function () {
    const bar = BottomBar({ bottom: 0, labelMode: "float", items: BOTTOM_BAR_ITEMS });
    await wait(50);
    const pill = bar.lblFloat;
    const isFirstShown = pill.text === "Home" && getComputedStyle(pill.elem).opacity === "1"; // no fade-in at the first view
    bar.itemObjList[1].icon.elem.click();
    await wait(450);
    const pillRect = pill.elem.getBoundingClientRect();
    const boxRect = bar.selectedBox.elem.getBoundingClientRect();
    const centerGap = Math.abs((pillRect.left + pillRect.width / 2) - (boxRect.left + boxRect.width / 2));
    const isNotCut = getComputedStyle(bar.elem).overflowY === "visible";
    const isOver = pill.text === "Basket" && getComputedStyle(pill.elem).opacity === "1" && pillRect.bottom <= boxRect.top && centerGap < 2;
    await wait(bar.floatLabelTime + 300);
    const isHidden = getComputedStyle(pill.elem).opacity === "0";
    check("BottomBar: labelMode float shows the name over the selected item, then hides it", isFirstShown && isOver && isNotCut && isHidden, "first: " + isFirstShown + ", over: " + isOver + " (center gap " + centerGap + "), not cut: " + isNotCut + ", hidden: " + isHidden);
    bar.remove();
});

test("BottomBar: the badge param goes to every item; a badge shows after setBadge", async function () {
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS, badge: { showZero: 1, dotForOne: 0 } });
    await wait(30);
    const statesBefore = bar.itemObjList.map(function (item) { return item.badge.state; }).join(",");
    const badge = bar.itemObjList[1].badge;
    bar.setBadge(1, 0);
    const zero = badge.state + ":" + badge.label.text;
    bar.setBadge(1, 1);
    const one = badge.state + ":" + badge.label.text;
    bar.setBadge(1, "");
    const removed = badge.state;
    check("BottomBar: the badge param goes to every item; a badge shows after setBadge", statesBefore === "hidden,hidden" && zero === "number:0" && one === "number:1" && removed === "hidden", [statesBefore, zero, one, removed].join(" / "));
    bar.remove();
});

test("BottomBar: an item is a button; Enter chooses it like a click", async function () {
    let clickedIndex = -1;
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS, onItemClick: function (self, item, index) { clickedIndex = index; } });
    await wait(30);
    const button = bar.itemObjList[1].icon.elem;
    const isButton = button.getAttribute("role") === "button" && button.getAttribute("aria-label") === "Basket" && button.tabIndex === 0;
    key(button, "keydown", "Enter");
    check("BottomBar: an item is a button; Enter chooses it like a click", isButton && clickedIndex === 1 && bar.selectedIndex === 1, "button: " + isButton + ", onItemClick: " + clickedIndex);
    bar.remove();
});

test("BottomBar: the name of the selected item is in the middle of the selected box, not higher", async function () {
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS });
    await wait(50);
    const labelRect = bar.itemObjList[0].label.elem.getBoundingClientRect();
    const boxRect = bar.selectedBox.elem.getBoundingClientRect();
    const centerGap = (labelRect.top + labelRect.height / 2) - (boxRect.top + boxRect.height / 2);
    check("BottomBar: the name of the selected item is in the middle of the selected box, not higher", Math.abs(centerGap) < 1, "center gap: " + centerGap);
    bar.remove();
});

test("BottomBar: the first view does not move, also when a name gets wider later (a font that loads late); a click moves", async function () {
    const MOTION_ON_TIME = 100; // ms: setMotion() is on after 40 ms
    const bar = BottomBar({ bottom: 0, items: BOTTOM_BAR_ITEMS });
    await wait(MOTION_ON_TIME);
    let movesBefore = 0;
    let movesAfter = 0;
    let isClicked = 0;
    bar.elem.addEventListener("transitionrun", function () {
        if (isClicked) movesAfter++;
        else movesBefore++;
    });
    bar.itemObjList[0].label.plainText = "Home Page";
    await wait(MOTION_ON_TIME);
    isClicked = 1;
    bar.itemObjList[1].icon.elem.click();
    await wait(MOTION_ON_TIME);
    check("BottomBar: the first view does not move, also when a name gets wider later (a font that loads late); a click moves", movesBefore === 0 && movesAfter > 0, "moves before the click: " + movesBefore + ", after it: " + movesAfter);
    bar.remove();
});

test("Badge: showZero shows 0, dotForOne: 0 shows 1 as a number; the defaults are as before", async function () {
    const holder = Box(0, 0, 60, 60);
    const badge = createIn(holder, function () { return Badge({ value: 0, showZero: 1, dotForOne: 0 }); });
    const plain = createIn(holder, function () { return Badge({ value: 1 }); });
    const zero = badge.state + ":" + badge.label.text;
    badge.setValue(1);
    const one = badge.state + ":" + badge.label.text;
    badge.setValue("");
    const empty = badge.state;
    const plainOne = plain.state;
    plain.setValue(0);
    const plainZero = plain.state;
    const isRight = zero === "number:0" && one === "number:1" && empty === "hidden" && plainOne === "dot" && plainZero === "hidden";
    check("Badge: showZero shows 0, dotForOne: 0 shows 1 as a number; the defaults are as before", isRight, [zero, one, empty, plainOne, plainZero].join(" / "));
    holder.remove();
});

test("Badge: light and dark are a pill in the danger color with a white number and a ring, ozden as before; dotStyle places the dot", async function () {
    const host = Box(0, 0, 60, 60, { color: "transparent" });
    const made = createIn(host, function () {
        return {
            light: Badge({ styleName: "light", value: 5 }),
            dark: Badge({ styleName: "dark", value: 120 }),
            ozden: Badge({ value: 5 }),
            placed: Badge({ value: 1, dotStyle: { top: 10, right: 12 } }),
        };
    });
    await wait(30);
    const lookOf = function (badge) {
        const style = getComputedStyle(badge.label.elem);
        return [style.backgroundColor, style.color, style.borderTopWidth, style.borderTopColor, style.minWidth, badge.label.elem.textContent].join(" ");
    };
    const light = lookOf(made.light);
    const dark = lookOf(made.dark);
    const ozden = lookOf(made.ozden);
    const dot = made.placed.dot.elem.style.top + " " + made.placed.dot.elem.style.right;
    host.remove();
    check("Badge: light and dark are a pill in the danger color with a white number and a ring, ozden as before; dotStyle places the dot",
        light === "rgb(217, 83, 79) rgb(255, 255, 255) 2px rgb(255, 255, 255) 18px 5"
            && dark === "rgb(224, 96, 90) rgb(255, 255, 255) 2px rgb(26, 26, 25) 18px 99+"
            && ozden.startsWith("rgb(205, 92, 92) rgba(0, 0, 0, 0.85) 1px") && dot === "10px 12px",
        [light, dark, ozden, dot].join(" | "));
});

// *** APP BAR, PAGE HEADER, SETTINGS ROW (comp/app-bar.js, comp/page-header.js, comp/settings-row.js)

test("AppBar: the title stands at the left (after the back button) or in the middle of the bar", async function () {
    const BAR_WIDTH = 600;
    const holder = Box(0, 0, BAR_WIDTH, 200, { color: "transparent" });
    const bar = createIn(holder, function () { return AppBar({ titleText: "Settings", titleAlign: "left" }); });
    const placeOfTitle = function () {
        const barRect = bar.elem.getBoundingClientRect();
        const rect = bar.lblTitle.elem.getBoundingClientRect();
        return { left: Math.round(rect.left - barRect.left), right: Math.round(barRect.right - rect.right) };
    };
    const atLeft = placeOfTitle();
    bar.setBackVisible(1);
    const afterBack = placeOfTitle();
    bar.setTitleAlign("center");
    const inMiddle = placeOfTitle();
    const isLeft = atLeft.left === 20 && afterBack.left === 70;
    const isMiddle = inMiddle.left === inMiddle.right && bar.lblTitle.elem.style.textAlign === "center";
    check("AppBar: the title stands at the left (after the back button) or in the middle of the bar", isLeft && isMiddle, JSON.stringify({ atLeft: atLeft, afterBack: afterBack, inMiddle: inMiddle }));
    holder.remove();
});

test("PageHeader: the back link calls onBack (a click, Enter, Space; a held key once)", async function () {
    let backs = 0;
    const header = PageHeader({ titleText: "Security", backText: "Settings", onBack: function () { backs++; } });
    header.btnBack.elem.click();
    key(header.btnBack.elem, "keydown", "Enter");
    key(header.btnBack.elem, "keydown", " ");
    key(header.btnBack.elem, "keydown", " ", { repeat: true });
    check("PageHeader: the back link calls onBack (a click, Enter, Space; a held key once)", backs === 3, "onBack: " + backs);
    header.remove();
});

test("SettingsRow: setDescriptionText moves the title up from the middle and back", async function () {
    const TEXT_SHIFT = 14; // style.layout.textShift
    const SLIDE_WAIT = 450; // ms: the slide is 0.3 s
    const row = SettingsRow({ width: 600, titleText: "Video Quality" });
    await wait(60); // WHY: setMotion() turns the slide on a moment after the creation (no motion at the first view)
    const middleOfTitle = function () {
        const rowRect = row.elem.getBoundingClientRect();
        const rect = row.lblTitle.elem.getBoundingClientRect();
        return Math.round(rect.top + rect.height / 2 - rowRect.top);
    };
    const inMiddle = middleOfTitle();
    row.setDescriptionText("Remaining disk space: 2.3GB");
    await wait(SLIDE_WAIT);
    const withText = middleOfTitle();
    const textOpacity = getComputedStyle(row.lblDesc.elem).opacity;
    row.setDescriptionText("");
    await wait(SLIDE_WAIT);
    const back = middleOfTitle();
    const isMoved = Math.abs(inMiddle - withText - TEXT_SHIFT) <= 1 && Math.abs(back - inMiddle) <= 1 && textOpacity === "1";
    check("SettingsRow: setDescriptionText moves the title up from the middle and back", isMoved, "middle: " + inMiddle + ", with a text: " + withText + ", again: " + back + ", text opacity: " + textOpacity);
    row.remove();
});

test("SettingsRow: a click on a control in the row is not a click of the row", async function () {
    let clicks = 0;
    const row = SettingsRow({
        titleText: "Theme",
        onClick: function () { clicks++; },
        control: function () { return Box({ width: 40, height: 40, clickable: 1 }); },
    });
    row.controlObject.elem.click();
    const afterControl = clicks;
    row.elem.click();
    check("SettingsRow: a click on a control in the row is not a click of the row", afterControl === 0 && clicks === 1, "after the control: " + afterControl + ", after the row: " + clicks);
    row.remove();
});

// *** ACTION TAB BAR (comp/action-tab-bar.js)

test("ActionTabBar: setValue moves the line under the tab, the + calls onAction", async function () {
    let changes = 0;
    let actions = 0;
    const bar = ActionTabBar({
        items: [{ key: "a", text: "A" }, { key: "b", text: "B" }, { key: "c", text: "C" }],
        onChange: function () { changes++; },
        onAction: function () { actions++; },
    });
    const lineLeft = function () { return new DOMMatrix(getComputedStyle(bar.indicator.elem).transform).m41; };
    const startLeft = lineLeft();
    bar.setValue("c");
    bar.indicator.elem.getAnimations().forEach(function (motion) { motion.finish(); }); // WHY: the end of the slide, without waiting
    const moved = lineLeft() - startLeft;
    const expected = 2 * (bar.style.item.width + bar.style.item.gap);
    const isSelected = bar.tabList.elem.children[2].getAttribute("aria-selected") === "true";
    bar.btnAction.elem.click();
    check("ActionTabBar: setValue moves the line under the tab, the + calls onAction", bar.value === "c" && changes === 1 && Math.abs(moved - expected) < 1 && isSelected && actions === 1, "value: " + bar.value + ", onChange: " + changes + ", moved: " + moved + " (" + expected + "), selected: " + isSelected + ", onAction: " + actions);
    bar.remove();
});

// *** STEP BAR (comp/step-bar.js)

test("StepBar: behind, now and not reached; the lines join the circles; setStep(), next(), previous() stay in range", async function () {
    const bar = StepBar({ left: 0, top: 0, width: 400, steps: ["Cart", { key: "a", text: "<b>Address</b>", description: "Street" }, "Pay", "Done"], currentStep: 1 });
    await wait(20);
    const columns = Array.from(bar.row.elem.children);
    const circleText = function (index) { return columns[index].querySelector("svg") ? "check" : columns[index].children[2].textContent; };
    const states = [0, 1, 2, 3].map(circleText).join();
    const current = columns.map(function (column) { return column.getAttribute("aria-current") || "-"; }).join();
    const plain = [bar.elem.querySelectorAll("b").length, bar.elem.textContent.includes("<b>Address</b>")].join();
    const circleRect = columns[1].children[2].getBoundingClientRect();
    const before = columns[1].children[0].getBoundingClientRect();
    const after = columns[0].children[1].getBoundingClientRect();
    const joined = (Math.abs((before.top + before.height / 2) - (circleRect.top + circleRect.height / 2)) <= 1 && before.right < circleRect.left && after.right >= before.left - 1);
    bar.next();
    bar.next();
    bar.next();
    bar.next();
    const allDone = [bar.getStep(), columns.every(function (column) { return !!column.querySelector("svg"); })].join();
    bar.previous();
    bar.setStep(-4);
    const atStart = bar.getStep();
    bar.setStep("2");
    const fromText = bar.getStep();
    check("StepBar: behind, now and not reached; the lines join the circles; setStep(), next(), previous() stay in range",
        states === "check,2,3,4" && current === "-,step,-,-" && plain === "0,true" && joined && allDone === "4,true" && atStart === 0 && fromText === 2,
        [states, current, plain, joined, allDone, atStart, fromText].join(" | "));
    bar.remove();
});

test("StepBar: a step that is behind can be clicked (and Enter), not the others; canGoBack: 0 none", async function () {
    const clicks = [];
    const bar = StepBar({ left: 0, top: 0, width: 400, steps: ["A", "B", "C"], currentStep: 1, onStepClick: function (self, index) { clicks.push(index); } });
    await wait(20);
    const columns = Array.from(bar.row.elem.children);
    columns.forEach(function (column) { column.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    key(columns[0], "keydown", "Enter");
    const tabs = columns.map(function (column) { return column.tabIndex; }).join();
    const roles = columns.map(function (column) { return column.getAttribute("role"); }).join();
    bar.remove();
    const closed = StepBar({ left: 0, top: 0, width: 400, steps: ["A", "B"], currentStep: 1, canGoBack: 0, onStepClick: function (self, index) { clicks.push("no " + index); } });
    closed.row.elem.children[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    closed.remove();
    check("StepBar: a step that is behind can be clicked (and Enter), not the others; canGoBack: 0 none",
        clicks.join() === "0,0" && tabs === "0,-1,-1" && roles === "button,listitem,listitem", [clicks.join(), tabs, roles].join(" | "));
});

test("StepBar: setSteps(), showTitles: 0, setTheme()", async function () {
    const bar = StepBar({ left: 0, top: 0, width: 400, steps: ["A", "B", "C"], currentStep: 2, style: { circle: { size: 36 } } });
    await wait(20);
    bar.setSteps(["X", "Y"]);
    const after = [bar.row.elem.children.length, bar.getStep()].join();
    const circle = bar.row.elem.children[0].children[2];
    const light = circle.style.backgroundColor;
    bar.setTheme("dark");
    const dark = [circle.style.backgroundColor !== light, circle.offsetWidth].join();
    bar.remove();
    const quiet = StepBar({ left: 0, top: 0, width: 400, steps: ["A", "B"], showTitles: 0 });
    const titles = Array.from(quiet.elem.querySelectorAll(".basic_label")).filter(function (label) { return label.textContent === "A" && label.getClientRects().length > 0; }).length;
    quiet.remove();
    check("StepBar: setSteps(), showTitles: 0, setTheme()", after === "2,2" && dark === "true,36" && titles === 0, [after, dark, titles].join(" | "));
});

test("Tabs: a bar that opens with a tab out of its view keeps it in view until the person scrolls; also one that is shown later", async function () {
    const tabs = Array.from({ length: 20 }, function (empty, index) { return "Tab number " + index; });
    const isSeen = function (bar) {
        const strip = bar.strip.elem.getBoundingClientRect();
        const tab = bar.elem.querySelector("[aria-selected=true]").getBoundingClientRect();
        return tab.left >= strip.left - 1 && tab.right <= strip.right + 1;
    };
    const create = function (value) { return Tabs({ left: 0, top: 0, width: 400, tabs: tabs, value: value }); };
    const first = create("Tab number 0");
    const last = create("Tab number 19");
    const closed = startBox(0, 0, 420, 60, { visible: 0 });
    const hidden = create("Tab number 12");
    endBox();
    await waitForFrames(60);
    const seen = [first.strip.elem.scrollLeft === 0, isSeen(last)];
    // What the person scrolled stays at a new size
    last.strip.elem.dispatchEvent(new WheelEvent("wheel", { deltaX: -5000, cancelable: true }));
    last.strip.elem.scrollTo({ left: 0, behavior: "instant" });
    last.width = 380;
    closed.visible = 1;
    await waitForFrames(60);
    const result = [...seen, last.strip.elem.scrollLeft === 0, isSeen(hidden)].join(" ");
    [first, last, closed].forEach(function (object) { object.remove(); });
    check("Tabs: a bar that opens with a tab out of its view keeps it in view until the person scrolls; also one that is shown later", result === "true true true true", result);
});

test("Tabs: every package has a ring for the keyboard focus that is seen (not transparent), gone at blur", async function () {
    const faults = [];
    Object.keys(Tabs.styles).forEach(function (styleName) {
        const tabs = Tabs({ left: 0, top: 0, width: 300, styleName: styleName, tabs: ["Orders", "Customers"] });
        const tab = tabs.elem.querySelector("[role=tab]");
        tab.focus();
        const isKeyboard = tab.matches(":focus-visible");
        const ring = getComputedStyle(tab).boxShadow;
        const isShown = ring.includes("inset") && !/rgba\([^)]*, 0\)/.test(ring);
        tab.blur();
        const isGone = (getComputedStyle(tab).boxShadow === "none");
        if (isShown !== isKeyboard || !isGone) faults.push(styleName + ": " + [isKeyboard, ring, isGone].join(" "));
        tabs.remove();
    });
    check("Tabs: every package has a ring for the keyboard focus that is seen (not transparent), gone at blur", faults.length === 0, faults.join(" | "));
});

test("Tabs: the line goes on under the + button to the end of the bar; no line in the pill variant", async function () {
    const TABS = [{ key: "a", text: "First" }, { key: "b", text: "Second" }];
    const lineOf = function (params) {
        const tabs = Tabs({ width: 400, addButton: 1, tabs: TABS, ...params });
        const row = tabs.barRow.elem;
        const isUnderButton = row.contains(tabs.addTabButton.elem) && row.getBoundingClientRect().right >= tabs.addTabButton.elem.getBoundingClientRect().right;
        const lines = [row, tabs.strip.elem].map(function (elem) { return parseFloat(getComputedStyle(elem).borderBottomWidth); });
        tabs.remove();
        return isUnderButton + " " + lines.join(" ");
    };
    const result = lineOf({}) + " | " + lineOf({ variant: "pill" });
    check("Tabs: the line goes on under the + button to the end of the bar; no line in the pill variant", result === "true 1 0 | true 0 0", result);
});

test("Tabs: a click or Enter on the active tab calls onReselect after the focus, not onChange; another tab only onChange", async function () {
    const calls = [];
    const tabs = Tabs({ left: 0, top: 0, width: 300, tabs: ["Orders", "Customers"], value: "Orders",
        onChange: function (self) { calls.push("change " + self.value); },
        onReselect: function (self) { calls.push("again " + self.value + (document.activeElement === self.elem.querySelector("[aria-selected=true]") ? " focused" : "")); },
    });
    const [orders, customers] = tabs.elem.querySelectorAll("[role=tab]");
    orders.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    customers.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    customers.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    tabs.remove();
    const result = calls.join(", ");
    check("Tabs: a click or Enter on the active tab calls onReselect after the focus, not onChange; another tab only onChange",
        result === "again Orders focused, change Customers, again Customers focused", result);
});

test("Tabs: the x of the active tab takes close.activeColor (the others close.color), the hover color over both", async function () {
    const tabs = Tabs({ left: 0, top: 0, width: 400, variant: "pill", value: "a",
        tabs: [{ key: "a", text: "First", closable: 1 }, { key: "b", text: "Second", closable: 1 }],
        style: { close: { color: "rgb(1, 2, 3)", activeColor: "rgb(250, 250, 250)", hoverColor: "rgb(200, 0, 0)" } } });
    const colorOf = function (index) { return tabs.elem.querySelectorAll("[role=tab] [role=button]")[index].style.color; };
    const first = colorOf(0) + " / " + colorOf(1);
    tabs.setValue("b");
    const changed = colorOf(0) + " / " + colorOf(1);
    const closeOfB = basic.objectOf(tabs.elem.querySelectorAll("[role=tab] [role=button]")[1]);
    closeOfB.elem.dispatchEvent(new MouseEvent("mouseenter"));
    const hovered = colorOf(1);
    closeOfB.elem.dispatchEvent(new MouseEvent("mouseleave"));
    const left = colorOf(1);
    tabs.remove();
    const result = [first, changed, hovered, left].join(" | ");
    check("Tabs: the x of the active tab takes close.activeColor", result ===
        "rgb(250, 250, 250) / rgb(1, 2, 3) | rgb(1, 2, 3) / rgb(250, 250, 250) | rgb(200, 0, 0) | rgb(250, 250, 250)", result);
});

test("Tabs: close.activeHoverColor is the x of the active tab under the mouse, the others keep close.hoverColor", async function () {
    const tabs = Tabs({ left: 0, top: 0, width: 400, variant: "pill", value: "a",
        tabs: [{ key: "a", text: "First", closable: 1 }, { key: "b", text: "Second", closable: 1 }],
        style: { close: { hoverColor: "rgb(200, 0, 0)", activeHoverColor: "rgb(255, 150, 150)" } } });
    const hoveredColorOf = function (index) {
        const elem = tabs.elem.querySelectorAll("[role=tab] [role=button]")[index];
        elem.dispatchEvent(new MouseEvent("mouseenter"));
        const color = elem.style.color;
        elem.dispatchEvent(new MouseEvent("mouseleave"));
        return color;
    };
    const result = hoveredColorOf(0) + " | " + hoveredColorOf(1);
    tabs.remove();
    check("Tabs: close.activeHoverColor only on the active tab", result === "rgb(255, 150, 150) | rgb(200, 0, 0)", result);
});

test("LeftMenu: a pinned menu stays open and reports a path only inside its box", async function () {
    let name = "";
    const menu = LeftMenu({ styleName: "minimal", pinned: 1, expandedWidth: 178, onDrop: (self, paths) => { name = paths[0]; } });
    menu.collapse();
    const rect = menu.elem.getBoundingClientRect();
    menu.dropPaths(["in"], rect.left + 5, rect.top + 5);
    menu.dropPaths(["out"], rect.right + 5, rect.top + 5);
    check("LeftMenu: pinned drop target", menu.width === 178 && menu.state === "expanded" && name === "in");
    menu.remove();
});

test("LeftMenu: minimalDark inverts the black icon files as dark does; minimal does not", async function () {
    const ITEMS = [{ key: "home", type: "button", text: "Home", iconFile: "../comp/left-menu/home.png" }];
    const filterOf = function (styleName) {
        const menu = LeftMenu({ styleName: styleName, pinned: 1, items: ITEMS });
        const isInverted = [...menu.elem.querySelectorAll("*")].some(function (el) { return /invert/.test(el.style.filter); });
        menu.remove();
        return isInverted ? "invert" : "none";
    };
    const dark = filterOf("minimalDark");
    const light = filterOf("minimal");
    check("LeftMenu: minimalDark inverts the icons, minimal does not", /invert/.test(dark) && !/invert/.test(light), dark + " | " + light);
});

test("LeftMenu: a drop goes before a row (upper half) or after it (lower half); a row scrolled out of sight is no target", async function () {
    const holder = Box(0, 0, 200, 150);
    const items = [{ key: "title", type: "header", text: "Favorites" }];
    for (let i = 0; i < 12; i++) items.push({ key: "f" + i, type: "button", text: "Folder " + i, reorderable: 1 });
    let dropped = null;
    const menu = createIn(holder, function () {
        return LeftMenu({ styleName: "minimal", pinned: 1, expandedWidth: 200, items: items,
            onDrop: function (self, paths, target, beforeItem) { dropped = { target: target, before: beforeItem }; } });
    });
    menu.addItemToBottom({ key: "settings", type: "button", text: "Settings" });
    await wait(50);
    const rowOf = function (key) {
        return [...menu.elem.querySelectorAll("*")].find(function (el) { return el.textContent === "Folder " + key && el.childElementCount === 0; });
    };
    const rowRect = function (key) {
        let el = rowOf(key);
        while (el && el.getBoundingClientRect().height < menu.itemHeight - 1) el = el.parentElement;
        return el.getBoundingClientRect();
    };
    const second = rowRect(1);
    const x = second.left + 20;
    menu.dropPaths(["a"], x, second.top + 3);
    const upper = dropped && dropped.before && dropped.before.key;
    menu.dropPaths(["b"], x, second.bottom - 3);
    const lower = dropped && dropped.before && dropped.before.key;
    // The bottom item lies over rows scrolled out of sight: it is the target, not a hidden row
    const settings = [...menu.elem.querySelectorAll("*")].find(function (el) { return el.textContent === "Settings" && el.childElementCount === 0; });
    const settingsRect = settings.getBoundingClientRect();
    menu.dropPaths(["c"], x, settingsRect.top + settingsRect.height / 2);
    const overBottom = dropped && dropped.target && dropped.target.key;
    const overBottomBefore = dropped ? dropped.before : "none";
    check("LeftMenu: the upper half of a row: before it; the lower half: before the next row",
        upper === "f1" && lower === "f2", upper + " " + lower);
    check("LeftMenu: a bottom item over hidden rows is the target (the drop goes to the end)",
        overBottom === "settings" && overBottomBefore === null, overBottom + " " + overBottomBefore);
    menu.remove();
    holder.remove();
});

test("LeftMenu: a drag ends at a move without a pressed button; setItems keeps the selection and the bottom items", async function () {
    const items = ["a", "b", "c"].map(function (key) { return { key: key, type: "button", text: "Item " + key, reorderable: 1 }; });
    const moves = [];
    const menu = LeftMenu({ styleName: "minimal", pinned: 1, items: items,
        onReorder: function (self, item, beforeItem) { moves.push(item.key + ">" + (beforeItem ? beforeItem.key : "end")); } });
    menu.addItemToBottom({ key: "settings", type: "button", text: "Settings" });
    menu.setSelectedItem("b");
    const rowRect = function (text) {
        let el = [...menu.elem.querySelectorAll("*")].find(function (other) { return other.textContent === text && other.childElementCount === 0; });
        while (el && el.getBoundingClientRect().height < menu.itemHeight - 1) el = el.parentElement;
        return el;
    };
    const send = function (target, type, x, y, buttons) {
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, isPrimary: true, button: 0, buttons: buttons }));
    };
    const rowA = rowRect("Item a");
    const a = rowA.getBoundingClientRect();
    const c = rowRect("Item c").getBoundingClientRect();
    // A drag of a to the lower half of c: a goes to the end
    send(rowA, "pointerdown", a.left + 20, a.top + 5, 1);
    send(window, "pointermove", a.left + 20, c.bottom - 3, 1);
    send(window, "pointerup", a.left + 20, c.bottom - 3, 0);
    // A drag released outside the window: the next move has no button, the next release does nothing
    send(rowA, "pointerdown", a.left + 20, a.top + 5, 1);
    send(window, "pointermove", a.left + 20, c.bottom - 3, 1);
    send(window, "pointermove", a.left + 20, c.bottom - 3, 0);
    send(window, "pointerup", a.left + 20, c.bottom - 3, 0);
    await wait(10);
    check("LeftMenu: a drag to the lower half of the last row goes to the end; a lost release reorders nothing",
        moves.join(",") === "a>end", moves.join(","));
    menu.setItems([items[2], items[0], items[1]]);
    const texts = [...menu.topBox.elem.querySelectorAll("*")].filter(function (el) { return el.childElementCount === 0 && /^Item/.test(el.textContent); }).map(function (el) { return el.textContent; });
    check("LeftMenu: setItems puts the new order, the selection and the bottom item stay",
        texts.join(",") === "Item c,Item a,Item b" && menu.getSelectedItem().key === "b" && !!rowRect("Settings"), texts.join(",") + " " + (menu.getSelectedItem() || {}).key);
    menu.remove();
});

test("LeftMenu: one line for each place of a drag, none where the item already is; over the first row and in the empty part", async function () {
    const holder = Box(0, 0, 200, 300);
    const items = ["a", "b", "c", "d"].map(function (key) { return { key: key, type: "button", text: "Item " + key, reorderable: 1 }; });
    items.push({ key: "P", type: "header", text: "Places", reorderable: 1 }, { key: "home", type: "button", text: "Home" });
    let moved = "";
    const menu = createIn(holder, function () {
        return LeftMenu({ styleName: "minimal", pinned: 1, expandedWidth: 200, items: items,
            onReorder: function (self, item, beforeItem) { moved = item.key + ">" + (beforeItem ? beforeItem.key : "end"); } });
    });
    menu.addItemToBottom({ key: "settings", type: "button", text: "Settings" });
    await wait(50);
    const send = function (target, type, y, buttons) {
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 40, clientY: y, pointerId: 7, isPrimary: true, button: 0, buttons: buttons }));
    };
    // The px of the line a drag to y shows ("none", "ring") and what its release does
    const dragTo = function (row, y) {
        moved = "nothing";
        const start = row.getBoundingClientRect().top + 10;
        send(row, "pointerdown", start, 1);
        send(window, "pointermove", start + 8, 1);
        const isFaint = row.style.opacity < 1;
        send(window, "pointermove", y, 1);
        const marked = [...menu.elem.querySelectorAll("*")].find(function (el) { return el.style.boxShadow.includes("inset"); });
        const rect = marked && marked.getBoundingClientRect();
        const isAtBottom = marked && marked.style.boxShadow.includes("-2px");
        const line = !marked ? "none" : marked === menu.scrollableBox.elem ? "ring" : Math.round(isAtBottom ? rect.bottom : rect.top);
        send(window, "pointerup", y, 0);
        return { line: line, moved: moved, isFaint: isFaint && Number(row.style.opacity) === 1 };
    };
    const rows = [...menu.topBox.elem.children];
    const rectOf = function (index) { return rows[index].getBoundingClientRect(); };
    // Every px of the menu: the same place has one line, a line always moves the item, no line never does
    const linesOf = {};
    let isTrue = true;
    let isFaint = true;
    for (let y = 1; y < 300; y += 1) {
        const drag = dragTo(rows[1], y);
        if ((drag.line === "none") !== (drag.moved === "nothing")) isTrue = false;
        if (!drag.isFaint) isFaint = false;
        if (drag.line !== "none") (linesOf[drag.moved] ||= new Set()).add(drag.line);
        await wait(0); // (the click of a drag is let go after it)
    }
    const places = Object.entries(linesOf).map(function ([place, lines]) { return place + " " + [...lines].join("/"); }).join(", ");
    check("LeftMenu: one line for each place of a drag, a line only where a release moves the item",
        isTrue && places === "b>a " + rectOf(0).top + ", b>d " + rectOf(3).top + ", b>P " + rectOf(4).top, isTrue + " " + places);
    check("LeftMenu: the dragged row is faint only while it is dragged", isFaint);
    const first = dragTo(rows[2], 2).moved;                                      // over the first row
    const last = dragTo(rows[0], rectOf(5).bottom + 20).moved;                    // the empty part: over the fixed items
    const own = dragTo(rows[3], rectOf(5).bottom + 20);                           // (where the last one is)
    const bottom = dragTo(rows[0], menu.bottomBox.elem.getBoundingClientRect().top + 5).line;
    check("LeftMenu: a drag over the first row, into the empty part and over a bottom item",
        first === "c>a" && last === "a>P" && own.line + own.moved === "nonenothing" && bottom === "none", [first, last, own.line, own.moved, bottom].join(" "));
    // Items set again while one is dragged: its place is still known
    const start = rectOf(0).top + 10;
    moved = "nothing";
    send(rows[0], "pointerdown", start, 1);
    send(window, "pointermove", start + 8, 1);
    menu.setItems(items.map(function (item) { return { ...item }; }));
    send(window, "pointermove", start + 9, 1);
    send(window, "pointerup", start + 9, 0);
    check("LeftMenu: new items during a drag: a release at its own place moves nothing", moved === "nothing", moved);
    menu.remove();
    holder.remove();
});

test("LeftMenu: the scrolling items follow the height of the menu when the page keeps its size", async function () {
    const holder = Box(0, 0, 200, 300);
    const menu = createIn(holder, function () {
        return LeftMenu({ styleName: "minimal", pinned: 1, expandedWidth: 200, items: [{ key: "a", type: "button", text: "Item a" }] });
    });
    menu.addItemToBottom({ key: "settings", type: "button", text: "Settings" });
    const gap = function () { return Math.round(menu.bottomBox.elem.getBoundingClientRect().top - menu.scrollableBox.elem.getBoundingClientRect().bottom); };
    await wait(50);
    const gaps = [gap()];
    for (const height of [260, 340]) {
        holder.height = height;
        await wait(80);
        gaps.push(gap());
    }
    menu.remove();
    holder.remove();
    check("LeftMenu: the same room over the bottom items at every height", new Set(gaps).size === 1, gaps.join(" "));
});

test("LeftMenu: a title is dragged with its section, an item goes to another section, not among fixed items", async function () {
    const items = [
        { key: "top", type: "button", text: "Row top", reorderable: 1 },
        { key: "A", type: "header", text: "Title A", reorderable: 1 },
        { key: "a1", type: "button", text: "Row a1", reorderable: 1 },
        { key: "a2", type: "button", text: "Row a2", reorderable: 1 },
        { key: "B", type: "header", text: "Title B", reorderable: 1 },
        { key: "C", type: "header", text: "Title C", reorderable: 1 },
        { key: "c1", type: "button", text: "Row c1" },
    ];
    let moves = [];
    const menu = LeftMenu({ styleName: "minimal", pinned: 1, items: items,
        onReorder: function (self, item, beforeItem) { moves.push(item.key + ">" + (beforeItem ? beforeItem.key : "end")); } });
    await wait(30);
    const rowOf = function (text) {
        return [...menu.topBox.elem.children].find(function (el) { return el.textContent === text; });
    };
    const send = function (target, type, y, buttons) {
        const x = menu.elem.getBoundingClientRect().left + 40;
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, isPrimary: true, button: 0, buttons: buttons }));
    };
    // share: 0 the top of the row it is dropped on, 1 its bottom
    const dragTo = async function (text, targetText, share) {
        const row = rowOf(text);
        const rect = row.getBoundingClientRect();
        const target = rowOf(targetText).getBoundingClientRect();
        const y = target.top + target.height * share;
        send(row, "pointerdown", rect.top + 5, 1);
        send(window, "pointermove", y, 1);
        send(window, "pointerup", y, 0);
        await wait(5);
    };
    await dragTo("Title C", "Title A", 0.2);     // before the section A
    await dragTo("Title A", "Row c1", 0.9);      // after the last section
    await dragTo("Title A", "Row top", 0.1);     // the items with no title stay on top: its own place
    await dragTo("Title B", "Row top", 0.1);     // (so: before the first title)
    const titles = moves.join(",");
    moves = [];
    await dragTo("Row a1", "Title A", 0.2);      // the end of the part with no title
    await dragTo("Row top", "Title A", 0.8);     // the start of A
    await dragTo("Row a1", "Title B", 0.8);      // into the empty section B
    await dragTo("Row a1", "Title C", 0.8);      // C holds fixed items: the end of B
    await dragTo("Row a1", "Row c1", 0.5);       // not among the fixed items
    menu.setItems([items[1], items[5], items[6], items[4], items[2]]); // A, C with its fixed item, B with a1
    await dragTo("Row a1", "Title B", 0.2);      // over B are fixed items: the start of B, where it is
    await dragTo("Row a1", "Title A", 0.8);      // the start of A
    const rows = moves.join(",");
    menu.remove();
    check("LeftMenu: a dragged title goes before or after a whole section, never over the items with no title", titles === "C>A,A>end,B>A", titles);
    check("LeftMenu: an item goes to the end of the section over a title or to its start; fixed items take none", rows === "a1>A,top>a1,a1>C,a1>C,a1>C", rows);
});

test("LeftMenu: a second line makes the row taller; the right click of an item, of a title and of the empty part", async function () {
    const clicks = [];
    const menu = LeftMenu({ styleName: "minimal", pinned: 1, items: [
            { key: "A", type: "header", text: "Title A" },
            { key: "a1", type: "button", text: "Shopping", descriptionText: "<b>list.txt" },
            { key: "a2", type: "button", text: "Plain" },
        ],
        onItemContext: function (self, item) { clicks.push(item.key); },
        onEmptyContext: function () { clicks.push("empty"); } });
    await wait(30);
    const rows = [...menu.topBox.elem.children];
    const heights = rows.map(function (row) { return Math.round(row.getBoundingClientRect().height); });
    const isTaller = heights[1] > heights[2] && heights[2] === menu.itemHeight;
    const iconWidths = [1, 2].map(function (index) { return rows[index].firstElementChild.firstElementChild.getBoundingClientRect().width; });
    const isPlainText = rows[1].textContent === "Shopping<b>list.txt";
    [rows[0], rows[1], menu.scrollableBox.elem].forEach(function (elem) {
        elem.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    });
    menu.remove();
    check("LeftMenu: a second line (descriptionText) makes the row taller and is plain text", isTaller && isPlainText, heights.join(" "));
    check("LeftMenu: the icon of a row with a second line is as wide as the others", Math.abs(iconWidths[0] - iconWidths[1]) < 0.1 && iconWidths[0] > 16, iconWidths.join(" "));
    check("LeftMenu: the right click of a title, of an item, of the empty part", clicks.join(",") === "A,a1,empty", clicks.join(","));
});

test("LeftMenu: side right: closed, its icons are at the right edge of its box; open, it grows to the left and the icons stay", async function () {
    const holder = Box(0, 0, 400, 300);
    const items = [{ key: "files", type: "header", text: "Favorite files" }, { key: "a", type: "button", text: "Notes", iconFile: "" }];
    const menu = createIn(holder, function () {
        return LeftMenu({ styleName: "minimal", side: "right", expandedWidth: 220, openOnClick: 0, items: items });
    });
    await wait(30);
    const rowIcon = function () {
        const text = [...menu.elem.querySelectorAll("*")].find(function (el) { return el.textContent === "Notes" && el.childElementCount === 0; });
        return [...text.parentElement.children].find(function (el) { return el !== text; }).getBoundingClientRect();
    };
    const box = holder.elem.getBoundingClientRect();
    const closed = menu.elem.getBoundingClientRect();
    const closedIcon = rowIcon();
    menu.expand();
    const open = menu.elem.getBoundingClientRect();
    const openIcon = rowIcon();
    const result = [Math.round(box.right - closed.right), Math.round(closed.width), closedIcon.left >= closed.left && closedIcon.right <= closed.right,
        Math.round(box.right - open.right), Math.round(open.width), Math.round(openIcon.left - closedIcon.left)].join(" | ");
    menu.remove();
    holder.remove();
    check("LeftMenu: side right: closed, its icons are at the right edge of its box; open, it grows to the left and the icons stay",
        result === "0 | 40 | true | 0 | 220 | 0", result);
});

test("LeftMenu: a closed compact menu shows a short line in the place of a title; open, the title", async function () {
    const items = [{ key: "places", type: "header", text: "Places" }, { key: "a", type: "button", text: "Home", iconFile: "" }];
    const menu = LeftMenu({ styleName: "minimal", openOnClick: 0, items: items });
    const title = [...menu.elem.querySelectorAll("*")].find(function (el) { return el.textContent === "Places" && el.childElementCount === 0; });
    const line = [...title.parentElement.children].find(function (el) { return el !== title; });
    const seen = function () { return [title.checkVisibility(), line.checkVisibility()].join(" "); };
    const closed = seen();
    menu.expand();
    const open = seen();
    menu.remove();
    const pinned = LeftMenu({ styleName: "minimal", pinned: 1, items: items });
    const pinnedTitle = [...pinned.elem.querySelectorAll("*")].find(function (el) { return el.textContent === "Places" && el.childElementCount === 0; });
    const isPinnedTitleSeen = pinnedTitle.checkVisibility();
    pinned.remove();
    const result = [closed, open, isPinnedTitleSeen].join(" | ");
    check("LeftMenu: a closed compact menu shows a short line in the place of a title; open, the title", result === "false true | true false | true", result);
});

test("LeftMenu: a closed hover menu opens while a drop is over it and closes when it leaves; a pinned one stays", async function () {
    const items = [{ key: "a", type: "button", text: "Projects", iconFile: "", reorderable: 1 }];
    const menu = LeftMenu({ styleName: "minimal", openOnClick: 0, items: items, onDrop: function () {} });
    const rect = menu.elem.getBoundingClientRect();
    menu.markDrop(rect.left + 20, rect.top + 30);
    const over = menu.state;
    const openRect = menu.elem.getBoundingClientRect();
    menu.markDrop(openRect.left + 150, rect.top + 30); // (in the open menu, outside its closed 40 px)
    const stillOver = menu.state;
    menu.markDrop(openRect.right + 40, rect.top + 30);
    const left = menu.state;
    menu.markDrop(rect.left + 20, rect.top + 30);
    menu.clearDrop();
    const cleared = menu.state;
    menu.markDrop(rect.left + 20, rect.top + 30);
    const accepted = menu.dropPaths(["/x"], rect.left + 20, rect.top + 30);
    const dropped = menu.state;
    menu.remove();
    const result = [over, stillOver, left, cleared, accepted, dropped].join(" | ");
    check("LeftMenu: a closed hover menu opens while a drop is over it and closes when it leaves",
        result === "expanded | expanded | collapsed | collapsed | 1 | collapsed", result);
});
