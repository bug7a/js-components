/* Bismillah */

/*

CropFrame - v27.01

UI COMPONENT
- The frame that chooses a part of a picture: put it over the picture, with its place and its size. What is outside of the
  frame is darker.
- The value is in parts of the picture (0 - 1), so it stays the same at every size of the page: { left, top, width, height }.
  getRectOf(width, height) gives it in whole px of a picture of that size.
- The mouse or a finger: a corner or a side changes the size, inside the frame moves it. A drag outside of the frame draws a
  new one; so does a drag in a frame that is as large as the picture (it has no room to move).
- ratio: width / height of the frame on the screen. Ex: 16 / 9, or the ratio of the picture itself. 0: free. setRatio()
  makes the frame from the one the person made last, so trying one ratio after another does not make it smaller.
- Keyboard (one stop of the Tab key): the arrows move the frame, with Shift they change its size (the right and the lower
  side). Escape while it is dragged: the frame is as it was.
- The picture below is the page's own (an Icon, a canvas): the component only draws over it. Its marks and the ring of the
  keyboard stand up to 8 px out of the picture: the box that holds it must not cut them (clipContent: 0), or leaves that
  room around the picture.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (CropFrame.styles). The lines
  are white in all of them: they stand over a picture, not over the page.

USAGE:
const picture = Icon({ left: 20, top: 20, width: 600, height: 400 });
picture.load("photo.jpg");
const frame = CropFrame({ left: 20, top: 20, width: 600, height: 400, onChange: function (self) { println(self.value.width); } });
frame.setRatio(1);                                                  // a square
frame.setRatio(0);                                                  // free
frame.setValue({ left: 0.1, top: 0.1, width: 0.5, height: 0.5 });
frame.setValue({ left: 0, top: 0, width: 1, height: 1 });           // the whole picture
const part = frame.getRectOf(picture.elem.naturalWidth, picture.elem.naturalHeight); // { left, top, width, height } in px
context.drawImage(picture.elem, part.left, part.top, part.width, part.height, 0, 0, part.width, part.height);

Started Date: January 2027
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2027 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const CropFrameDefaults = {
    key: "0", // Your name for this object: read it in a callback (self.key)
    width: 300, // The size of the picture below
    height: 200,
    value: { left: 0, top: 0, width: 1, height: 1 }, // The frame in parts of the picture (0 - 1). setValue()
    ratio: 0, // width / height of the frame. 0: free. setRatio()
    minFrameSize: 24, // px: the person makes no side shorter than this
    keyStep: 4, // px: an arrow key
    showGrid: 1, // The lines of the thirds while the frame is dragged
    enabled: 1,
    ariaLabel: "Crop frame",
    onChangeStart: function (self) { }, // A drag starts (a key is a short drag)
    onChange: function (self) { }, // self.value changed. (Not at create time, not with silent: 1)
    onChangeEnd: function (self) { }, // The drag ends
    styleName: "light", // "light", "dark", "minimal", "minimalDark" or a name added to CropFrame.styles
    style: { // Light style package (default)
        shade: { color: Black(0.5) }, // over what is left out
        frame: { border: 1, borderColor: "white", shadow: "0 0 0 1px " + Black(0.3) }, // WHY the shadow: white lines over a white picture
        handle: { length: 20, thickness: 3, color: "white", shadow: "0 0 2px " + Black(0.6) },
        grid: { color: White(0.55), shadow: "0 0 1px " + Black(0.5) },
        focus: { ringColor: "#3F8D94", edgeColor: "white" }, // edgeColor: a thin line at both sides of the ring
    },
};

const CropFrame = function (params = {}) {

    // Merge style package: params.style > CropFrame.styles[styleName] > CropFrameDefaults.style (light)
    basic.applyStylePackage(params, CropFrame.styles, CropFrameDefaults);

    // Merge params:
    mergeIntoIfMissing(params, CropFrameDefaults);

    // BOX: Component container
    const box = startObject(params);

    // *** PRIVATE VARIABLES:
    const _s = box.style;
    const WHOLE = 0.999; // From this part on the frame is as large as the picture
    const DRAW_FROM = 6; // px: a press outside of the frame that moves less than this is a click
    const SHADE_SPREAD = 20000; // px: the shade is the shadow of the frame, cut at the edges of the picture
    const SAME_VALUE = 0.000001;
    const THIRDS = [100 / 3, 200 / 3]; // %
    // WHY larger for a finger: it hides what it presses
    const REACH = window.matchMedia("(pointer: coarse)").matches ? 22 : 14; // px a handle can be held at both sides of its line
    const SHORT_SIDE = 5; // A side shorter than this many marks shows only its corners
    const RING_SPACE = _s.handle.thickness + 4; // px: from the line of the frame to the outer edge of the ring
    // The handles: the side of the frame they move (-1: left / top, 1: right / bottom, 0: none) and the look of the mouse
    const HANDLES = [
        { x: 0, y: -1, cursor: "ns-resize" }, { x: 0, y: 1, cursor: "ns-resize" },
        { x: -1, y: 0, cursor: "ew-resize" }, { x: 1, y: 0, cursor: "ew-resize" },
        { x: -1, y: -1, cursor: "nwse-resize" }, { x: 1, y: 1, cursor: "nwse-resize" },
        { x: 1, y: -1, cursor: "nesw-resize" }, { x: -1, y: 1, cursor: "nesw-resize" },
    ];
    const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    let personValue = null; // The frame the person (or the page) made last: a ratio is taken from it
    let isRatioWaiting = 0; // The box had no size yet
    let drag = null; // { pointerId, work(point): the value for a point, cursor, from: the value before it }

    // *** PUBLIC VARIABLES:
    // NOTE: Default values are also public variables. (box.value, box.ratio, box.minFrameSize...)
    box.ratio = Math.max(0, Number(box.ratio) || 0);

    // *** PRIVATE FUNCTIONS:

    const boxWidth = function () { return box.elem.clientWidth; };
    const boxHeight = function () { return box.elem.clientHeight; };

    // A value whose frame is inside the picture
    const insidePicture = function (value) {
        const width = basic.clamp(Number(value.width) || 0, 0, 1);
        const height = basic.clamp(Number(value.height) || 0, 0, 1);
        return {
            left: basic.clamp(Number(value.left) || 0, 0, 1 - width),
            top: basic.clamp(Number(value.top) || 0, 0, 1 - height),
            width: width,
            height: height,
        };
    };

    const isSameValue = function (first, second) {
        return ["left", "top", "width", "height"].every(function (side) {
            return Math.abs(first[side] - second[side]) < SAME_VALUE;
        });
    };

    const isWhole = function () {
        return (box.value.width >= WHOLE && box.value.height >= WHOLE);
    };

    // The frame in px of the box: { left, top, right, bottom }
    const edgesOf = function (value) {
        return {
            left: value.left * boxWidth(),
            top: value.top * boxHeight(),
            right: (value.left + value.width) * boxWidth(),
            bottom: (value.top + value.height) * boxHeight(),
        };
    };

    const valueOfEdges = function (edges) {
        return insidePicture({
            left: edges.left / boxWidth(),
            top: edges.top / boxHeight(),
            width: (edges.right - edges.left) / boxWidth(),
            height: (edges.bottom - edges.top) / boxHeight(),
        });
    };

    // The point of an event in the box. WHY the scale: on a page fitted with page.fit() a screen px is not a px of the box.
    const pointInBox = function (event) {
        const rect = box.elem.getBoundingClientRect();
        const scale = (box.elem.offsetWidth > 0) ? rect.width / box.elem.offsetWidth : 1;
        return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
    };

    // A frame with the ratio: the same middle and as much of the picture as before, as far as the picture goes
    const withRatio = function (value) {
        const edges = edgesOf(value);
        const area = (edges.right - edges.left) * (edges.bottom - edges.top);
        const width = Math.min(Math.sqrt(area * box.ratio), boxWidth(), boxHeight() * box.ratio);
        const height = width / box.ratio;
        const left = (edges.left + edges.right - width) / 2;
        const top = (edges.top + edges.bottom - height) / 2;
        return valueOfEdges({ left: left, top: top, right: left + width, bottom: top + height });
    };

    // *** THE WORK OF A DRAG: each gives the value for a point

    // The frame between a corner that stays (anchor) and the point. to: the direction it grows in
    const frameBetween = function (anchor, point, to) {
        const roomX = (to.x > 0) ? boxWidth() - anchor.x : anchor.x;
        const roomY = (to.y > 0) ? boxHeight() - anchor.y : anchor.y;
        let width = Math.min(Math.max((point.x - anchor.x) * to.x, box.minFrameSize), roomX);
        let height = Math.min(Math.max((point.y - anchor.y) * to.y, box.minFrameSize), roomY);
        if (box.ratio > 0) {
            width = Math.min(Math.max(width, height * box.ratio), roomX, roomY * box.ratio);
            height = width / box.ratio;
        }
        return valueOfEdges({
            left: (to.x > 0) ? anchor.x : anchor.x - width,
            top: (to.y > 0) ? anchor.y : anchor.y - height,
            right: (to.x > 0) ? anchor.x + width : anchor.x,
            bottom: (to.y > 0) ? anchor.y + height : anchor.y,
        });
    };

    // A side with a ratio: the other two sides come closer or go away by the same amount.
    // (along: the axis the side moves on; across: the other one)
    const sideWithRatio = function (edges, point, to) {
        const isUpright = (to.x !== 0);
        const names = isUpright ? ["left", "right", "top", "bottom"] : ["top", "bottom", "left", "right"];
        const [start, end, acrossStart, acrossEnd] = names;
        const sizes = isUpright ? { along: boxWidth(), across: boxHeight() } : { along: boxHeight(), across: boxWidth() };
        const sideRatio = isUpright ? box.ratio : 1 / box.ratio; // along / across
        const direction = isUpright ? to.x : to.y;
        const still = (direction > 0) ? edges[start] : edges[end];
        const middle = (edges[acrossStart] + edges[acrossEnd]) / 2;
        const room = (direction > 0) ? sizes.along - still : still;
        const roomAcross = 2 * Math.min(middle, sizes.across - middle);
        const wanted = ((isUpright ? point.x : point.y) - still) * direction;
        const along = Math.min(Math.max(wanted, box.minFrameSize), room, roomAcross * sideRatio);
        const across = along / sideRatio;
        return valueOfEdges({
            [start]: (direction > 0) ? still : still - along,
            [end]: (direction > 0) ? still + along : still,
            [acrossStart]: middle - across / 2,
            [acrossEnd]: middle + across / 2,
        });
    };

    const sideFree = function (edges, point, to) {
        const moved = Object.assign({}, edges);
        if (to.x < 0) moved.left = basic.clamp(point.x, 0, Math.max(0, edges.right - box.minFrameSize));
        if (to.x > 0) moved.right = basic.clamp(point.x, Math.min(boxWidth(), edges.left + box.minFrameSize), boxWidth());
        if (to.y < 0) moved.top = basic.clamp(point.y, 0, Math.max(0, edges.bottom - box.minFrameSize));
        if (to.y > 0) moved.bottom = basic.clamp(point.y, Math.min(boxHeight(), edges.top + box.minFrameSize), boxHeight());
        return valueOfEdges(moved);
    };

    // WHY the grab: the frame does not jump to the mouse when a handle is held beside its line
    const resizeWork = function (to, start) {
        const edges = edgesOf(box.value);
        const held = { x: (to.x < 0) ? edges.left : edges.right, y: (to.y < 0) ? edges.top : edges.bottom };
        const grab = { x: start.x - held.x, y: start.y - held.y };
        return function (pointer) {
            const point = { x: pointer.x - grab.x, y: pointer.y - grab.y };
            if (to.x !== 0 && to.y !== 0) {
                const anchor = { x: (to.x > 0) ? edges.left : edges.right, y: (to.y > 0) ? edges.top : edges.bottom };
                return frameBetween(anchor, point, to);
            }
            return (box.ratio > 0) ? sideWithRatio(edges, point, to) : sideFree(edges, point, to);
        };
    };

    const moveWork = function (start) {
        const from = box.value;
        return function (point) {
            return insidePicture(Object.assign({}, from, {
                left: from.left + (point.x - start.x) / boxWidth(),
                top: from.top + (point.y - start.y) / boxHeight(),
            }));
        };
    };

    const drawWork = function (start) {
        const from = box.value;
        const anchor = { x: basic.clamp(start.x, 0, boxWidth()), y: basic.clamp(start.y, 0, boxHeight()) };
        let hasBegun = false;
        return function (point) {
            hasBegun = hasBegun || Math.hypot(point.x - start.x, point.y - start.y) >= DRAW_FROM;
            if (!hasBegun) return from;
            return frameBetween(anchor, point, { x: (point.x < anchor.x) ? -1 : 1, y: (point.y < anchor.y) ? -1 : 1 });
        };
    };

    // *** DRAWING:

    // BOX: A handle (the part that is held) with its mark on the line of the frame
    const createHandle = function (to) {
        const handle = startBox({ left: 0, top: 0, width: REACH, height: REACH, color: "transparent", clickable: 1, cursor: to.cursor, clipContent: 0 });
            handle.to = to;
            handle.isCorner = (to.x !== 0 && to.y !== 0);
            handle.mark = createMark(handle);
        endBox();
        return handle;
    };

    // BOX: The mark: an angle at a corner, a short line at the middle of a side. Its outer edge stands just out of the frame
    const createMark = function (handle) {
        const look = _s.handle;
        const line = look.thickness + "px solid " + look.color;
        const mark = Box({ left: 0, top: 0, color: "transparent", css: { boxSizing: "border-box", filter: "drop-shadow(" + look.shadow + ")" } });
        mark.css = Object.assign(
            markPlace(handle.to.x, "left", "right", handle.isCorner || handle.to.x === 0 ? look.length : look.thickness, "width"),
            markPlace(handle.to.y, "top", "bottom", handle.isCorner || handle.to.y === 0 ? look.length : look.thickness, "height")
        );
        if (handle.to.x < 0) mark.css.borderLeft = line;
        if (handle.to.x > 0) mark.css.borderRight = line;
        if (handle.to.y < 0) mark.css.borderTop = line;
        if (handle.to.y > 0) mark.css.borderBottom = line;
        return mark;
    };

    // One axis of a mark: at the outer side of the line, or in the middle (side: 0)
    const markPlace = function (side, startName, endName, size, sizeName) {
        const outside = REACH - _s.handle.thickness + "px";
        const place = { [startName]: "auto", [endName]: "auto", [sizeName]: size + "px" };
        if (side < 0) place[startName] = outside;
        if (side > 0) place[endName] = outside;
        if (side === 0) place[startName] = "calc(50% - " + size / 2 + "px)";
        return place;
    };

    // LAYOUT: the frame, and the handles that fit on it
    const placeFrame = function () {
        const look = _s.handle;
        const percent = function (part) { return part * 100 + "%"; };
        const place = { left: percent(box.value.left), top: percent(box.value.top), width: percent(box.value.width), height: percent(box.value.height) };
        box.hole.props(place);
        box.frame.props(place);
        const frameWidth = box.value.width * boxWidth();
        const frameHeight = box.value.height * boxHeight();
        // WHY a quarter: in a small frame the middle stays free to move it
        const inX = Math.min(REACH, frameWidth / 4);
        const inY = Math.min(REACH, frameHeight / 4);
        box.handles.forEach(function (handle) {
            handle.css = Object.assign(handlePlace(handle.to.x, "left", "width", inX), handlePlace(handle.to.y, "top", "height", inY));
            if (handle.isCorner) {
                // (the marks of two corners do not meet)
                handle.mark.css = { width: Math.min(look.length, frameWidth / 2) + "px", height: Math.min(look.length, frameHeight / 2) + "px" };
                return;
            }
            const along = (handle.to.x === 0) ? frameWidth : frameHeight;
            handle.mark.visible = (along >= look.length * SHORT_SIDE) ? 1 : 0;
        });
    };

    // One axis of the part of a handle that is held: over the line, as far as inside into the frame and REACH out of it, or
    // (side: 0) between the two corners
    const handlePlace = function (side, startName, sizeName, inside) {
        if (side === 0) return { [startName]: inside + "px", [sizeName]: "calc(100% - " + inside * 2 + "px)" };
        const start = (side < 0) ? -REACH + "px" : "calc(100% - " + inside + "px)";
        return { [startName]: start, [sizeName]: REACH + inside + "px" };
    };

    // PAINT: what the mouse can do with the frame now
    const paintState = function () {
        const isOn = (box.enabled == 1);
        const restCursor = isOn ? "crosshair" : "default";
        box.clickable = isOn ? 1 : 0;
        box.cursor = drag ? drag.cursor : restCursor; // WHY: the box has the pointer while it is dragged
        box.frame.clickable = isOn ? 1 : 0;
        box.frame.cursor = (isOn && !isWhole()) ? "move" : restCursor;
        box.tabIndex = isOn ? 0 : -1;
        box.aria = { disabled: isOn ? "false" : "true" };
        box.handles.forEach(function (handle) { handle.visible = isOn ? 1 : 0; });
        box.grid.visible = (drag && box.showGrid == 1) ? 1 : 0;
    };

    // Every change of the frame goes through here. Returns true when it changed
    const changeValue = function (value, silent = 0) {
        if (isSameValue(value, box.value)) return false;
        box.value = value;
        placeFrame();
        paintState();
        if (!silent) box.onChange(box);
        return true;
    };

    // *** THE MOUSE, A FINGER, THE KEYBOARD:

    // What a press at this point begins, and the look of the mouse meanwhile
    const dragFrom = function (event) {
        const point = pointInBox(event);
        const handle = box.handles.find(function (handle) { return handle.elem.contains(event.target); });
        if (handle) return { work: resizeWork(handle.to, point), cursor: handle.to.cursor };
        const isInFrame = box.frame.elem.contains(event.target);
        if (isInFrame && !isWhole()) return { work: moveWork(point), cursor: "move" };
        return { work: drawWork(point), cursor: "crosshair" };
    };

    const onPointerDown = function (self, event) {
        if (box.enabled != 1 || event.button !== 0 || drag || boxWidth() <= 0) return;
        drag = Object.assign({ pointerId: event.pointerId, from: box.value }, dragFrom(event));
        try {
            box.elem.setPointerCapture(event.pointerId); // WHY try: a pointer that has just ended makes the browser throw
        } catch (error) { }
        paintState();
        box.onChangeStart(box);
    };

    const onPointerMove = function (self, event) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        changeValue(drag.work(pointInBox(event)));
    };

    const endDrag = function () {
        if (!drag) return;
        personValue = box.value;
        drag = null;
        paintState();
        box.onChangeEnd(box);
    };

    // (another finger that is lifted does not end it)
    const onPointerEnd = function (self, event) {
        if (drag && event.pointerId === drag.pointerId) endDrag();
    };

    const cancelDrag = function () {
        changeValue(drag.from);
        endDrag();
    };

    // Shift with an arrow: the corner at the right bottom moves
    const resizeByKey = function (move) {
        const edges = edgesOf(box.value);
        const point = { x: edges.right + move[0] * box.keyStep, y: edges.bottom + move[1] * box.keyStep };
        if (box.ratio == 0) return sideFree(edges, point, { x: 1, y: 1 });
        // (with a ratio one side takes the other with it)
        const grow = (move[0] + move[1]) * box.keyStep;
        const width = edges.right - edges.left + grow;
        return frameBetween({ x: edges.left, y: edges.top }, { x: edges.left + width, y: edges.top }, { x: 1, y: 1 });
    };

    const moveByKey = function (move) {
        return insidePicture(Object.assign({}, box.value, {
            left: box.value.left + move[0] * box.keyStep / boxWidth(),
            top: box.value.top + move[1] * box.keyStep / boxHeight(),
        }));
    };

    const onKeyDown = function (self, event) {
        if (drag && event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation(); // WHY: it ends the drag only, not the page or the Dialog around it
            cancelDrag();
            return;
        }
        const move = MOVES[event.key];
        if (!move || drag || box.enabled != 1 || boxWidth() <= 0 || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        box.onChangeStart(box);
        changeValue(event.shiftKey ? resizeByKey(move) : moveByKey(move));
        personValue = box.value;
        box.onChangeEnd(box);
    };

    const onBoxResize = function () {
        if (isRatioWaiting && boxWidth() > 0 && boxHeight() > 0) applyRatio(1);
        placeFrame();
    };

    const applyRatio = function (silent) {
        isRatioWaiting = (box.ratio > 0 && !(boxWidth() > 0 && boxHeight() > 0)) ? 1 : 0;
        if (box.ratio > 0 && !isRatioWaiting) changeValue(withRatio(personValue), silent);
    };

    // *** PUBLIC FUNCTIONS:

    // value: { left, top, width, height } in parts of the picture. With a ratio the frame keeps its middle and takes the ratio.
    box.setValue = function (value, silent = 0) {
        const wanted = insidePicture(Object.assign({}, box.value, value));
        if (isSameValue(wanted, box.value)) return;
        personValue = wanted;
        const hasRatio = (box.ratio > 0 && boxWidth() > 0 && boxHeight() > 0);
        changeValue(hasRatio ? withRatio(wanted) : wanted, silent);
        if (box.ratio > 0 && !hasRatio) isRatioWaiting = 1;
    };
    // USAGE: get: frame.value.width, set: frame.setValue({ left: 0, top: 0, width: 1, height: 1 })

    // ratio: width / height. 0: free (the frame stays as it is)
    box.setRatio = function (ratio, silent = 0) {
        box.ratio = Math.max(0, Number(ratio) || 0);
        applyRatio(silent);
    };
    // USAGE: frame.setRatio(4 / 3)

    // The frame in whole px of a picture of this size, at least 1 px
    box.getRectOf = function (width, height) {
        const left = Math.min(Math.round(box.value.left * width), width - 1);
        const top = Math.min(Math.round(box.value.top * height), height - 1);
        return {
            left: left,
            top: top,
            width: basic.clamp(Math.round(box.value.width * width), 1, width - left),
            height: basic.clamp(Math.round(box.value.height * height), 1, height - top),
        };
    };
    // USAGE: const part = frame.getRectOf(4000, 3000); // { left, top, width, height }

    box.setShowGrid = function (value) {
        box.showGrid = basic.isOn(value) ? 1 : 0;
        paintState();
    };

    box.setEnabled = function (value) {
        box.enabled = basic.isOn(value) ? 1 : 0;
        if (drag && box.enabled != 1) cancelDrag();
        paintState();
    };
    // USAGE: get: frame.enabled, set: frame.setEnabled(0)

    // *** OBJECT VIEW:
    box.clipContent = 0;
    box.css.touchAction = "none"; // WHY: a finger on the picture draws and moves the frame, it does not scroll the page
    // WHY the focus is on the whole box: a press anywhere on the picture gives it, and the browser knows it was the mouse
    box.role = "group";
    box.aria = { label: box.ariaLabel };
    box.elem.classList.add("crop-frame");
    box.elem.style.setProperty("--crop-frame-ring", _s.focus.ringColor);
    box.elem.style.setProperty("--crop-frame-ring-edge", _s.focus.edgeColor);

    // BOX: The shade. It is cut at the edges of the picture.
    box.shade = startBox(0, 0, "100%", "100%", { color: "transparent", clipContent: 1 });

        // BOX: The part that is kept; its shadow is the shade around it
        box.hole = Box({ color: "transparent", boxShadow: "0 0 0 " + SHADE_SPREAD + "px " + _s.shade.color });

    endBox();

    // BOX: The frame
    box.frame = startBox({
        color: "transparent",
        border: _s.frame.border,
        borderColor: _s.frame.borderColor,
        boxShadow: _s.frame.shadow,
        clipContent: 0,
    });

        // BOX: The ring of the keyboard, around the marks too (CropFrame.addCss)
        box.ring = Box({ left: 0, top: 0, color: "transparent" });
        box.ring.css = { left: -RING_SPACE + "px", top: -RING_SPACE + "px", right: -RING_SPACE + "px", bottom: -RING_SPACE + "px", width: "auto", height: "auto" };
        box.ring.elem.classList.add("crop-frame-ring");

        // BOX: The lines of the thirds
        box.grid = startBox(0, 0, "100%", "100%", { color: "transparent", visible: 0 });
            THIRDS.forEach(function (place) {
                Box({ left: place + "%", top: 0, width: 1, height: "100%", color: _s.grid.color, boxShadow: _s.grid.shadow });
                Box({ left: 0, top: place + "%", width: "100%", height: 1, color: _s.grid.color, boxShadow: _s.grid.shadow });
            });
        endBox();

        box.handles = HANDLES.map(createHandle);

    endBox();

    // *** OBJECT INIT CODE:

    CropFrame.addCss();

    box.on("pointerdown", onPointerDown);
    box.on("pointermove", onPointerMove);
    box.on("pointerup", onPointerEnd);
    box.on("pointercancel", onPointerEnd);
    box.on("lostpointercapture", onPointerEnd);
    box.on("keydown", onKeyDown);
    box.onResize(onBoxResize);

    box.value = insidePicture(box.value);
    personValue = box.value;
    placeFrame();
    paintState();
    applyRatio(1);

    return endObject(box);

};

// The ring is for the keyboard only (:focus-visible: not after a click).
// WHY its thin edges: over a picture one color alone may not be seen.
CropFrame.addCss = function () {
    basic.addCss("crop-frame-css",
        ".crop-frame:focus { outline: none; }" +
        ".crop-frame:focus-visible .crop-frame-ring { box-shadow: 0 0 0 1px var(--crop-frame-ring-edge)," +
        " inset 0 0 0 2px var(--crop-frame-ring), inset 0 0 0 3px var(--crop-frame-ring-edge); }");
};

// *** STYLE PACKAGES:
// USAGE: CropFrame({ styleName: "minimal" })
// USAGE: CropFrame({ styleName: "minimal", style: { shade: { color: Black(0.7) } } }) // Change only some keys.
// NOTE: A new package needs only the keys that differ from the default (light) style.
// USAGE: CropFrame.styles.myStyle = { handle: { color: "gold" } };
CropFrame.styles = {

    // White lines over a shaded picture.
    light: CropFrameDefaults.style,

    // For a dark page: a darker shade, as the page around the picture is dark too.
    dark: {
        shade: { color: Black(0.62) },
        focus: { ringColor: "#6FC6CD", edgeColor: Black(0.7) },
    },

};

// The minimal theme (_designs/minimal-theme.htm): thinner and shorter marks.
CropFrame.createMinimalStyle = function (colors) {
    return {
        shade: { color: colors.shade },
        handle: { length: 16, thickness: 2 },
        focus: { ringColor: colors.focus, edgeColor: colors.ground },
    };
};
CropFrame.MINIMAL_COLORS = { ground: "#FFFFFF", focus: "#3D8BD9", shade: Black(0.5) };
CropFrame.MINIMAL_DARK_COLORS = { ground: "#1A1A19", focus: "#7FB6DE", shade: Black(0.62) };
CropFrame.styles.minimal = CropFrame.createMinimalStyle(CropFrame.MINIMAL_COLORS);
CropFrame.styles.minimalDark = CropFrame.createMinimalStyle(CropFrame.MINIMAL_DARK_COLORS);
