/* Bismillah */

/*
CHROME TOOLS: the parts the Node tools of test/ share (compare-pages.js, focus-rings.js, run-tests.js, screenshot.js):
the server of the repository (and of an old commit), git, puppeteer and Chrome, the guard of every page (no program of
the computer opens, no request sends to another computer, no ad or analytics service is reached), the list of the
samples, a page loaded again once when the network of the computer changed while it ran (Chrome dropped one of its
requests: net::ERR_NETWORK_CHANGED), and the runs of the tools (a tool says when another one runs at the same time).

    const chrome = require("./_chrome.js");
    const server = await chrome.startServer({ commit: "HEAD", listFolders: true, pages: { "/__x__.htm": html } });
    const browser = await chrome.launchChrome();          // { scrollBars: true }: bars that take room
    const result = await chrome.runAgainOnNetworkChange(runPageOnce, tell); // runPageOnce(drops): watchNetworkDrops
    const run = chrome.startRun("screenshot");   // ... run.noteOthers() on the way; run.end() in a finally
*/

"use strict";

const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SAMPLES_FOLDER = "02-comp-examples";
const CHROME_FILE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OLD_PATH = "/__old__"; // the server gives the files of the old commit under this path
const LISTEN_BACKLOG = 511; // WHY: a page asks for many files at once; a small backlog drops connections
const MAX_FILE_SIZE = 100 * 1024 * 1024; // bytes: the biggest file read from git

const MIME_TYPES = {
    ".htm": "text/html",
    ".html": "text/html",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".ttf": "font/ttf",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
};

// *** GIT:

const runGit = function (args) {
    return execFileSync("git", args, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], maxBuffer: MAX_FILE_SIZE });
};

const readGitLines = function (args) {
    return runGit(args).toString().split("\n").filter(Boolean);
};

const isInCommit = function (commit, relativePath) {
    try {
        runGit(["cat-file", "-e", commit + ":./" + relativePath]);
        return true;
    } catch (error) {
        return false;
    }
};

// WHY the folder when git has no such file: a gitignored picture is the same in both.
const readOldFile = function (commit, relativePath) {
    if (isInCommit(commit, relativePath)) return runGit(["show", commit + ":./" + relativePath]);
    return fs.readFileSync(path.join(ROOT, relativePath));
};

// *** THE PAGES:

const listSamples = function () {
    return fs.readdirSync(path.join(ROOT, SAMPLES_FOLDER))
        .filter(function (name) { return name.endsWith(".htm"); })
        .sort()
        .map(function (name) { return SAMPLES_FOLDER + "/" + name; });
};

// A name of a sample ("tabs.htm") or a path from the root ("04-templates/web-forms/order-form.htm")
const toPagePath = function (name) {
    // WHY the file without its ?query / #hash: index.htm?lang=tr is a page of the root too (it was looked for in
    //     02-comp-examples)
    const file = name.split(/[?#]/)[0];
    if (file.includes("/") || fs.existsSync(path.join(ROOT, file))) return name;
    return SAMPLES_FOLDER + "/" + name;
};

// The folder page of Live Server: basic.js Designer reads the links with a title and the icon-directory class.
const folderListing = function (folderPath) {
    const entries = fs.readdirSync(folderPath, { withFileTypes: true }).filter(function (entry) {
        return entry.name.charAt(0) !== ".";
    });
    const links = entries.map(function (entry) {
        const kind = (entry.isDirectory()) ? "icon-directory" : "icon-file";
        const href = encodeURIComponent(entry.name) + ((entry.isDirectory()) ? "/" : "");
        return '<a href="' + href + '" title="' + entry.name + '" class="icon ' + kind + '">' + entry.name + "</a>";
    });
    return "<!DOCTYPE html><title>listing directory</title>\n" + links.join("\n");
};

// *** THE SERVER:

// path: /comp/tabs.js is the file in the folder, /__old__/comp/tabs.js the file in the commit.
// pages: { "/path.htm": html } made by the tool; listFolders: a folder answers with its list, as in Live Server.
const FONT_TYPES = [".woff2", ".woff", ".ttf"];
const openServers = [];
const startServer = function ({ commit = "", pages = {}, listFolders = false } = {}) {
    const oldFiles = new Map();

    const answer = function (response, data, extension) {
        const headers = {
            "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
            "Cache-Control": "no-store",
        };
        // WHY: a page in a sandboxed frame has no origin; Live Server gives it the fonts too
        if (FONT_TYPES.includes(extension)) headers["Access-Control-Allow-Origin"] = "*";
        response.writeHead(200, headers);
        response.end(data);
    };

    const server = http.createServer(function (request, response) {
        try {
            const urlPath = decodeURIComponent(request.url.split("?")[0]);
            if (pages[urlPath] !== undefined) {
                answer(response, pages[urlPath], ".htm");
                return;
            }
            const isOld = (commit !== "" && urlPath.startsWith(OLD_PATH + "/"));
            const relativePath = path.normalize((isOld) ? urlPath.slice(OLD_PATH.length + 1) : urlPath.slice(1));
            if (relativePath.startsWith("..")) throw new Error("out of the repository");

            const fullPath = path.join(ROOT, relativePath);
            // A folder with an index.html answers with that page, as a web server does (Live Server too: it lists only the others)
            const folderPage = path.join(fullPath, "index.html");
            if (!isOld && urlPath.endsWith("/") && fs.existsSync(folderPage)) {
                answer(response, fs.readFileSync(folderPage), ".htm");
                return;
            }
            if (listFolders && fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
                answer(response, folderListing(fullPath), ".htm");
                return;
            }
            if (!isOld) {
                answer(response, fs.readFileSync(fullPath), path.extname(relativePath));
                return;
            }
            if (!oldFiles.has(relativePath)) oldFiles.set(relativePath, readOldFile(commit, relativePath));
            answer(response, oldFiles.get(relativePath), path.extname(relativePath));
        } catch (error) {
            response.writeHead(404);
            response.end();
        }
    });
    openServers.push(server);

    return new Promise(function (resolve) {
        server.listen(0, "127.0.0.1", LISTEN_BACKLOG, function () { resolve(server); });
    });
};

// *** CHROME:

const loadPuppeteer = function () {
    const places = ["puppeteer-core", path.join(ROOT, "__video/node_modules/puppeteer-core")];
    for (const place of places) {
        try {
            return require(place);
        } catch (error) {
            // WHY no error yet: the next place may have it.
        }
    }
    throw new Error("puppeteer-core is not found. Install it: npm install puppeteer-core");
};

// scrollBars: a scroll bar takes room, as in WebKit with "Show scroll bars: Always" (a mouse on a Mac) and on Windows.
// WHY: puppeteer hides the bars of headless Chrome (--hide-scrollbars) and on a Mac they lie over the content, so a box
//      that a bar makes narrower was never tested: a JsonEditor changed its size again in the same frame there
//      ("ResizeObserver loop completed with undelivered notifications") and every test passed. A box of basic.js keeps
//      its bar of 0 px (basic.css), as in WebKit.
const SCROLL_BAR_ARGS = ["--disable-features=OverlayScrollbar"];

// WHY: on a busy computer Chrome sometimes never answered browser.close(), and a tool that had printed its result did
//     not end. Then its process is ended, and node waits for that LONGEST_END at most (on Windows it can stay longer).
const LONGEST_CLOSE = 5000; // ms
const LONGEST_END = 3000; // ms: the end of a killed Chrome and the deletion of its profile
const isDoneIn = async function (promise, time) {
    let timer = 0;
    const isLate = new Promise(function (resolve) { timer = setTimeout(resolve, time, false); });
    try {
        return await Promise.race([promise.then(function () { return true; }), isLate]);
    } finally {
        clearTimeout(timer);
    }
};

const endInTime = function (browser) {
    const close = browser.close.bind(browser);
    browser.close = async function () {
        const program = browser.process(); // before the close: after it puppeteer may give none
        const closing = close();
        if (await isDoneIn(closing, LONGEST_CLOSE)) {
            // WHY: the updater that Chrome starts now and then keeps its error stream open for minutes, and node with it.
            program?.stdio.forEach(function (stream) { stream?.destroy(); });
            return;
        }
        if (!program) return;
        program.kill("SIGKILL");
        // WHY: puppeteer deletes the temporary profile of Chrome (about 10 MB) only after Chrome has ended. Node ended
        //      before that, the profile stayed, and hundreds of them filled the disk.
        await isDoneIn(closing.catch(function () {}), LONGEST_END);
        program.unref();
        program.stdio.forEach(function (stream) { stream?.destroy(); });
    };
    return browser;
};

const launchChrome = async function ({ scrollBars = false } = {}) {
    // WHY the language: without it Chrome takes the one of the computer, and on a Turkish Windows "25%" was "%25"
    const options = { headless: "new", executablePath: CHROME_FILE, args: ["--no-sandbox", "--lang=en-US"] };
    if (scrollBars) {
        options.args = options.args.concat(SCROLL_BAR_ARGS);
        options.ignoreDefaultArgs = ["--hide-scrollbars"];
    }
    try {
        return endInTime(await loadPuppeteer().launch(options));
    } catch (error) {
        // WHY: an open server keeps node running: the tool wrote its error and never ended
        openServers.forEach(function (server) { server.close(); });
        throw error;
    }
};

const sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

// --wait-for of the tools: a page that loads in parts (basic.js Designer and the page in its iframe) is ready when this
// JavaScript is true. An error of it is "not yet" (a thing that is not made yet). false: still not true after timeout ms.
const WAIT_FOR_INTERVAL = 100; // ms: how often it is asked
const waitUntilTrue = async function (page, expression, timeout) {
    const isTrue = "(function () { try { return !!(" + expression + "); } catch (error) { return false; } })()";
    try {
        await page.waitForFunction(isTrue, { timeout: timeout, polling: WAIT_FOR_INTERVAL });
        return true;
    } catch (error) {
        if (error.name === "TimeoutError") return false;
        throw error;
    }
};

// A page of the checks never opens a program of the computer. WHY: compare-pages pressed every button of the panel of
//     04-templates, and every "Send an e-mail" (location.href = "mailto:...") opened a draft in Mail. A navigation to
//     such an address is cancelled (the Navigation API sees location.href, a link and a form), a link of one is not
//     followed, and window.open of one does nothing. It runs in the page, before its scripts.
const blockOuterLinks = function () {
    const isOuter = function (url) {
        const text = String(url || "");
        return /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^(https?|about|blob|data|javascript|file):/i.test(text);
    };
    if (window.navigation) {
        window.navigation.addEventListener("navigate", function (event) {
            if (isOuter(event.destination.url)) event.preventDefault();
        });
    }
    document.addEventListener("click", function (event) {
        const link = (event.target && event.target.closest) ? event.target.closest("a[href]") : null;
        if (link && isOuter(link.getAttribute("href"))) event.preventDefault();
    }, true);
    const realOpen = window.open;
    window.open = function (url) {
        if (isOuter(url)) return null;
        return realOpen.apply(window, arguments);
    };
};

// An error event of the window that is not an exception goes to the console ("ERROR EVENT ..."), where the tools read it.
// WHY: "ResizeObserver loop completed with undelivered notifications" is such an event: puppeteer gives no "pageerror"
//      for it and the console does not show it, so no tool saw it. An exception is not written again (its "pageerror"
//      says it); a message once in a page (a loop says it at every frame). console.info, not error: the test pages
//      count a console.error as an error of a component (they see the loop themselves, as an error event). It runs in
//      the page, before its scripts.
const reportErrorEvents = function () {
    const reported = new Set();
    window.addEventListener("error", function (event) {
        if (event.error || reported.has(event.message)) return;
        reported.add(event.message);
        console.info("ERROR EVENT " + event.message);
    });
};

// *** THE NETWORK OF A CHECK: a page a tool opens never reaches a real service and is never counted as a visitor.
// WHY: a check pressed "Send" on the quote form of a published site (the form posts to a live mail service): a real
//      e-mail went out and Google Ads counted a conversion. So a request that sends (not GET / HEAD / OPTIONS) to a
//      host that is not this computer is cancelled, and so is every request to an ad or analytics service (a check
//      is not a visitor). The page sees a failed request, as with an ad blocker. Each is written once in the terminal.

const LOCAL_HOSTS = ["127.0.0.1", "localhost", "[::1]"];
const READING_METHODS = ["GET", "HEAD", "OPTIONS"];
const TRACKER_HOSTS = [
    "google-analytics.com", "analytics.google.com", "googletagmanager.com", "googleadservices.com",
    "googlesyndication.com", "doubleclick.net", "connect.facebook.net", "clarity.ms", "hotjar.com", "hotjar.io",
    "static.cloudflareinsights.com", "plausible.io", "stats.wp.com",
];
const TRACKER_PATHS = ["www.google.com/pagead/", "www.google.com/ccm/", "www.facebook.com/tr"];
const toldBlocks = new Set();

const isTracker = function (url) {
    const host = url.hostname;
    const isTrackerHost = TRACKER_HOSTS.some(function (name) { return host === name || host.endsWith("." + name); });
    if (isTrackerHost) return true;
    return TRACKER_PATHS.some(function (start) { return (host + url.pathname).startsWith(start); });
};

const isLocalHost = function (host) {
    return LOCAL_HOSTS.includes(host) || host.endsWith(".localhost");
};

// What is blocked, as the terminal says it; "" when the request may go.
const describeBlock = function (request) {
    let url = null;
    try {
        url = new URL(request.url());
    } catch (error) {
        return "";
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (isTracker(url)) return "the tracker " + url.hostname;
    if (isLocalHost(url.hostname)) return "";
    if (READING_METHODS.includes(request.method())) return "";
    return request.method() + " " + url.origin + url.pathname;
};

const tellBlockOnce = function (text) {
    if (toldBlocks.has(text)) return;
    toldBlocks.add(text);
    console.log("  NETWORK BLOCKED " + text);
};

const guardNetwork = async function (page) {
    await page.setRequestInterception(true);
    await page.setCacheEnabled(true); // WHY: the interception turns the cache off; the pages load as before
    page.on("request", function (request) {
        if (request.isInterceptResolutionHandled()) return;
        const block = describeBlock(request);
        if (!block) {
            request.continue();
            return;
        }
        tellBlockOnce(block);
        request.abort("blockedbyclient");
    });
    // WHY: a window.open of the page (a link with target="_blank") is a page of its own
    page.on("popup", function (popup) {
        if (popup) guardNetwork(popup).catch(function () {});
    });
};

// Every page a tool opens: await chrome.guardPage(page) before its goto().
// guardNetwork: false: a tool that keeps the network away itself (compare-pages), or lets it go (--allow-network).
const guardPage = function (page, { guardNetwork: isNetworkGuarded = true } = {}) {
    const guards = [page.evaluateOnNewDocument(blockOuterLinks), page.evaluateOnNewDocument(reportErrorEvents)];
    if (isNetworkGuarded) guards.push(guardNetwork(page));
    return Promise.all(guards);
};

// The header comment of a tool, for its --help.
const helpText = function (toolFile) {
    const header = fs.readFileSync(toolFile, "utf8").split("*/")[1];
    return header.replace("/*", "").trim();
};

// *** A CHANGE OF THE NETWORK OF THE COMPUTER: a page whose request Chrome dropped for it is loaded again once.
// WHY: when the network of the Mac changes (a Wi-Fi roam, a wake), Chrome drops every request still waiting for a
//      connection, those to the tool's own server on 127.0.0.1 too (net::ERR_NETWORK_CHANGED). A script of the HTML
//      that the parser had not reached is asked for again, but a picture, a fetch, a script added by code or the page
//      itself is not: the page was broken by the computer, not by its code; and a failed request in one load of
//      compare-pages made a real difference LIVE. Any other failed request (net::ERR_ABORTED, NETWORK BLOCKED) and a
//      404 stay as they are.

const NETWORK_CHANGE_ERRORS = ["net::ERR_NETWORK_CHANGED", "net::ERR_NETWORK_IO_SUSPENDED"];
const NETWORK_SETTLE_TIME = 2000; // ms before the second load. WHY: a roam sets the addresses again for about 2 s

const namedNetworkChange = function (text) {
    return NETWORK_CHANGE_ERRORS.find(function (name) { return String(text).includes(name); }) || "";
};

// The requests of the page that Chrome dropped because the network changed go into drops ({ url, reason }).
const watchNetworkDrops = function (page, drops) {
    page.on("requestfailed", function (request) {
        const reason = namedNetworkChange(request.failure() && request.failure().errorText);
        if (reason) drops.push({ url: request.url(), reason: reason });
    });
};

const describeNetworkDrops = function (drops) {
    const reasons = [...new Set(drops.map(function (drop) { return drop.reason; }))].join(", ");
    const count = (drops.length === 1) ? "1 request" : drops.length + " requests";
    return "NETWORK CHANGED: Chrome dropped " + count + " of the page (" + reasons + ": the network of this computer "
        + "changed while it ran), so it is loaded again";
};

// A run of a page, again once when Chrome dropped one of its requests because the network changed. A drop in the second
// run is not run again: its failed requests are its result, as any failed request.
//     const result = await chrome.runAgainOnNetworkChange(function (drops) {
//         ... chrome.watchNetworkDrops(page, drops) before page.goto() ...
//     }, function (text) { console.log(text); });
const runAgainOnNetworkChange = async function (runOnce, tellRunAgain) {
    const drops = [];
    let result = null;
    try {
        result = await runOnce(drops);
    } catch (error) {
        // WHY the message too: when the page itself is dropped, its goto() fails with the reason and no request is left
        const reason = namedNetworkChange(error.message);
        if (!reason && drops.length === 0) throw error;
        if (reason) drops.push({ url: "", reason: reason });
    }
    if (drops.length === 0) return result;
    tellRunAgain(describeNetworkDrops(drops));
    await sleep(NETWORK_SETTLE_TIME);
    return runOnce([]);
};

// *** THE RUNS OF THE TOOLS: a tool that opens Chrome says when another one runs at the same time.
// WHY: two browsers side by side change the timing (a test fails, a picture is taken in a motion, compare-pages finds
//      false differences), and the sessions of one folder run the tools at the same time.

const RUNS_FOLDER = path.join(os.tmpdir(), "basicjs-tool-runs"); // 4242.json while the run 4242 runs: { pid, tool, since }
const TOLD_PART = ".told-by-"; // 4242.told-by-4343.json: the run 4343 told the run 4242 that it runs too

const twoDigits = function (number) {
    return String(number).padStart(2, "0");
};

const isRunning = function (pid) {
    try {
        process.kill(pid, 0); // WHY 0: it only asks whether the process is there
        return true;
    } catch (error) {
        return error.code === "EPERM"; // it is there, but of another user
    }
};

const readJson = function (file) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
        return null; // it is gone, or it is being written
    }
};

const listRunFiles = function () {
    try {
        return fs.readdirSync(RUNS_FOLDER);
    } catch (error) {
        return [];
    }
};

// A run that lives now, from its file (null: it is gone). The files of a run that ended without end() (stopped with
// Ctrl + C) are deleted: its own file and the files that told it of others.
const readLivingRun = function (name) {
    const file = path.join(RUNS_FOLDER, name);
    const pid = Number(name.split(".")[0]);
    if (isRunning(pid)) return name.includes(TOLD_PART) ? null : readJson(file);
    fs.rmSync(file, { force: true });
    return null;
};

const findLivingRuns = function () {
    return listRunFiles().map(readLivingRun).filter(Boolean);
};

// A run of a tool, from its start to end(): it looks for the other runs (noteOthers: at the start, on the way and in
// end()) and tells them that it runs too, so a short run that started first knows of a later one at its end.
//     const run = chrome.startRun("screenshot");
//     try { ... run.noteOthers() before a page ... } finally { run.end(); }
//     if (run.hasOthers()) console.log(run.describeOthers());
const startRun = function (tool) {
    const now = new Date();
    const self = { pid: process.pid, tool: tool, since: twoDigits(now.getHours()) + ":" + twoDigits(now.getMinutes()) };
    const ownFile = path.join(RUNS_FOLDER, process.pid + ".json");
    const toldStart = process.pid + TOLD_PART;
    const others = new Map();
    fs.mkdirSync(RUNS_FOLDER, { recursive: true });
    fs.writeFileSync(ownFile, JSON.stringify(self));

    const tell = function (run) {
        fs.writeFileSync(path.join(RUNS_FOLDER, run.pid + TOLD_PART + process.pid + ".json"), JSON.stringify(self));
    };

    const noteOthers = function () {
        findLivingRuns().forEach(function (run) {
            if (run.pid === process.pid) return;
            others.set(run.pid, run);
            tell(run);
        });
        listRunFiles().filter(function (name) { return name.startsWith(toldStart); }).forEach(function (name) {
            const run = readJson(path.join(RUNS_FOLDER, name));
            if (run) others.set(run.pid, run);
        });
    };

    const end = function () {
        noteOthers();
        fs.rmSync(ownFile, { force: true });
        listRunFiles().filter(function (name) { return name.startsWith(toldStart); }).forEach(function (name) {
            fs.rmSync(path.join(RUNS_FOLDER, name), { force: true });
        });
    };

    const describeOthers = function () {
        const list = [...others.values()].map(function (run) {
            return run.tool + " (pid " + run.pid + ", since " + run.since + ")";
        }).join(", ");
        return "NOTE: another tool with Chrome runs in this time too: " + list + ". Two browsers side by side change "
            + "the timing: run again alone what failed or differs.";
    };

    noteOthers();
    return { noteOthers, end, describeOthers, hasOthers: function () { return others.size > 0; } };
};

module.exports = {
    ROOT, SAMPLES_FOLDER, OLD_PATH,
    runGit, readGitLines, isInCommit,
    listSamples, toPagePath, startServer, launchChrome, guardPage, sleep, waitUntilTrue, helpText, startRun,
    watchNetworkDrops, runAgainOnNetworkChange,
};
