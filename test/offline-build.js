/* Bismillah */

/*
OFFLINE BUILD: does an app made installable by the build.js of the starter really open with no internet?

It makes a small project (the kit of _dist/starter/, the tools of _starter/tools/ as they are now), runs
"build.js --installable", publishes dist/ in a folder of a small host of its own and opens it in Chrome. Then it takes
the host off the net, publishes new versions, a broken one, and a host that sends index.html to another address.

    node test/offline-build.js            every scene (about half a minute)
    --keep                                leaves the project in the temporary folder and tells where

It needs _dist/starter/ (./_make-starter.sh), Chrome and puppeteer-core. Exit code: 0 all right, 1 a fault, 2 could not run.
*/

"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const chrome = require("./_chrome.js");
const { sleep } = chrome;

const REPOSITORY = path.join(__dirname, "..");
const STARTER = path.join(REPOSITORY, "_dist", "starter");
const APP_FOLDER = "/apps/garden/"; // the app is not at the root of its site
const HOST = "garden.localhost"; // WHY: the page starts no worker on 127.0.0.1; this name is this computer too, for Chrome
const MAX_WAIT = 15000; // ms
const QUIET_WAIT = 1200; // ms: for what must not happen
const TYPES = { ".html": "text/html", ".htm": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg" };

const results = [];
const check = function (name, isRight, info = "") {
    results.push(isRight);
    console.log((isRight ? "ok    " : "FAIL  ") + name + (isRight || info === "" ? "" : "  [" + info + "]"));
};

// *** THE PROJECT

const write = function (root, name, text) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
};

const APP_CODE = `"use strict";
const start = function () {
    page.color = "#20302B";
    window.lblVersion = Label({ left: 20, top: 20, text: "version one", textColor: "white" });
    window.txtNote = Input({ left: 20, top: 60, width: 200, height: 40 });
};
`;

const createProject = function (root) {
    fs.cpSync(STARTER, root, { recursive: true });
    fs.readdirSync(path.join(REPOSITORY, "_starter", "tools")).forEach(function (name) {
        fs.copyFileSync(path.join(REPOSITORY, "_starter", "tools", name), path.join(root, "_basic", "tools", name));
    });
    const html = fs.readFileSync(path.join(root, "index.htm"), "utf8").replace("My App", "Tom &amp; Ada garden planner");
    const inFolder = html.replace(/"_basic\//g, '"../_basic/').replace(/"app\//g, '"../app/');
    write(root, "index.htm", html);
    write(root, "docs/index.htm", inFolder);
    write(root, "docs/about.htm", inFolder);
    write(root, "app/app.js", APP_CODE);
    write(root, "assets/bell & drum (1).mp3", "0123456789");
    write(root, "assets/film.mp4", Buffer.alloc(6 * 1024 * 1024));
    write(root, "assets/board.jpg", "a sample photo");
    write(root, "assets/deep/drawing.psd", "x");
    write(root, "tests/flow.js", "x");
    write(root, ".env", "PASSWORD=1");
    write(root, ".well-known/security.txt", "Contact: x");
    write(root, "_headers", "/*");
    write(root, "vercel.json", "{}");
    write(root, ".distignore", "# only for making it\ntests/\n*.psd\nassets/board.jpg\nno-such-file\n");
};

const build = function (root, ...options) {
    const { stdout, stderr, status } = spawnSync(process.execPath, [path.join(root, "_basic", "tools", "build.js"), "--no-check", ...options], { encoding: "utf8" });
    if (status !== 0) throw new Error("build.js: " + stderr + stdout);
    return stdout + stderr;
};

const pngSize = (file) => fs.readFileSync(file).readUInt32BE(16);

const checkFiles = function (root, output) {
    const has = (name) => fs.existsSync(path.join(root, "dist", name));
    const read = (name) => fs.readFileSync(path.join(root, "dist", name), "utf8");
    const left = ["tests", "assets/board.jpg", "assets/deep/drawing.psd"].filter(has);
    check(".distignore: a name, a pattern and a path stay out of dist/", left.length === 0, left.join(", "));
    check(".distignore: a line that names nothing is told", output.includes("nothing is named no-such-file") && !output.includes("nothing is named tests"), output);
    const hidden = [".env", ".distignore", ".gitignore"].filter(has);
    check("Hidden files stay out of dist/, .well-known/ goes in", hidden.length === 0 && has(".well-known/security.txt"), hidden.join(", "));

    const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
    check("The manifest: the name and the colors of the page", manifest.name === "Tom & Ada garden planner" && manifest.short_name === "Tom & Ada" && manifest.background_color === "#20302B" && manifest.theme_color === "#20302B", JSON.stringify(manifest));
    const sizes = ["180", "192", "512", "maskable-512"].map((name) => pngSize(path.join(root, "assets/icons/icon-" + name + ".png")));
    check("The icons are drawn at their sizes", sizes.join() === "180,192,512,512", sizes.join());

    const worker = read("sw.js");
    const notKept = ["assets/film.mp4", "_headers", "vercel.json", ".well-known", "sw.js\""].filter((name) => worker.split("const PAGE")[0].includes('"' + name));
    check("sw.js names every file but the large one and those of the host", notKept.length === 0 && worker.includes('"docs/about.htm"') && output.includes("it needs the internet: assets/film.mp4"), notKept.join(", "));
    check("A page in a folder has the paths of its folder", read("docs/about.htm").includes('href="../manifest.webmanifest"') && read("docs/about.htm").includes('src="../basic/offline.js"'));
    check("The switch is not published", !read("manifest.webmanifest").includes("basicjs_offline"));
    const again = build(root);
    const versionOf = (text) => text.match(/version (\w{12})/)[1];
    check("The same files give the same version", versionOf(again) === versionOf(output), versionOf(output) + " / " + versionOf(again));
};

// *** THE HOST: a folder that is published, with the faults a scene asks for

const createHost = async function (folder) {
    const host = { folder: folder, isOnline: true, brokenFile: "", brokenStatus: 500, hasCleanAddresses: false, asked: [] };
    const server = http.createServer(function (request, response) {
        if (!host.isOnline) {
            request.socket.destroy();
            return;
        }
        const url = new URL(request.url, "http://" + HOST);
        const name = decodeURIComponent(url.pathname).replace(APP_FOLDER, "");
        host.asked.push(name);
        if (host.hasCleanAddresses && /(^|\/)index\.html$/.test(name)) {
            response.writeHead(308, { Location: "./" });
            response.end();
            return;
        }
        const isFolder = (name === "" || name.endsWith("/"));
        const file = [isFolder ? name + "index.html" : name, name + "index.htm"].map((item) => path.join(host.folder, item)).find((item) => fs.existsSync(item) && fs.statSync(item).isFile());
        const status = (name !== "" && name === host.brokenFile) ? host.brokenStatus : (file && !["_headers", "vercel.json"].includes(name)) ? 200 : 404;
        // WHY max-age: a host lets the browser keep its files for a while; a new version must not be made of those
        response.writeHead(status, { "Content-Type": TYPES[path.extname(file || "")] || "text/plain", "Cache-Control": "max-age=600" });
        response.end(status === 200 ? fs.readFileSync(file) : "");
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    host.address = "http://" + HOST + ":" + server.address().port + APP_FOLDER;
    host.localAddress = "http://127.0.0.1:" + server.address().port + APP_FOLDER;
    host.close = () => server.close();
    return host;
};

const publish = function (host, text) {
    const file = path.join(host.folder, "app/app.js");
    fs.writeFileSync(path.join(host.project, "app/app.js"), APP_CODE.replace("version one", text));
    build(host.project);
    fs.rmSync(host.folder, { recursive: true, force: true });
    fs.cpSync(path.join(host.project, "dist"), host.folder, { recursive: true });
    return file;
};

// *** IN CHROME

const waitFor = async function (test) {
    const endTime = Date.now() + MAX_WAIT;
    while (Date.now() < endTime) {
        if (await test().catch(() => false)) return true; // (a page that loads again gives an error in the middle)
        await sleep(100);
    }
    return false;
};

const textOf = (page) => page.evaluate(() => window.lblVersion ? window.lblVersion.text : "").catch(() => "");
const isText = (page, text) => waitFor(async () => (await textOf(page)) === text);
const cachesOf = (page) => page.evaluate(() => caches.keys());
const isControlled = (page) => waitFor(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)));
const comeBack = (page) => page.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); });
const open = (page, address) => page.goto(address, { waitUntil: "load", timeout: MAX_WAIT }).then(() => true, () => false);

const openFirst = async function (browser, host) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await open(page, host.address);
    if (!await isControlled(page)) throw new Error("The worker did not start: " + host.address);
    return page;
};

const checkOffline = async function (browser, host) {
    const page = await openFirst(browser, host);
    const session = await page.createCDPSession();
    const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
    // (a private window, as every context here, can install nothing: that is not a fault of the app)
    const faults = installabilityErrors.map((error) => error.errorId).filter((id) => id !== "in-incognito");
    check("Chrome finds the app installable", faults.length === 0, faults.join(", "));

    host.isOnline = false;
    check("With no internet the app opens", await open(page, host.address) && await isText(page, "version one"));
    check("... with an address that has a query", await open(page, host.address + "?from=home") && await isText(page, "version one"));
    check("... the page of a folder, and a page in it", await open(page, host.address + "docs/") && await isText(page, "version one") && await open(page, host.address + "docs/about.htm") && await isText(page, "version one"));
    check("... an address it does not know: the first page", await open(page, host.address + "no-such-page") && await isText(page, "version one"));
    await open(page, host.address);
    const read = await page.evaluate(async function () {
        const answerOf = (address, headers) => fetch(address, { headers }).then(async (answer) => [answer.status, await answer.text(), answer.headers.get("Content-Range")].join(" "), () => "no answer");
        return {
            part: await answerOf("assets/bell%20&%20drum%20(1).mp3", { Range: "bytes=2-4" }),
            end: await answerOf("assets/" + encodeURIComponent("bell & drum (1).mp3"), { Range: "bytes=-3" }),
            whole: await answerOf("assets/bell & drum (1).mp3"),
            service: await answerOf("api/orders"),
        };
    });
    check("... a part of a sound (Safari asks so), its whole, a name with signs", read.part === "206 234 bytes 2-4/10" && read.end === "206 789 bytes 7-9/10" && read.whole === "200 0123456789 ", JSON.stringify(read));
    check("... a service of the app gets no file as its answer", read.service === "no answer", read.service);
    host.isOnline = true;
    await page.browserContext().close();
};

const checkNewVersion = async function (browser, host) {
    const page = await openFirst(browser, host);
    await page.evaluate(() => { localStorage.setItem("note", "kept"); return caches.open("another app"); });

    publish(host, "version two");
    await open(page, host.address);
    check("A new version comes by itself at the next open", await isText(page, "version two"), await textOf(page));
    const names = await cachesOf(page);
    check("... the old files are gone, another app and what was saved stay", names.length === 2 && names.includes("another app") && await page.evaluate(() => localStorage.getItem("note")) === "kept", names.join(" | "));

    // Touched, nothing typed: not under the finger, but when the app comes back to the screen
    publish(host, "version three");
    await page.mouse.click(300, 300);
    await comeBack(page);
    await waitFor(async () => (await cachesOf(page)).some((name) => !names.includes(name)) && (await cachesOf(page)).length === 2);
    await sleep(QUIET_WAIT);
    check("In use: the page does not load again under the finger", await textOf(page) === "version two", await textOf(page));
    await comeBack(page);
    check("... it does when the app comes back to the screen", await isText(page, "version three"), await textOf(page));

    // Something is typed: it stays
    publish(host, "version four");
    await page.evaluate(() => window.txtNote.elem.querySelector("input")?.focus() || window.txtNote.elem.focus());
    await page.keyboard.type("my long text");
    const before = await cachesOf(page);
    await comeBack(page);
    await waitFor(async () => (await cachesOf(page)).some((name) => !before.includes(name)));
    await sleep(QUIET_WAIT);
    await comeBack(page);
    await sleep(QUIET_WAIT);
    check("What is typed is not lost to a new version", await textOf(page) === "version three" && await page.evaluate(() => window.txtNote.text) === "my long text", await textOf(page));
    await open(page, host.address);
    check("... the next open has it", await isText(page, "version four"), await textOf(page));

    // The app chooses the moment
    await page.evaluate(() => { window.addEventListener("newversion", (event) => { event.preventDefault(); window.isTold = true; }); });
    publish(host, "version five");
    await comeBack(page);
    const isTold = await waitFor(() => page.evaluate(() => window.isTold === true));
    await comeBack(page);
    await sleep(QUIET_WAIT);
    check("An app that takes \"newversion\" is told and is not loaded again", isTold && await textOf(page) === "version four", isTold + " " + await textOf(page));
    await page.browserContext().close();
};

const checkBrokenVersion = async function (browser, host) {
    const page = await openFirst(browser, host);
    publish(host, "version broken");
    host.brokenFile = "comp/components.min.js";
    // 500: a host in trouble. 404: sw.js is up before the other files (a folder sent file by file), or one was forgotten
    for (const status of [500, 404]) {
        host.brokenStatus = status;
        host.asked = [];
        await open(page, host.address);
        if (!await waitFor(async () => host.asked.includes(host.brokenFile))) throw new Error("The new worker did not ask for its files.");
        await sleep(QUIET_WAIT * 2);
        const names = await cachesOf(page);
        host.isOnline = false;
        check("A new version with a file that can not be fetched (" + status + "): the old one stays, whole", await open(page, host.address) && await isText(page, "version one") && names.length === 1, await textOf(page) + " | " + names.join(" | "));
        host.isOnline = true;
    }
    host.brokenFile = "";
    await open(page, host.address);
    check("... and the next open gets it", await isText(page, "version broken"), await textOf(page));

    // The switch is off: the worker takes itself away
    const manifestFile = path.join(host.project, "manifest.webmanifest");
    fs.writeFileSync(manifestFile, fs.readFileSync(manifestFile, "utf8").replace('"basicjs_offline": true', '"basicjs_offline": false'));
    publish(host, "version online");
    await open(page, host.address);
    const isGone = await waitFor(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length === 0 && (await caches.keys()).length === 0));
    await page.setCacheEnabled(false); // WHY: without a worker the browser keeps the files of the host again (max-age)
    await open(page, host.address);
    check("\"basicjs_offline\": false: the worker and its files leave the phone", isGone && await isText(page, "version online"), isGone + " " + await textOf(page));
    await page.browserContext().close();
};

// A page of the app in a frame of another one: what is typed there, and a dialog that is open there
const checkFrame = async function (browser, host) {
    const page = await openFirst(browser, host);
    await page.evaluate(function () {
        const elem = document.createElement("iframe");
        elem.src = "docs/about.htm";
        elem.style.cssText = "position:fixed;left:0;top:200px;width:300px;height:200px";
        document.body.append(elem);
    });
    await waitFor(async () => page.frames().length === 2 && await page.frames()[1].evaluate(() => Boolean(window.lblVersion)));
    const frame = page.frames()[1];
    await frame.evaluate(() => window.txtNote.elem.querySelector("input")?.focus() || window.txtNote.elem.focus());
    await page.keyboard.type("in the frame");
    const before = await cachesOf(page);
    publish(host, "version two");
    await comeBack(page);
    await waitFor(async () => (await cachesOf(page)).some((name) => !before.includes(name)));
    await sleep(QUIET_WAIT);
    await comeBack(page);
    await sleep(QUIET_WAIT);
    const typed = await frame.evaluate(() => window.txtNote.text).catch(() => "(gone)");
    check("What is typed in a frame of the app is not lost either", typed === "in the frame" && await textOf(page) === "version one", typed);
    await page.browserContext().close();
};

const checkOtherHosts = async function (browser, host) {
    host.hasCleanAddresses = true;
    const page = await openFirst(browser, host);
    host.isOnline = false;
    check("A host that sends index.html to ./ : opens with no internet too", await open(page, host.address) && await isText(page, "version one"));
    host.isOnline = true;
    const context = await browser.createBrowserContext();
    const localPage = await context.newPage();
    await open(localPage, host.localAddress);
    await sleep(QUIET_WAIT);
    const count = await localPage.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
    check("On 127.0.0.1 (serve.js) no worker starts", count === 0 && await isText(localPage, "version one"), String(count));
    await context.close();
    await page.browserContext().close();
};

const main = async function () {
    if (process.argv.includes("--help") || process.argv.includes("-h")) {
        console.log(chrome.helpText(__filename));
        return 0;
    }
    if (!fs.existsSync(path.join(STARTER, "_basic", "min"))) throw new Error("There is no _dist/starter/: run ./_make-starter.sh first.");
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "offline-build-"));
    const project = path.join(folder, "project");
    const run = chrome.startRun("offline-build");
    let browser = null;
    const hosts = [];
    try {
        createProject(project);
        checkFiles(project, build(project, "--installable"));
        browser = await chrome.launchChrome();
        // Each scene has a project and a host of its own, so they run side by side
        const scenes = [checkOffline, checkNewVersion, checkBrokenVersion, checkFrame, checkOtherHosts];
        await Promise.all(scenes.map(async function (scene, index) {
            const own = path.join(folder, "scene-" + index);
            fs.cpSync(project, path.join(own, "project"), { recursive: true });
            fs.cpSync(path.join(project, "dist"), path.join(own, "site"), { recursive: true });
            const host = await createHost(path.join(own, "site"));
            host.project = path.join(own, "project");
            hosts.push(host);
            await scene(browser, host).catch((error) => check(scene.name, false, error.message));
        }));
    } finally {
        if (browser) await browser.close();
        hosts.forEach((host) => host.close());
        run.end();
        if (process.argv.includes("--keep")) console.log("The project: " + folder);
        else fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
    }
    const faults = results.filter((isRight) => !isRight).length;
    console.log("\n" + (results.length - faults) + "/" + results.length + " right" + (faults ? ", " + faults + " FAILED" : " - ALL PASS"));
    return faults ? 1 : 0;
};

main().then(function (exitCode) {
    process.exit(exitCode);
}).catch(function (error) {
    console.error(error.message);
    process.exit(2);
});
