/* Bismillah */

/*
TOUCH HOVER: does a tap of a finger leave an object as if a mouse stood on it?

A phone has no mouse, but after a tap the browser sends the events of a mouse too (mouseover, mouseenter): an object
that changes its look with them kept that look until the next tap somewhere else. Every kind of object of a page that
listens to the mouse is tapped with a real touch of Chrome; then the mouse is taken away from it, and its look before
and after is compared: a difference is a look the tap left behind.

    node test/touch-hover.js                             the main sample of every component
    node test/touch-hover.js tabs.htm tree-view.htm      these pages (of 02-comp-examples, or a path from the root)
    --run "js"     a state after the load (a menu, a dialog); more than one: each a page load of its own

First it checks itself on a page of its own: a box that listens to mouseenter itself and a box with onHoverChange()
of basic.js. When it does not find the first one, or finds the second one, it stops (exit code 2).

The results:
    CLEAN    no look is left after a tap
    STICKS   a look is left: the line of the component that listens, the property, after the tap -> without the mouse.
             The exit code is 1.

What a tap shows on purpose (the bubble of a Tooltip, the number under a finger on a graph) is not a look of the object
itself, so it is not found here. The scroll bars are left out: a touch shows them, and they go away by themselves.

It needs Chrome and puppeteer-core (npm install puppeteer-core; CHROME_PATH for another place of Chrome).
*/

"use strict";

const chrome = require("./_chrome.js");
const { listSamples, toPagePath, sleep } = chrome;

const SELF_CHECK_PATH = "/__self-check__.htm"; // the page of the self check, made by the server

// A tap shows these on purpose: they are written, and they are no fault
const ON_PURPOSE = {
    "scrolling-text.js": "a tap opens the long text, as the mouse does",
};

const TABS = 3;
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const LOAD_WAIT = 600; // ms: after the load, for the first animations of a page
const TAP_WAIT = 500; // ms: WHY: the motions of a tap (a color, a knob) end first; then only the mouse may differ
const LEAVE_WAIT = 400; // ms
const LOAD_TIMEOUT = 20000; // ms
const MAX_OBJECTS = 24; // tapped on a page
const RELOAD_EVERY = 4; // taps: a page is opened again, so the dialogs and menus a tap opened go away

// The page of the self check: a box that keeps its color after a tap (it must be found) and one with onHoverChange()
const SELF_CHECK_PAGE = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Touch hover: self check</title>
<link rel="stylesheet" href="/basic/basic.css"><script src="/basic/basic.js"><\/script>
<script>
const start = function () {
    const badBox = Box(40, 40, 160, 40, { color: "whitesmoke" });
    badBox.elem.setAttribute("aria-label", "its own mouseenter");
    badBox.on("mouseenter", function () { badBox.color = "gold"; });
    badBox.on("mouseleave", function () { badBox.color = "whitesmoke"; });
    const goodBox = Box(40, 120, 160, 40, { color: "whitesmoke" });
    goodBox.elem.setAttribute("aria-label", "onHoverChange of basic.js");
    goodBox.onHoverChange(function (self, isOver) { goodBox.color = isOver ? "gold" : "whitesmoke"; });
};
<\/script></head><body></body></html>`;

// *** IN THE PAGE: these functions run in the browser.

// Before the scripts of the page: which object listens to the mouse, and which line of the kit asked for it
const recordListeners = function () {
    const HOVER_EVENTS = ["mouseenter", "mouseover", "mousemove", "pointerenter", "pointerover"];
    const addListener = EventTarget.prototype.addEventListener;
    window.touchHoverSources = new Map();
    EventTarget.prototype.addEventListener = function (type, ...rest) {
        if (HOVER_EVENTS.includes(type) && this instanceof Element && !window.touchHoverSources.has(this)) {
            const lines = (new Error().stack || "").split("\n").slice(2);
            const line = lines.find((text) => !/\/basic\/basic(\.min)?\.js/.test(text)) || "";
            const place = line.match(/\/([^/]+:\d+):\d+\)?$/);
            window.touchHoverSources.set(this, place ? place[1] : "the page");
        }
        return addListener.call(this, type, ...rest);
    };
};

// Marks the objects to tap (data-touch-hover-id): one of a kind. A look of plain CSS (:hover) has no listener, so what
// has the hand of a link is a kind too.
const markObjects = function (maxObjects) {
    // WHY not the scroll bars: a touch of a box shows its bar, and the bar goes away by itself (no button)
    window.isScrollBar = (object) => (window.touchHoverSources.get(object) || "").startsWith("scroll-bar");
    const kinds = new Set();
    const ids = [];
    document.querySelectorAll("body *").forEach(function (object, index) {
        if (ids.length >= maxObjects) return;
        const isHand = (getComputedStyle(object).cursor === "pointer");
        const kind = window.touchHoverSources.get(object) || (isHand && object.className ? "css " + object.className : "");
        if (!kind || kinds.has(kind) || isScrollBar(object)) return;
        const box = object.getBoundingClientRect();
        if (box.width < 4 || box.height < 4 || getComputedStyle(object).visibility === "hidden") return;
        kinds.add(kind);
        object.setAttribute("data-touch-hover-id", "t" + index);
        ids.push({ id: "t" + index, kind: kind });
    });
    return ids;
};

// The middle of an object, when a finger can reach it there (nothing over it). null: it can not be tapped.
const findTapPoint = function (id) {
    const object = document.querySelector("[data-touch-hover-id='" + id + "']");
    if (!object) return null;
    object.scrollIntoView({ block: "center", inline: "center" });
    const box = object.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + Math.min(box.height / 2, 60); // (a list: its first row)
    const top = document.elementFromPoint(x, y);
    if (!top || !(top === object || object.contains(top) || top.contains(object))) return null;
    window.touchHoverObjects = [object].concat(Array.from(object.querySelectorAll("*")).slice(0, 120));
    return { x: x, y: y, name: object.getAttribute("aria-label") || (object.textContent || "").trim().slice(0, 30) };
};

const readLooks = function () {
    return window.touchHoverObjects.map(function (object) {
        if (!object.isConnected || isScrollBar(object)) return null; // WHY: an object that went away with the tap has no look left
        const style = getComputedStyle(object);
        return {
            color: style.backgroundColor, picture: style.backgroundImage, textColor: style.color, edge: style.borderTopColor + " " + style.borderBottomColor,
            shadow: style.boxShadow, opacity: style.opacity, transform: style.transform, filter: style.filter,
        };
    });
};

// *** THE CHECK:

const findDifferences = function (tapped, left) {
    const texts = new Set();
    tapped.forEach(function (look, index) {
        if (!look || !left[index]) return;
        Object.keys(look).forEach(function (key) {
            if (look[key] !== left[index][key]) texts.add(key + ((index === 0) ? "" : " (in it)") + ": " + look[key].slice(0, 60) + " -> " + left[index][key].slice(0, 60));
        });
    });
    return Array.from(texts);
};

// Taps one object, then takes the mouse away from it. null: it could not be tapped.
const tapAndRead = async function (page, { id, kind }) {
    await page.mouse.move(PHONE.width - 1, 1);
    const point = await page.evaluate(findTapPoint, id);
    if (!point) return null;
    await page.touchscreen.tap(point.x, point.y);
    await sleep(TAP_WAIT);
    const tapped = await page.evaluate(readLooks);
    const isLowerHalf = (point.y > PHONE.height / 2);
    await page.mouse.move(PHONE.width - 1, isLowerHalf ? 1 : PHONE.height - 2);
    await sleep(LEAVE_WAIT);
    return { kind: kind, name: point.name, differences: findDifferences(tapped, await page.evaluate(readLooks)) };
};

const checkPage = async function (browser, port, { pagePath, run }) {
    const page = await browser.newPage();
    await chrome.guardPage(page);
    await page.evaluateOnNewDocument(recordListeners);
    page.on("dialog", function (dialog) { dialog.dismiss().catch(function () {}); });
    await page.setViewport(PHONE);
    const url = "http://127.0.0.1:" + port + "/" + pagePath;
    const open = async function () {
        await page.goto(url, { waitUntil: "networkidle0", timeout: LOAD_TIMEOUT }).catch(function () {});
        await sleep(LOAD_WAIT);
        if (run) await page.evaluate(run).then(() => sleep(TAP_WAIT));
        return page.evaluate(markObjects, MAX_OBJECTS).catch(function () { return []; });
    };
    const result = { pagePath: pagePath, run: run, tapped: 0, found: [], onPurpose: new Set() };
    const objects = await open();
    for (let index = 0; index < objects.length; index++) {
        if (index > 0 && index % RELOAD_EVERY === 0) await open();
        try {
            const read = await tapAndRead(page, objects[index]);
            if (page.url().split("#")[0] !== url.split("#")[0]) {
                await open(); // WHY: a tap went to another page (a link)
                continue;
            }
            if (!read) continue;
            result.tapped++;
            if (read.differences.length === 0) continue;
            const reason = ON_PURPOSE[read.kind.split(":")[0]];
            if (reason) result.onPurpose.add(read.kind + ": " + reason);
            else result.found.push(read);
        } catch (error) {
            await open();
        }
    }
    await page.close();
    return result;
};

// *** THE REPORT:

const printResult = function (result) {
    const state = result.run ? "  [" + result.run.slice(0, 60) + "]" : "";
    console.log(result.pagePath + state + "  " + (result.found.length > 0 ? "STICKS" : "CLEAN") + " (" + result.tapped + " tapped)");
    result.onPurpose.forEach(function (text) { console.log("    on purpose: " + text); });
    result.found.forEach(function (found) {
        console.log("    " + found.kind + "  \"" + found.name + "\"");
        found.differences.slice(0, 3).forEach(function (text) { console.log("        " + text); });
    });
};

const runSelfCheck = async function (browser, port) {
    const result = await checkPage(browser, port, { pagePath: SELF_CHECK_PATH.slice(1), run: "" });
    const names = result.found.map(function (found) { return found.name; });
    if (result.tapped === 2 && names.length === 1 && names[0] === "its own mouseenter") {
        console.log("Self check: the box that keeps its color is found, the one with onHoverChange() is not.\n");
        return true;
    }
    console.log("SELF CHECK FAILED: its results can not be trusted.");
    printResult(result);
    return false;
};

const checkPagesInTabs = async function (browser, port, pages) {
    const results = new Array(pages.length);
    let next = 0;
    const runTab = async function () {
        while (next < pages.length) {
            const index = next++;
            results[index] = await checkPage(browser, port, pages[index]);
            printResult(results[index]);
        }
    };
    await Promise.all(Array.from({ length: TABS }, runTab));
    return results;
};

const main = async function () {
    const args = process.argv.slice(2);
    if (args.includes("--help") || args.includes("-h")) {
        console.log(chrome.helpText(__filename));
        return 0;
    }
    const pageArgs = [];
    const runs = [];
    for (let i = 0; i < args.length; i++) {
        if (args[i] === "--run") runs.push(args[++i] || "");
        else pageArgs.push(args[i]);
    }
    // name-2.htm, name-3-dark.htm: other samples of the same component
    const mainSamples = () => listSamples().filter(function (pagePath) { return !/-\d+(-[a-z-]+)?\.htm$/.test(pagePath); });
    const pagePaths = (pageArgs.length > 0) ? pageArgs.map(toPagePath) : mainSamples();
    const pages = pagePaths.flatMap(function (pagePath) {
        return (runs.length > 0 ? runs : [""]).map(function (run) { return { pagePath: pagePath, run: run }; });
    });

    const server = await chrome.startServer({ pages: { [SELF_CHECK_PATH]: SELF_CHECK_PAGE } });
    const browser = await chrome.launchChrome();
    const run = chrome.startRun("touch-hover");
    if (run.hasOthers()) console.log(run.describeOthers() + "\n");
    try {
        const port = server.address().port;
        if (!await runSelfCheck(browser, port)) return 2;
        const results = await checkPagesInTabs(browser, port, pages);
        const bad = results.filter(function (result) { return result.found.length > 0; });
        const tapped = results.reduce(function (sum, result) { return sum + result.tapped; }, 0);
        console.log("\nPages: " + (results.length - bad.length) + " clean, " + bad.length + " where a look is left (" + tapped + " tapped)");
        return bad.length > 0 ? 1 : 0;
    } finally {
        await browser.close();
        server.close();
        run.end();
        if (run.hasOthers()) console.log(run.describeOthers());
    }
};

main().then(function (exitCode) {
    process.exitCode = exitCode;
}).catch(function (error) {
    console.error(error.message);
    process.exitCode = 2;
});
