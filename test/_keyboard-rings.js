/* Bismillah */

/*
KEYBOARD RINGS: the part of focus-rings.js for --keyboard (its header tells what it measures and what the results say).

The real Tab key goes through a page. At every object that takes the focus two pictures are compared, with the focus
and after blur(): what the eye sees counts, not what the CSS says (a ring under a child of its box is in the CSS and
not on the screen). A third picture, right after the second one, takes out what moves by itself.
*/

"use strict";

const chrome = require("./_chrome.js");
const { sleep } = chrome;

const SELF_CHECK_PATH = "/__self-check-keyboard__.htm"; // the page of the self check, made by the server

const LOAD_WAIT = 700; // ms: after the load, for the first animations of a page
const LOAD_TIMEOUT = 20000; // ms
const TAB_WAIT = 40; // ms
const SETTLE_WAIT = 420; // ms: the motions of the focus (a line, a label that goes up) end first
const MOVING_WAIT = 120; // ms: between the two pictures without the focus
const MAX_TABS = 90; // presses on a page
const MAX_EMPTY_TABS = 3; // presses that give the focus to nothing, before the page is left
const MARGIN = 8; // px around the object in the picture: a ring outside it
const SMALLEST_MARK = 40; // px: the mark of a 20 px box with a 1 px line is 80 px
const ENOUGH_CONTRAST = 2.8; // about the 3 : 1 of WCAG (the white ring on the dark accent of the kit has 2.9)
const SEEN_CONTRAST = 1.1; // under it a changed pixel is not a mark
const SHOWN_PART_OF_SIDE = 0.3; // a side of the ring that shows on less than this part of it is cut
const SHORTEST_SIDE = 10; // px: of a round object (a circle has no straight side) the middle of each side is read

const TEXT_FIELDS = "input, textarea, select, [contenteditable=true], [contenteditable='']";

// The worst one first: the order of the report
const STATUSES = ["NONE", "WEAK", "CUT", "SHOWN"];

// The page of the self check: the status each box must get is its name (a role of its own: each is a kind, see toKind).
const SELF_CHECK_PAGE = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Keyboard rings: self check</title>
<link rel="stylesheet" href="/basic/basic.css"><script src="/basic/basic.js"><\/script>
<script>
const createFocusBox = function (top, name, role, ringColor) {
    const box = Box(40, top, 160, 40, { color: "white", tabIndex: 0, clickable: 1, role: role });
    box.elem.setAttribute("aria-label", name);
    box.setFocusRing(ringColor);
    return box;
};
const start = function () {
    const firstBox = createFocusBox(40, "SHOWN", "button", "#141414");
    // As a Dialog does: a Tab from nowhere goes to its first object
    window.addEventListener("keydown", function (event) {
        if (event.key !== "Tab" || document.activeElement !== document.body) return;
        event.preventDefault();
        firstBox.elem.focus();
    });
    createFocusBox(120, "WEAK", "link", "#DDDDDD");
    const coveredBox = createFocusBox(200, "NONE", "switch", "#141414");
    createIn(coveredBox, function () { Box(0, 0, 160, 40, { color: "white" }); });
    startBox(40, 280, 162, 48, { clipContent: 1 });
        const cutBox = createFocusBox(4, "CUT", "checkbox", "#141414");
        cutBox.left = 0;
        cutBox.elem.style.setProperty("outline-offset", "2px", "important");
    endBox();
};
<\/script></head><body></body></html>`;

// *** IN THE PAGE: these functions run in the browser.

// Before the scripts of the page: every element knows the files of comp/ that made it (the inner one first), and the
// caret is not drawn (it blinks: it would be in one picture and not in the other).
const prepareDocument = function () {
    Error.stackTraceLimit = 60;
    const createElement = Document.prototype.createElement;
    Document.prototype.createElement = function () {
        const element = createElement.apply(this, arguments);
        const files = new Error().stack.match(/comp\/[\w-]+(?=(\.min)?\.js)/g) || [];
        element.focusRingMakers = [...new Set(files)].map(function (file) { return file.slice("comp/".length); });
        return element;
    };
    document.addEventListener("DOMContentLoaded", function () {
        const style = document.createElement("style");
        style.textContent = "* { caret-color: transparent !important; }";
        document.head.appendChild(style);
    });
};

// The object with the focus. null: no object has it.
const readFocused = function (textFields) {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement) return null;

    const findUp = function (isRight) {
        let element = focused;
        while (element && !isRight(element)) element = element.parentElement;
        return element;
    };
    // WHY the first one that knows it: an element the page made itself has none, also when it is in a component
    const maker = findUp(function (element) { return element.focusRingMakers; });
    const makers = maker ? maker.focusRingMakers : [];
    const styled = findUp(function (element) {
        const isOfMaker = (element.focusRingMakers || [])[0] === makers[0];
        return isOfMaker && element._basicObject && typeof element._basicObject.styleName === "string";
    });
    const look = styled ? styled._basicObject : {};
    const state = ["aria-checked", "aria-selected", "aria-pressed", "aria-expanded"].map(function (name) { return focused.getAttribute(name); });

    // WHY: Chrome gives the focus to a box that scrolls and has nothing to focus in it: nobody asked for this stop
    const isScroller = focused.tabIndex < 0 && !focused.hasAttribute("tabindex") && !focused.matches(textFields);
    const isSeenBefore = !!focused.focusRingSeen;
    focused.focusRingSeen = 1;
    return {
        isSeenBefore: isSeenBefore,
        isTextField: focused.matches(textFields),
        isScroller: isScroller,
        makers: makers,
        styleName: [look.styleName, look.tone].filter(Boolean).join(" "),
        role: focused.getAttribute("role") || focused.tagName.toLowerCase(),
        name: (focused.getAttribute("aria-label") || focused.textContent || focused.placeholder || "").trim().slice(0, 30),
        state: state.join("|"),
    };
};

// Where the object with the focus is (seen: where its mark can be), and its own outline (offset: from the edge of the
// object to the line)
const readFocusedPlace = function (textFields) {
    const focused = document.activeElement;
    // WHY: the <input> of a field is a part of it, and the mark is on the box of the whole component
    const findField = function () {
        const maker = (focused.focusRingMakers || [])[0];
        let field = focused;
        for (let element = focused; maker && element; element = element.parentElement) {
            if ((element.focusRingMakers || []).includes(maker)) field = element;
        }
        return field;
    };
    const toPlace = function (element) {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    };
    const style = getComputedStyle(focused);
    const hasOutline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    const outline = { width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset), round: parseFloat(style.borderTopLeftRadius) || 0 };
    return {
        object: toPlace(focused),
        seen: toPlace(focused.matches(textFields) ? findField() : focused),
        outline: hasOutline ? outline : null,
    };
};

const blurFocused = function () {
    window.focusRingMeasured = document.activeElement;
    window.focusRingMeasured.blur();
};
// WHY: a Dialog takes a Tab from nowhere to its first object, and only that one of its objects was measured
const focusAgain = function () {
    if (window.focusRingMeasured.isConnected) window.focusRingMeasured.focus({ preventScroll: true });
};

// In the tab of the tool: the pixels that differ between the two pictures, without the ones that move by themselves.
// ring: the middle line of the outline in the picture ({ left, top, right, bottom, round }), null: the object has none.
const comparePictures = async function (pictures, ring, limits) {
    const readPixels = async function (picture) {
        const bitmap = await createImageBitmap(await (await fetch("data:image/png;base64," + picture)).blob());
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(bitmap, 0, 0);
        return context.getImageData(0, 0, bitmap.width, bitmap.height);
    };
    const toLinear = function (value) {
        const part = value / 255;
        return (part <= 0.04045) ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    };
    const readLight = function (data, at) {
        return 0.2126 * toLinear(data[at]) + 0.7152 * toLinear(data[at + 1]) + 0.0722 * toLinear(data[at + 2]);
    };
    const isSame = function (first, second, at) {
        return first[at] === second[at] && first[at + 1] === second[at + 1] && first[at + 2] === second[at + 2];
    };

    const [focused, plain, plainAgain] = await Promise.all(pictures.map(readPixels));
    const width = focused.width;
    const contrasts = [];
    const marks = new Set(); // the places of the pixels that are seen to change
    for (let at = 0; at < focused.data.length; at += 4) {
        if (isSame(focused.data, plain.data, at) || !isSame(plain.data, plainAgain.data, at)) continue;
        const first = readLight(focused.data, at);
        const second = readLight(plain.data, at);
        const contrast = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
        if (contrast < limits.seenContrast) continue;
        contrasts.push(contrast);
        marks.add(at / 4);
    }
    contrasts.sort(function (a, b) { return b - a; });

    // The part of a side of the ring that shows: a changed pixel on the line or 1 px beside it. Not its round corners.
    const readSide = function (start, end, length, toPlace) {
        const middle = (start + end) / 2;
        const half = Math.max((end - start) / 2 - ring.round, limits.shortestSide / 2);
        const from = Math.max(0, Math.round(middle - half));
        const to = Math.min(length, Math.round(middle + half));
        let shown = 0;
        for (let along = from; along < to; along++) {
            if ([-1, 0, 1].some(function (across) { return marks.has(toPlace(along, across)); })) shown++;
        }
        return (to > from) ? shown / (to - from) : 1;
    };
    const readSides = function () {
        const left = Math.round(ring.left), top = Math.round(ring.top), right = Math.round(ring.right) - 1, bottom = Math.round(ring.bottom) - 1;
        const isInPicture = function (x, y) { return x >= 0 && y >= 0 && x < width && y < focused.height; };
        const height = focused.height;
        const sides = {};
        if (isInPicture(0, top)) sides.top = readSide(left, right, width, function (x, across) { return (top + across) * width + x; });
        if (isInPicture(0, bottom)) sides.bottom = readSide(left, right, width, function (x, across) { return (bottom + across) * width + x; });
        if (isInPicture(left, 0)) sides.left = readSide(top, bottom, height, function (y, across) { return y * width + left + across; });
        if (isInPicture(right, 0)) sides.right = readSide(top, bottom, height, function (y, across) { return y * width + right + across; });
        return sides;
    };
    return {
        pixels: contrasts.length,
        contrast: contrasts[limits.smallestMark - 1] || 1, // the contrast that a mark of the smallest size has
        sides: ring ? readSides() : null,
    };
};

// *** THE MEASURE:

const takePicture = function (page, clip) {
    return page.screenshot({ encoding: "base64", clip: clip, captureBeyondViewport: false });
};

// The part of the window with the object and MARGIN around it. null: nothing of it is in the window.
const findClip = function (place, viewport) {
    const left = Math.max(0, Math.floor(place.left - MARGIN));
    const top = Math.max(0, Math.floor(place.top - MARGIN));
    const right = Math.min(viewport.width, Math.ceil(place.right + MARGIN));
    const bottom = Math.min(viewport.height, Math.ceil(place.bottom + MARGIN));
    const isSeen = place.right - place.left >= 2 && place.bottom - place.top >= 2 && right - left > MARGIN && bottom - top > MARGIN;
    return isSeen ? { x: left, y: top, width: right - left, height: bottom - top } : null;
};

const findRing = function (place, clip) {
    if (!place.outline) return null;
    const out = place.outline.offset + place.outline.width / 2;
    const object = place.object;
    return {
        left: object.left - out - clip.x, top: object.top - out - clip.y,
        right: object.right + out - clip.x, bottom: object.bottom + out - clip.y,
        round: Math.max(0, place.outline.round + out),
    };
};

const listHiddenSides = function (sides) {
    return Object.keys(sides || {}).filter(function (side) { return sides[side] < SHOWN_PART_OF_SIDE; });
};

const getStatus = function (measure) {
    if (measure.pixels < SMALLEST_MARK) return "NONE";
    if (measure.contrast < ENOUGH_CONTRAST) return "WEAK";
    return (measure.hiddenSides.length > 0) ? "CUT" : "SHOWN";
};

// The mark of the object with the focus; after it the object has the focus again (the next Tab goes on from it).
const measureFocused = async function (page, toolPage) {
    await sleep(SETTLE_WAIT);
    const place = await page.evaluate(readFocusedPlace, TEXT_FIELDS);
    const clip = findClip(place.seen, page.viewport());
    if (!clip) return { status: "NONE", pixels: 0, contrast: 1, hiddenSides: [], note: "the object is not in the window" };
    const focused = await takePicture(page, clip);
    await page.evaluate(blurFocused);
    await sleep(SETTLE_WAIT);
    const plain = await takePicture(page, clip);
    await sleep(MOVING_WAIT);
    const plainAgain = await takePicture(page, clip);
    await page.evaluate(focusAgain);
    const limits = { seenContrast: SEEN_CONTRAST, smallestMark: SMALLEST_MARK, shortestSide: SHORTEST_SIDE };
    const measure = await toolPage.evaluate(comparePictures, [focused, plain, plainAgain], findRing(place, clip), limits);
    measure.hiddenSides = listHiddenSides(measure.sides);
    measure.status = getStatus(measure);
    measure.note = "";
    return measure;
};

// One of a kind on a page: the rows of a list are alike, a tone or a state is another kind
const toKind = function (focused) {
    return [focused.makers.join(">"), focused.styleName, focused.role, focused.state].join("|");
};

// Runs in the page: run may hold await
const runCode = function (code) {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    return new AsyncFunction(code)();
};

// The state of a page to look at: { init, run } of the options of focus-rings.js. WHY a wrong run ends the tool: the
// page it would measure is not the one asked for.
const runState = async function (page, state) {
    if (!state.run) return;
    await page.evaluate(runCode, state.run).catch(function (error) { throw new Error("RUN ERROR " + error.message.split("\n")[0]); });
    await sleep(LOAD_WAIT);
};
const describeRun = function (result) {
    return result.run ? "  [" + result.run.replace(/\s+/g, " ").slice(0, 60) + "]" : "";
};

const openPage = async function (browser, port, pagePath, state) {
    const page = await browser.newPage();
    await chrome.guardPage(page);
    await page.evaluateOnNewDocument(prepareDocument);
    if (state.init) await page.evaluateOnNewDocument(state.init);
    // WHY: more than one tab is open and only one of them is in front: each behaves as if it had the focus
    const session = await page.createCDPSession();
    await session.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    page.on("dialog", function (dialog) { dialog.dismiss().catch(function () {}); });
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto("http://127.0.0.1:" + port + "/" + pagePath, { waitUntil: "networkidle0", timeout: LOAD_TIMEOUT }).catch(function () {});
    await sleep(LOAD_WAIT);
    await runState(page, state);
    return page;
};

// Every kind of object of a page that Tab reaches: { pagePath, tabs, found: [{ status, contrast, makers... }] }
const checkPage = async function (browser, port, pagePath, state = {}) {
    const result = { pagePath: pagePath, run: state.run, tabs: 0, found: [], error: "" };
    const toolPage = await browser.newPage();
    const page = await openPage(browser, port, pagePath, state);
    const measuredKinds = new Set();
    let emptyTabs = 0;
    try {
        while (result.tabs < MAX_TABS && emptyTabs < MAX_EMPTY_TABS) {
            await page.keyboard.press("Tab");
            await sleep(TAB_WAIT);
            const focused = await page.evaluate(readFocused, TEXT_FIELDS);
            if (!focused) {
                emptyTabs++;
                continue;
            }
            if (focused.isSeenBefore) break; // WHY: the round of the page is over, or an object keeps the Tab key
            result.tabs++;
            if (measuredKinds.has(toKind(focused))) continue;
            measuredKinds.add(toKind(focused));
            result.found.push(Object.assign({ pagePath: pagePath }, focused, await measureFocused(page, toolPage)));
        }
    } catch (error) {
        result.error = error.message.split("\n")[0];
    }
    await page.close();
    await toolPage.close();
    return result;
};

// *** THE REPORT:

const describeMark = function (mark) {
    const cut = (mark.status === "CUT") ? ", not at its " + mark.hiddenSides.join(", ") : "";
    const note = mark.note ? ", " + mark.note : "";
    const caret = (mark.status === "NONE" && mark.isTextField) ? ", only the caret" : "";
    const scroller = mark.isScroller ? ", a box that scrolls (the browser stops at it)" : "";
    return "contrast " + mark.contrast.toFixed(1) + ", " + mark.pixels + " px" + cut + note + caret + scroller;
};

const describeMaker = function (mark) {
    if (mark.makers.length === 0) return "(the page)";
    const inside = (mark.makers.length > 1) ? " in " + mark.makers[mark.makers.length - 1] : "";
    return mark.makers[0] + (mark.styleName ? " [" + mark.styleName + "]" : "") + inside;
};

const sortByStatus = function (marks) {
    return marks.slice().sort(function (a, b) {
        return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || a.contrast - b.contrast;
    });
};

const countStatuses = function (marks) {
    return STATUSES.map(function (status) {
        return marks.filter(function (mark) { return mark.status === status; }).length + " " + status;
    }).join(", ");
};

const printResult = function (result) {
    console.log(result.pagePath + describeRun(result) + "  " + countStatuses(result.found) + " (" + result.tabs + " tabs)" + (result.error ? "  ERROR: " + result.error : ""));
    sortByStatus(result.found).forEach(function (mark) {
        if (mark.status === "SHOWN") return;
        console.log("    " + mark.status.padEnd(5) + " " + describeMaker(mark) + "  " + mark.role + " \"" + mark.name.replace(/\s+/g, " ") + "\": " + describeMark(mark));
    });
};

// One line per component and look that has something to repair (its worst mark), then the names of the good ones
const printComponents = function (results) {
    const marksOf = new Map();
    results.forEach(function (result) {
        result.found.forEach(function (mark) {
            const key = (mark.makers[0] || "(the page)") + (mark.styleName ? " [" + mark.styleName + "]" : "");
            marksOf.set(key, (marksOf.get(key) || []).concat(mark));
        });
    });
    const goodNames = [];
    console.log("\nCOMPONENTS (the worst mark of each look):");
    [...marksOf.keys()].sort().forEach(function (name) {
        const marks = marksOf.get(name);
        const worst = sortByStatus(marks)[0];
        if (worst.status === "SHOWN") {
            goodNames.push(name);
            return;
        }
        console.log("    " + worst.status.padEnd(5) + " " + name + "  " + worst.role + ": " + describeMark(worst) + "  (" + countStatuses(marks) + "; " + worst.pagePath.split("/").pop() + ")");
    });
    if (goodNames.length > 0) console.log("    SHOWN in every case: " + goodNames.join(", "));
};

const printTotals = function (results) {
    printComponents(results);
    const marks = results.flatMap(function (result) { return result.found; });
    console.log("\nPages: " + results.length + ", objects measured: " + marks.length + " (" + countStatuses(marks) + ")");
};

const isAllShown = function (results) {
    return results.every(function (result) { return result.found.every(function (mark) { return mark.status === "SHOWN"; }); });
};

// The tool checks itself: each box of its page must get the status that is its name.
const runSelfCheck = async function (browser, port) {
    const result = await checkPage(browser, port, SELF_CHECK_PATH.slice(1));
    const isRightResult = result.found.length === STATUSES.length && result.found.every(function (mark) { return mark.name === mark.status; });
    if (isRightResult) {
        console.log("Self check: a ring that shows, a weak one, a covered one and a cut one are told apart.\n");
        return true;
    }
    console.log("SELF CHECK FAILED: this tool does not measure the rings right; its results can not be trusted.");
    printResult(result);
    return false;
};

module.exports = { SELF_CHECK_PATH, SELF_CHECK_PAGE, runSelfCheck, checkPage, printResult, printTotals, isAllShown, runState, describeRun };
