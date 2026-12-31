/* Bismillah */

/*
BEHAVIOR TESTS: FEEDBACK
The tests of test/behavior-test.htm for what speaks to the user (Dialog, Tooltip, Toast, Notice, SidePanel, LoadingScreen, StatusBar).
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

// *** DIALOG (comp/dialog.js)

test("Dialog: a short body makes no scroll bar; made long later, it shows the bar of the kit", async function () {
    const dialog = Dialog({ titleText: "Terms", messageText: "Short.", buttons: [{ text: "OK", type: "primary" }] });
    await wait(400);
    const hasNoBarWhenShort = (dialog.scrollBar === null);
    dialog.setMessageText("A long text of terms. ".repeat(400));
    await wait(80);
    const bar = dialog.scrollBar;
    const isShownWhenLong = Boolean(bar) && bar.boxScrollBarTop.visible == 1;
    dialog.remove();
    check("Dialog: a short body makes no scroll bar; made long later, it shows the bar of the kit",
        hasNoBarWhenShort && isShownWhenLong, "no bar when short: " + hasNoBarWhenShort + ", shown when long: " + isShownWhenLong);
});

test("Dialog: a new line of a plain message is a new line; an HTML message keeps its spaces", async function () {
    const plain = Dialog({ messageText: "Server · /public_html\nrobots.txt", removeOnClose: 1 });
    const html = Dialog({ allowHtml: 1, messageText: "<b>One</b>\n two", removeOnClose: 1 });
    await wait(30);
    const plainHeight = plain.lblMessage.elem.getClientRects().length && plain.lblMessage.elem.offsetHeight;
    const lineHeight = parseFloat(getComputedStyle(plain.lblMessage.elem).lineHeight);
    const isTwoLines = plainHeight >= lineHeight * 2 - 1;
    const htmlSpace = getComputedStyle(html.lblMessage.elem).whiteSpace;
    plain.close("api");
    html.close("api");
    check("Dialog: a new line of a plain message is a new line; an HTML message keeps its spaces",
        isTwoLines && htmlSpace === "normal", "height " + plainHeight + " for a line of " + lineHeight + ", html: " + htmlSpace);
});

test("Dialog: buttons that do not fit side by side go under each other, no text of them is cut", async function () {
    const textsOf = [["OK", "Cancel"], ["Open the text of the file", "Not now", "Keep mine as a new note"]];
    const results = [];
    for (const texts of textsOf) {
        const dialog = Dialog({ width: 400, removeOnClose: 1, buttons: texts.map((text) => ({ text: text, type: "secondary" })) });
        await wait(60);
        const card = dialog.footer.elem.getBoundingClientRect();
        const buttons = dialog.buttonList.map((item) => item.button.elem);
        const isWhole = buttons.every(function (elem) {
            const rect = elem.getBoundingClientRect();
            const isCut = [elem, ...elem.querySelectorAll("*")].some((part) => part.scrollWidth > part.clientWidth + 1 && getComputedStyle(part).overflowX !== "visible");
            return !isCut && rect.left >= card.left && rect.right <= card.right;
        });
        const rows = new Set(buttons.map((elem) => Math.round(elem.getBoundingClientRect().top))).size;
        results.push({ isWhole: isWhole, rows: rows });
        dialog.close("api");
    }
    const [short, long] = results;
    check("Dialog: buttons that do not fit side by side go under each other, no text of them is cut",
        short.isWhole && short.rows === 1 && long.isWhole && long.rows > 1, JSON.stringify(results));
});

test("Dialog: onClick that closes the dialog does not crash", async function () {
    const dialog = Dialog({ removeOnClose: 1, buttons: [{ key: "a", text: "A", type: "primary", onClick: function (d) { d.close(); } }] });
    dialog.getButton("a").elem.click();
    await wait(30);
    check("Dialog: onClick that closes the dialog does not crash", Dialog.stack.length == 0);
});

test("Dialog.confirm: Promise(false), then Cancel gives false", async function () {
    const promise = Dialog.confirm({ onConfirm: function () { return Promise.resolve(false); } });
    await wait(30);
    Dialog.getTop().getButton("confirm").elem.click();
    await wait(30);
    Dialog.getTop().getButton("cancel").elem.click();
    check("Dialog.confirm: Promise(false), then Cancel gives false", (await promise) === false);
});

test("Dialog: topIconTone fills LIGHT and STRONG of the icon and colors its circle", async function () {
    const icon = '<svg viewBox="0 0 24 24"><rect width="20" height="20" fill="LIGHT"/><circle r="3" fill="STRONG"/><circle r="1" fill="CIRCLE"/><\/svg>';
    const dialog = Dialog({ variant: "centered", topIconTone: "green", topIconFile: icon, titleText: "Saved" });
    await wait(30);
    const html = dialog.iconArea.elem.innerHTML;
    const tone = Dialog.ICON_TONES.green;
    const isFilled = html.includes(tone.light) && html.includes(tone.strong) && html.includes(tone.circle) && !/LIGHT|STRONG|CIRCLE/.test(html);
    const circleColor = dialog.iconArea.elem.firstElementChild.style.backgroundColor;
    check("Dialog: topIconTone fills LIGHT and STRONG of the icon and colors its circle", isFilled && circleColor === "rgb(238, 247, 235)", "filled: " + isFilled + ", circle: " + circleColor);
    dialog.close("api");
});

test("Dialog: a held Enter in a field does not pass the ask", async function () {
    let deleted = 0;
    const dialog = Dialog({ fields: [{ key: "n", titleText: "N" }], buttons: [{ key: "del", text: "Delete", type: "primary", ask: "Sure?", onClick: function () { deleted = 1; } }] });
    const input = dialog.elem.querySelector("input");
    input.focus();
    key(input, "keydown", "Enter");
    key(input, "keydown", "Enter", { repeat: true });
    check("Dialog: a held Enter in a field does not pass the ask", deleted === 0);
    dialog.remove();
});

test("Dialog: the ask is forgotten when the dialog closes", async function () {
    let deleted = 0;
    const dialog = Dialog({ removeOnClose: 0, buttons: [{ key: "del", text: "Delete", type: "danger", ask: "Sure?", onClick: function () { deleted = 1; } }] });
    dialog.getButton("del").elem.click(); // asks
    dialog.close();
    dialog.open();
    dialog.getButton("del").elem.click(); // must ask again
    check("Dialog: the ask is forgotten when the dialog closes", deleted === 0);
    dialog.remove();
});

test("Dialog.prompt and Dialog.alert use the style they are given", async function () {
    const CARD_COLOR = "rgb(35, 35, 34)";
    const style = { card: { color: CARD_COLOR } };
    const promptPromise = Dialog.prompt({ titleText: "Name", style: style });
    await wait(30);
    const promptCard = Dialog.stack[Dialog.stack.length - 1].card;
    const promptOk = getComputedStyle(promptCard.elem).backgroundColor === CARD_COLOR;
    findByText("Cancel").click();
    await promptPromise;
    await wait(300);
    const alertPromise = Dialog.alert({ titleText: "Done", style: style });
    await wait(30);
    const alertCard = Dialog.stack[Dialog.stack.length - 1].card;
    const alertOk = getComputedStyle(alertCard.elem).backgroundColor === CARD_COLOR;
    findByText("OK").click();
    await alertPromise;
    await wait(300);
    check("Dialog.prompt and Dialog.alert use the style they are given", promptOk && alertOk, "prompt " + promptOk + ", alert " + alertOk);
});

test("Dialog: a field takes a long text (TextField alone stops at 30 letters); maxLength of a field and of Dialog.prompt limits it", async function () {
    const LONG_TEXT = "a name that is much longer than thirty letters.txt";
    const typeInto = function (input, text) {
        input.focus();
        input.select();
        document.execCommand("insertText", false, text);
        return input.value;
    };
    const dialog = Dialog({ fields: [{ key: "name" }, { key: "code", maxLength: 4 }] });
    const inputs = dialog.elem.querySelectorAll("input");
    const free = typeInto(inputs[0], LONG_TEXT);
    const limited = typeInto(inputs[1], LONG_TEXT);
    dialog.remove();
    const promptPromise = Dialog.prompt({ titleText: "Name" });
    await wait(30);
    const prompted = typeInto(Dialog.getTop().elem.querySelector("input"), LONG_TEXT);
    findByText("OK").click();
    const answer = await promptPromise;
    await wait(300);
    check("Dialog: a field takes a long text", free === LONG_TEXT, free);
    check("Dialog: maxLength limits a field", limited === LONG_TEXT.slice(0, 4), limited);
    check("Dialog.prompt: a long text is typed and answered", prompted === LONG_TEXT && answer === LONG_TEXT, prompted + " / " + answer);
});

test("Dialog.prompt: onOpen runs with the focus in the field, so it can select a part of the text", async function () {
    const promise = Dialog.prompt({ titleText: "Rename", value: "report.pdf", onOpen: function (dialog) {
        dialog.elem.querySelector("input").setSelectionRange(0, 6);
    } });
    await wait(30);
    const input = Dialog.getTop().elem.querySelector("input");
    const isSelected = document.activeElement === input && input.selectionStart === 0 && input.selectionEnd === 6;
    document.execCommand("insertText", false, "plan");
    findByText("OK").click();
    const answer = await promise;
    await wait(300);
    check("Dialog.prompt: onOpen runs with the focus in the field, so it can select a part of the text", isSelected && answer === "plan.pdf", isSelected + " " + answer);
});

test("Dialog: a long content scrolls, the title and the message keep their height", async function () {
    const dialog = Dialog({
        removeOnClose: 1,
        titleText: "Title",
        messageText: "A message",
        content: function () {
            for (let i = 0; i < 30; i++) Box({ width: "100%", height: 60, position: "relative" });
        },
    });
    await wait(30);
    const titleHeight = dialog.lblTitle.elem.getBoundingClientRect().height;
    const messageHeight = dialog.lblMessage.elem.getBoundingClientRect().height;
    const scrolls = dialog.body.elem.scrollHeight > dialog.body.elem.clientHeight;
    dialog.close();
    await wait(300);
    check("Dialog: a long content scrolls, the title and the message keep their height", titleHeight > 10 && messageHeight > 10 && scrolls,
        "title " + titleHeight + ", message " + messageHeight + ", scrolls " + scrolls);
});

// WebKit (the window of Tauri on macOS) drew the background-color motion of the box twice while the card moved:
// the page went darker than the cover, then jumped back. The cover is a layer of its own that fades in.
test("Dialog: the cover is a layer that fades in from 0, the box has no color; opened again it fades again", async function () {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startOpacity = isReduced ? "1" : "0";
    const dialog = Dialog({ removeOnClose: 0, titleText: "Cover", buttons: [{ text: "OK", type: "primary" }] });
    const cover = dialog.cover;
    if (!cover) {
        dialog.remove();
        check("Dialog: the cover is a layer that fades in from 0, the box has no color; opened again it fades again", false, "no dialog.cover");
        return;
    }
    await wait(20);
    const firstStart = getComputedStyle(cover.elem).opacity;
    await wait(400);
    const firstEnd = getComputedStyle(cover.elem).opacity;
    const coverColor = getComputedStyle(cover.elem).backgroundColor;
    const boxColor = getComputedStyle(dialog.elem).backgroundColor;
    dialog.close();
    dialog.open();
    await wait(20);
    const againStart = getComputedStyle(cover.elem).opacity;
    await wait(400);
    const againEnd = getComputedStyle(cover.elem).opacity;
    dialog.remove();
    const isOk = firstStart === startOpacity && firstEnd === "1" && againStart === startOpacity && againEnd === "1"
        && coverColor === "rgba(0, 0, 0, 0.8)" && boxColor === "rgba(0, 0, 0, 0)";
    check("Dialog: the cover is a layer that fades in from 0, the box has no color; opened again it fades again", isOk,
        "first " + firstStart + " → " + firstEnd + ", again " + againStart + " → " + againEnd + ", cover " + coverColor + ", box " + boxColor);
});

// *** TOOLTIP (comp/tooltip.js)

test("Tooltip: Escape closes the popover once, and its window events go with it", async function () {
    const target = Button({ text: "Open" });
    let closeCount = 0;
    const bubble = Tooltip.openPopover(target, function () { Label({ text: "A" }); }, {}, "bottom", "", { onClose: function () { closeCount++; } });
    await wait(30);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const isClosed = bubble._isRemoved && Tooltip.openedPopover === null;
    check("Tooltip: Escape closes the popover once, and its window events go with it", isClosed && closeCount === 1, "closed: " + isClosed + ", onClose: " + closeCount);
    target.remove();
});

test("Tooltip: the color of look stays while the mouse moves", async function () {
    // WHY: a hint left by an earlier test would be the one moved here
    if (window.lblHint) window.lblHint.remove();
    window.lblHint = null;
    const target = Button({ text: "Hint" });
    const tip = Tooltip({ target: target, look: { color: "rgb(35, 35, 35)" }, content: function () { Label({ text: "A", textColor: "white" }); } });
    target.elem.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, clientX: 10, clientY: 10 }));
    target.elem.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 12, clientY: 12 }));
    const color = window.lblHint ? window.lblHint.elem.style.backgroundColor : "";
    check("Tooltip: the color of look stays while the mouse moves", color == "rgb(35, 35, 35)", "color: " + color);
    tip.remove();
    target.remove();
});

// A target that comes under a mouse that stands still gets a mouseover and no mousemove
test("Tooltip: after hideHint() the hint stays away while the mouse moves on its target, showHint(event) brings it back", async function () {
    const target = Box(200, 200, 60, 30);
    const tip = Tooltip({ target: target, hintText: "Save" });
    const move = function (type) { target.elem.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 220, clientY: 210 })); };
    move("mouseover");
    const isShown = !!window.lblHint;
    tip.hideHint();
    move("mousemove");
    const isAway = !window.lblHint;
    tip.showHint({ clientX: 220, clientY: 210 });
    const isBack = !!window.lblHint && window.lblHint.owner === tip;
    move("mouseout");
    const isGone = !window.lblHint;
    target.remove();
    check("Tooltip: after hideHint() the hint stays away while the mouse moves on its target, showHint(event) brings it back",
        isShown && isAway && isBack && isGone, [isShown, isAway, isBack, isGone].join());
});

test("Tooltip: the hint is at the mouse before the mouse moves", async function () {
    const target = Box({ left: 300, top: 200, width: 60, height: 30 });
    const tip = Tooltip({ target: target, hintText: "Close the window", hintPosition: "bottom" });
    target.elem.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, clientX: 330, clientY: 215 }));
    const rect = window.lblHint.elem.getBoundingClientRect();
    const isAtMouse = Math.abs(rect.left + rect.width / 2 - 330) < 2 && rect.top > 215 && rect.top < 250;
    check("Tooltip: the hint is at the mouse before the mouse moves", isAtMouse, "left: " + rect.left + ", top: " + rect.top);
    tip.remove();
    target.remove();
});

test("Tooltip.show: the bubble goes with its target when a box scrolls, and hides out of sight", async function () {
    const scrollBox = startBox(0, 0, 200, 200, { scrollY: 1 });
        const target = Button(20, 150, 80, 30, { text: "Ask" });
        Box(0, 0, 10, 1000);
    endBox();
    const bubble = Tooltip.show(target, "Click again");
    const topBefore = bubble.top;
    scrollBox.elem.scrollTop = 40;
    await wait(60);
    const moved = Math.round(topBefore - bubble.top);
    scrollBox.elem.scrollTop = 400;
    await wait(60);
    const isHidden = !bubble.visible;
    check("Tooltip.show: the bubble goes with its target when a box scrolls, and hides out of sight", moved === 40 && isHidden, "moved: " + moved + ", hidden: " + isHidden);
    bubble.remove();
    scrollBox.remove();
});

// *** NOTICE (comp/notice.js)

test("Notice over a Dialog: it is on top, Escape closes only the notice", async function () {
    const dialog = Dialog({ titleText: "D", removeOnClose: 0 });
    Notice.show({ messageText: "Saved", displayTime: 0 });
    await wait(30);
    const rect = Notice.current.elem.getBoundingClientRect();
    const isOnTop = Notice.current.elem.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
    key(document.activeElement || document.body, "keydown", "Escape");
    check("Notice over a Dialog: it is on top, Escape closes only the notice", isOnTop && !Notice.current && dialog.isOpen());
    dialog.remove();
});

// *** TOAST (comp/toast.js)

test("Toast: a double click on the action runs it once", async function () {
    let count = 0;
    const toast = Toast.info("File deleted", { action: { text: "Undo", onClick: function () { count++; } } });
    await wait(30);
    toast.btnAction.elem.click();
    toast.btnAction.elem.click();
    await wait(400);
    check("Toast: a double click on the action runs it once", count === 1, "the action ran " + count + " times");
});

test("Toast: offsetTop moves the toasts down, the sides keep offset", async function () {
    const toast = Toast.info("Saved");
    await wait(30);
    Toast.setOptions({ offsetTop: 80 });
    const style = Toast.getContainer(Toast.options.position).elem.style;
    const isRight = style.top === "80px" && style.maxWidth === "calc(100% - " + (Toast.options.offset * 2) + "px)";
    Toast.setOptions({ offsetTop: null });
    check("Toast: offsetTop moves the toasts down, the sides keep offset", isRight, "top: " + style.top + ", maxWidth: " + style.maxWidth);
    toast.close();
});

test("Toast: a styleName warns once and changes nothing, theme gives the colors", async function () {
    const themeOfPage = Toast.options.theme;
    Toast.setOptions({ theme: "light" }); // WHY: "auto" would follow the system of the test machine
    const warn = console.warn;
    let warnings = 0;
    console.warn = function () { warnings++; };
    const wrong = Toast.show({ messageText: "Saved", duration: 0, styleName: "dark" });
    const right = Toast.show({ messageText: "Saved", duration: 0, theme: "dark" });
    console.warn = warn;
    await wait(30);
    const isRight = warnings === 1 && wrong.theme === null && right.theme === "dark"
        && wrong.card.color !== right.card.color;
    check("Toast: a styleName warns once and changes nothing, theme gives the colors", isRight,
        [warnings, wrong.theme, right.theme, wrong.card.color, right.card.color].join(" | "));
    wrong.close();
    right.close();
    Toast.setOptions({ theme: themeOfPage });
});

// *** TOOLTIP (comp/tooltip.js)

test("Tooltip: a new text keeps the arrow at the mouse", async function () {
    const target = Box(100, 100, 120, 40);
    const other = Box(300, 100, 120, 40);
    const tooltip = Tooltip({ target: target, hintText: "A long text for a wide bubble", lbl_arrow: 10 });
    const otherTooltip = Tooltip({ target: other, hintText: "Other" });
    const mouseX = 160;
    const mouse = (object, name) => object.elem.dispatchEvent(new MouseEvent(name, { bubbles: true, clientX: mouseX, clientY: 120 }));

    tooltip.setHintText("Before the mouse moves");
    mouse(target, "mouseover");
    tooltip.setHintText("No move yet");
    mouse(target, "mousemove");
    tooltip.setHintText("Saved");
    const bubble = window.lblHint.elem.getBoundingClientRect();
    const arrow = window.lblHint.arrow.elem.getBoundingClientRect();
    const arrowMiddle = arrow.left + arrow.width / 2;
    check("Tooltip: the bubble goes to the mouse with its new text", Math.abs(bubble.left + bubble.width / 2 - mouseX) < 2, bubble.left);
    check("Tooltip: the arrow stays in the bubble", arrowMiddle > bubble.left && arrowMiddle < bubble.right, arrowMiddle);

    otherTooltip.setHintText("Late");
    check("Tooltip: a late call does not write on another bubble", window.lblHint.label.text === "Saved", window.lblHint.label.text);

    mouse(target, "mouseout");
    [tooltip, otherTooltip, target, other].forEach((object) => object.remove());
});

// *** LOADING SCREEN (comp/loading-screen.js; it took the place of comp/waiting.js, 2026-10-31)

test("LoadingScreen: open() right after close() stays", async function () {
    const loading = LoadingScreen({ opened: 0, minDuration: 0, fadeDuration: 0.2 });
    loading.open();
    await wait(50);
    loading.close();
    loading.open();
    await wait(600);
    check("LoadingScreen: open() right after close() stays", loading.visible == 1 && loading.opacity == 1);
    loading.remove();
});

// *** SIDE PANEL (comp/side-panel.js)

test("SidePanel: with a zoomed page (page.fit) it is sized in the px of the page", async function () {
    const ZOOM = 2.5;
    page.zoom = ZOOM;
    const panel = SidePanel({ side: "right", panelSize: 450, screenMargin: 60 });
    const expectedWidth = Math.min(450, page.width - 60);
    const width = panel.width;
    page.zoom = 1;
    panel.remove();
    check("SidePanel: with a zoomed page (page.fit) it is sized in the px of the page", Math.abs(width - expectedWidth) < 1, "width: " + width + ", expected: " + expectedWidth);
});

test("SidePanel: a tall body shows the scroll bar of the kit, and a short one hides it", async function () {
    const OPEN_WAIT = 450; // ms: the slide of the panel (300) and some room
    const panel = SidePanel({ side: "right", panelSize: 300, titleText: "Details" });
    panel.startBody();
        const tall = Box({ width: "100%", height: 2000, position: "relative" });
    panel.endBody();
    panel.open();
    await wait(OPEN_WAIT);
    const bar = panel.scrollBar;
    const isShownWhenTall = Boolean(bar) && bar.boxScrollBarTop.visible == 1;
    tall.remove();
    panel.startBody();
        Box({ width: "100%", height: 40, position: "relative" });
    panel.endBody();
    await wait(60);
    const isHiddenWhenShort = Boolean(bar) && bar.boxScrollBarTop.visible != 1;
    panel.remove();
    check("SidePanel: a tall body shows the scroll bar of the kit, and a short one hides it",
        isShownWhenTall && isHiddenWhenShort, "a bar: " + Boolean(bar) + ", shown when tall: " + isShownWhenTall + ", hidden when short: " + isHiddenWhenShort);
});

test("SidePanel: a panel opened right after it is made still slides in", async function () {
    const SLIDE_WAIT = 600; // ms: the duration of the panel and some room
    const panel = SidePanel({ side: "right", panelSize: 300, duration: 400 });
    // WHY the event, not the place after two frames: a slow page reads the place before the slide has moved
    //     it (300), though it slides; a panel that shows at once has no transition at all
    let isSliding = false;
    panel.elem.addEventListener("transitionrun", function (event) {
        if (event.propertyName === "transform") isSliding = true;
    });
    panel.open(); // WHY: in the same moment as its making (a sheet made by a click)
    const start = performance.now();
    while (!isSliding && performance.now() - start < SLIDE_WAIT) await basic.nextFrame();
    const movedPart = new DOMMatrix(getComputedStyle(panel.elem).transform).m41; // translateX: 300 closed, 0 open
    panel.remove();
    check("SidePanel: a panel opened right after it is made still slides in", isSliding, "a transition of transform: " + isSliding + ", translateX then: " + movedPart);
});

test("SidePanel: container: it is made in the box, covers only the box and follows its size", async function () {
    const column = Box(0, 0, 400, 300, { color: "white" });
    const panel = SidePanel({ container: column, side: "right", panelSize: 300, screenMargin: 60 });
    panel.open();
    await wait(50);
    const backdrop = panel.elem.previousElementSibling;
    const isInBox = column.elem.contains(panel.elem) && column.elem.contains(backdrop);
    const backdropRect = backdrop.getBoundingClientRect();
    const isOverBox = backdropRect.width === 400 && backdropRect.height === 300;
    const widthBefore = panel.width;
    column.width = 200; // WHY: not a resize of the window: the panel follows the box itself (300 -> 200 - 60)
    await wait(100);
    const widthAfter = panel.width;
    panel.remove();
    const isCleaned = column.elem.children.length === 0 && SidePanel.openedPanel === null;
    column.remove();
    check("SidePanel: container: it is made in the box, covers only the box and follows its size", isInBox && isOverBox && widthBefore === 300 && widthAfter === 140 && isCleaned, "in the box: " + isInBox + ", backdrop: " + backdropRect.width + " x " + backdropRect.height + ", width: " + widthBefore + " -> " + widthAfter + ", cleaned: " + isCleaned);
});

test("SidePanel: style.panel.round rounds only the corners that face the page", async function () {
    const corners = {};
    ["right", "left", "bottom", "top"].forEach(function (side) {
        const panel = SidePanel({ side: side, style: { panel: { round: 13 } } });
        corners[side] = getComputedStyle(panel.elem).borderRadius;
        panel.remove();
    });
    const plainPanel = SidePanel({ side: "right" });
    const plainCorners = getComputedStyle(plainPanel.elem).borderRadius;
    plainPanel.remove();
    const isRight = corners.right === "13px 0px 0px 13px" && corners.left === "0px 13px 13px 0px" && corners.bottom === "13px 13px 0px 0px" && corners.top === "0px 0px 13px 13px" && plainCorners === "0px";
    check("SidePanel: style.panel.round rounds only the corners that face the page", isRight, JSON.stringify(corners) + ", round 0: " + plainCorners);
});

test("SidePanel: fade 0 only slides (its opacity stays 1 while it opens)", async function () {
    const panel = SidePanel({ side: "right", fade: 0 });
    const fadingPanel = SidePanel({ side: "left", exclusive: 0 }); // the default: fade 1
    await wait(60); // WHY: setMotion() puts the transition on after a moment
    panel.open();
    fadingPanel.open();
    const opacities = [getComputedStyle(panel.elem).opacity];
    const fadingStart = getComputedStyle(fadingPanel.elem).opacity;
    await basic.nextFrame();
    await basic.nextFrame();
    opacities.push(getComputedStyle(panel.elem).opacity);
    const fadingMiddle = getComputedStyle(fadingPanel.elem).opacity;
    await wait(100);
    opacities.push(getComputedStyle(panel.elem).opacity);
    const transition = getComputedStyle(panel.elem).transitionProperty;
    panel.remove();
    fadingPanel.remove();
    const isSlideOnly = opacities.every(function (opacity) { return opacity === "1"; }) && transition.indexOf("opacity") === -1;
    check("SidePanel: fade 0 only slides (its opacity stays 1 while it opens)", isSlideOnly && fadingStart === "0" && Number(fadingMiddle) < 1, "fade 0: " + opacities.join(" / ") + " (" + transition + "), fade 1: " + fadingStart + " / " + fadingMiddle);
});

test("SidePanel: a field focused right after open() does not scroll the page aside: the panel slides in", async function () {
    const panel = SidePanel({ side: "right", panelSize: 300, duration: 300 });
    panel.startBody();
        Input({ width: 200, height: 30, position: "relative" });
    panel.endBody();
    panel.open();
    const field = panel.elem.querySelector("input");
    field.focus(); // WHY at once: a search field focused by the page that opens the panel
    // WHY right after focus(): WebKit draws a scroll of the page before any scroll event, so nothing may scroll at all
    const scrolledAtOnce = page.elem.scrollLeft + page.elem.scrollTop + panel.elem.parentElement.scrollLeft;
    await basic.nextFrame();
    await basic.nextFrame();
    const scrolled = page.elem.scrollLeft + page.elem.scrollTop;
    const isFocused = (document.activeElement === field);
    const left = Math.round(panel.elem.getBoundingClientRect().left);
    const openLeft = Math.round(page.width - 300);
    panel.remove();
    const result = [scrolledAtOnce, scrolled, isFocused, left > openLeft].join(" | ");
    check("SidePanel: a field focused right after open() does not scroll the page aside: the panel slides in", result === "0 | 0 | true | true", result);
});

// *** STATUS BAR (comp/status-bar.js)

test("StatusBar: a message with a time goes back to the lasting one, a new message stops the old time", async function () {
    const bar = StatusBar({ messageText: "Ready" });
    bar.setMessageText("Saved", "success", 40);
    const during = bar.lblMessage.plainText + (bar.dot.elem.style.display !== "none" ? " dot" : "");
    await wait(90);
    const after = bar.lblMessage.plainText + " " + bar.messageTone + (bar.dot.elem.style.display === "none" ? "no dot" : "");
    bar.setMessageText("A", "", 40);
    bar.setMessageText("B");
    await wait(90);
    const lasting = bar.lblMessage.plainText;
    bar.setMessageText("C", "", 40);
    bar.setMessageText("D", "", 400);
    await wait(90);
    const newer = bar.lblMessage.plainText;
    check("StatusBar: a message with a time goes back to the lasting one, a new message stops the old time",
        during === "Saved dot" && after === "Ready no dot" && lasting === "B" && newer === "D", [during, after, lasting, newer].join(" | "));
    bar.remove();
});

test("StatusBar: a part with onClick is a button, the others are texts; a text is never HTML", async function () {
    let clicks = 0;
    const bar = StatusBar({
        items: [
            "UTF-8",
            { key: "zoom", text: "100%", onClick: function (self, part) { clicks += (self === bar && part.key === "zoom") ? 1 : 0; } },
            { key: "plain", text: "<b>x</b>" },
            { key: "icon", text: "<b>y</b>", icon: "<svg></svg>" },
        ],
    });
    await wait(30);
    const parts = bar.partList;
    const isRightKind = parts[0].obj.elem.tagName === "DIV" && parts[1].obj.elem.tagName === "BUTTON";
    parts[1].obj.elem.click();
    parts[0].obj.elem.click();
    bar.setItemText("zoom", "125%");
    const isChanged = parts[1].obj.elem.textContent === "125%" && bar.getItem("zoom").text === "125%";
    const isPlain = !parts[2].obj.elem.querySelector("b") && parts[2].obj.elem.textContent === "<b>x</b>";
    const isPlainWithIcon = !parts[3].obj.elem.querySelector("b") && !!parts[3].obj.elem.querySelector("svg");
    bar.setItemVisible("zoom", 0);
    const isHidden = parts[1].obj.elem.getClientRects().length === 0;
    bar.setItemVisible("zoom", 1);
    const isBack = getComputedStyle(parts[1].obj.elem).display.includes("flex");
    check("StatusBar: a part with onClick is a button, the others are texts; a text is never HTML",
        isRightKind && clicks === 1 && isChanged && isPlain && isPlainWithIcon && isHidden && isBack,
        [isRightKind, clicks, isChanged, isPlain, isPlainWithIcon, isHidden, isBack].join(" "));
    bar.remove();
});

test("StatusBar: setBusy shows the circle instead of the dot of the tone", async function () {
    const bar = StatusBar({ messageText: "Saved", messageTone: "success" });
    const isShown = function (obj) { return obj.elem.getClientRects().length > 0; };
    const atFirst = !isShown(bar.spinner) && isShown(bar.dot);
    bar.setBusy(1);
    const whenBusy = isShown(bar.spinner) && !isShown(bar.dot) && bar.busy === 1;
    bar.setBusy(0);
    const afterBusy = !isShown(bar.spinner) && isShown(bar.dot);
    check("StatusBar: setBusy shows the circle instead of the dot of the tone", atFirst && whenBusy && afterBusy, [atFirst, whenBusy, afterBusy].join(" "));
    bar.remove();
});

test("StatusBar: it stands at the bottom of a Box and in the column of a VGroup; a long message ends with ... and the parts stay", async function () {
    const holder = startBox({ left: 0, top: 0, width: 300, height: 200 });
        const bar = StatusBar({ messageText: "A very long message that does not fit in this narrow bar at all", items: ["3 files", "UTF-8"] });
    endBox();
    await wait(30);
    const isAtBottom = bar.elem.getBoundingClientRect().bottom === holder.elem.getBoundingClientRect().bottom;
    const message = bar.lblMessage.elem;
    const isCut = message.scrollWidth > message.clientWidth;
    const lastPart = bar.partList[1].obj.elem.getBoundingClientRect();
    const isPartIn = lastPart.right <= holder.elem.getBoundingClientRect().right && lastPart.width > 10;
    holder.remove();
    const column = VGroup({ left: 0, top: 0, width: 300, height: 200, gap: 0 });
        const first = Box({ width: "100%", height: 50 });
        const columnBar = StatusBar({ messageText: "x" });
    endGroup();
    await wait(30);
    const isInColumn = columnBar.elem.getBoundingClientRect().top === first.elem.getBoundingClientRect().bottom;
    column.remove();
    const givenTop = StatusBar({ top: 10, messageText: "x" });
    const keepsTop = givenTop.elem.getBoundingClientRect().top === page.elem.getBoundingClientRect().top + 10;
    givenTop.remove();
    check("StatusBar: it stands at the bottom of a Box and in the column of a VGroup; a long message ends with ... and the parts stay",
        isAtBottom && isCut && isPartIn && isInColumn && keepsTop, [isAtBottom, isCut, isPartIn, isInColumn, keepsTop].join(" "));
});
