/* Bismillah */

/*

Working Folders - the page of the picture tab

- pictures[0] is the newest. Left / down / space / the wheel down: an older one; right / up / the wheel up: a newer one.
- A key held down goes as fast as the pictures load and jumps over none.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

(function () {

    const PRELOADED_OLDER = 6;
    const PRELOADED_NEWER = 2;
    const WHEEL_STEP = 60; // px of the wheel for one picture: a trackpad sends many small moves
    const host = acquireVsCodeApi();

    let pictures = [];
    let index = 0;
    let isLoading = false;
    let isFullSize = false;
    let wheelMove = 0;
    const loadedImages = new Map(); // url -> its img, only the ones near the picture on the screen

    // *** VIEW

    const create = function (tagName, className, parent) {
        const elem = document.createElement(tagName);
        elem.className = className;
        parent.appendChild(elem);
        return elem;
    };

    const createButton = function (className, title, parent, onClick) {
        const button = create("button", className, parent);
        button.title = title;
        button.addEventListener("click", function () {
            button.blur(); // WHY: the space key would press it again
            onClick();
        });
        return button;
    };

    const bar = create("div", "bar", document.body);
    const btnOlder = createButton("older", "Older (left, down, space or the wheel)", bar, () => show(index + 1));
    const info = create("div", "info", bar);
    const nameText = create("span", "name", info);
    const placeText = create("span", "place", info);
    const btnCopy = createButton("copy", "Copy the path of this picture (C)", bar, () => copyPath());
    const btnNewest = createButton("newest", "The newest picture (Home)", bar, () => show(0));
    const btnNewer = createButton("newer", "Newer (right, up or the wheel)", bar, () => show(index - 1));
    const stage = create("div", "stage", document.body);
    btnCopy.textContent = "Copy Path";
    btnNewest.textContent = "Newest";

    // *** PICTURES

    const imageOf = function (picture) {
        if (!loadedImages.has(picture.url)) {
            const image = new Image();
            image.src = picture.url;
            loadedImages.set(picture.url, image);
        }
        return loadedImages.get(picture.url);
    };

    const loadNeighbours = function () {
        const near = pictures.slice(Math.max(0, index - PRELOADED_NEWER), index + PRELOADED_OLDER + 1);
        near.forEach(imageOf);
        const nearUrls = near.map((picture) => picture.url);
        Array.from(loadedImages.keys()).forEach(function (url) {
            if (!nearUrls.includes(url)) loadedImages.delete(url);
        });
    };

    const paintBar = function () {
        const picture = pictures[index];
        const time = new Date(picture.time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
        const olderCount = pictures.length - 1 - index;
        nameText.textContent = picture.name;
        placeText.textContent = [time, picture.folder].filter(Boolean).join("  ·  ");
        btnOlder.textContent = "‹ Older (" + olderCount + ")";
        btnNewer.textContent = "Newer (" + index + ") ›";
        btnOlder.disabled = olderCount === 0;
        btnNewer.disabled = index === 0;
        btnNewest.disabled = index === 0;
    };

    // The picture before stays on the screen until the new one can be drawn: no empty flash
    const show = async function (newIndex) {
        if (pictures.length === 0) return;
        index = Math.min(Math.max(newIndex, 0), pictures.length - 1);
        const picture = pictures[index];
        const image = imageOf(picture);
        paintBar();
        isLoading = true;
        let isBroken = false;
        try {
            await image.decode();
        } catch (error) {
            isBroken = image.naturalWidth === 0; // half written, or not a picture
        }
        if (pictures[index] !== picture) return; // the person went on
        isLoading = false;
        stage.replaceChildren(image);
        if (isBroken) stage.textContent = "This picture could not be read.";
        loadNeighbours();
    };

    // *** SIZE

    const setFullSize = function (isFull, event) {
        const image = stage.querySelector("img");
        const place = event && image ? image.getBoundingClientRect() : null;
        isFullSize = isFull;
        stage.classList.toggle("is-full-size", isFull);
        if (!isFull || !place) return;
        // The pressed point stays in the middle
        stage.scrollLeft = (event.clientX - place.left) / place.width * image.offsetWidth - stage.clientWidth / 2;
        stage.scrollTop = (event.clientY - place.top) / place.height * image.offsetHeight - stage.clientHeight / 2;
    };

    const copyPath = function () {
        if (pictures[index]) host.postMessage({ type: "copy", filePath: pictures[index].filePath });
    };

    // *** KEYS AND MOUSE

    const STEPS = { ArrowLeft: 1, ArrowDown: 1, " ": 1, ArrowRight: -1, ArrowUp: -1 };

    window.addEventListener("keydown", function (event) {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const isScrollKey = isFullSize && (event.key === "ArrowUp" || event.key === "ArrowDown");
        if (isScrollKey) return stage.scrollBy(0, event.key === "ArrowUp" ? -80 : 80);
        if (event.key === "Home") show(0);
        else if (event.key === "End") show(pictures.length - 1);
        else if (event.key === "Escape") setFullSize(false);
        else if (event.key === "c") copyPath();
        else if (!STEPS[event.key]) return;
        else if (!event.repeat || !isLoading) show(index + STEPS[event.key]);
        event.preventDefault();
    });

    stage.addEventListener("wheel", function (event) {
        if (isFullSize || event.ctrlKey) return;
        event.preventDefault();
        if (isLoading) return;
        const move = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : -event.deltaX;
        if (move * wheelMove < 0) wheelMove = 0; // the direction changed
        wheelMove += move;
        if (Math.abs(wheelMove) < WHEEL_STEP) return;
        show(index + Math.sign(wheelMove));
        wheelMove = 0;
    }, { passive: false });

    stage.addEventListener("click", function (event) {
        if (event.target.tagName === "IMG") setFullSize(!isFullSize, event);
    });

    // *** START

    window.addEventListener("message", function (event) {
        const message = event.data;
        if (message.type !== "pictures") return;
        const current = message.isFirst ? null : pictures[index];
        pictures = message.pictures;
        if (pictures.length === 0) {
            stage.textContent = "No pictures left in this folder.";
            return;
        }
        if (!current) return show(0);
        const sameIndex = pictures.findIndex((picture) => picture.filePath === current.filePath);
        show(sameIndex >= 0 ? sameIndex : index); // a deleted one: the next older one takes its place
    });

    host.postMessage({ type: "ready" });
    window.focus();
})();
