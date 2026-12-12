/* Bismillah */

/*

MinimalAccent - v26.12

HELPER
- The minimal theme (_designs/minimal-theme.htm) in a color of the page. MinimalAccent.addPackages(name, color) gives
  every minimal component loaded before it two new packages: name (a light window) and name + "Dark" (a dark window).
- The color goes where the minimal theme draws its ink: a toggle that is on, a checked box, the fill of a slider and
  of a progress bar, the selected tab, row and day, the edge of a field while typing, the main button. The lines, the
  texts and the focus ring stay as they are.
- The text on the color (a selected day, the value of a slider): white or dark, the one that reads better on it.
- The dark window takes darkColor; without it, the same color made lighter until it reads on the dark ground (4.5:1).
- darkGround puts the dark window on another dark color (Ex: a night blue "#161B27") in place of #1A1A19: the ground of
  every component (a dialog, a menu, a table, a field, the code, a bubble) and the surfaces a little lighter than it (a
  row under the mouse) move onto it by the same step. The lines and the texts are alphas of white: they need nothing.
  The light window takes the color as it is: choose one that reads on white (4.5:1, Ex: "#2A78D6"), it is the text of
  a selected tab too.
- darkFocus gives the rings of the dark window (the keyboard focus, the selected cell of a table) and the selection of
  the code another color than the blue of the theme (Ex: the accent itself, on a ground where the blue looks foreign).
  A delete button of a Dialog takes it too: the template name + "DarkDanger".
- SmartButton: the templates name / name + "Dark" (the minimal ones) and the tones name / name + "Dark" (the main
  action in the color). Toast: the themes (the action text in the color). Tooltip: the looks. GraphBox keeps its
  minimal theme (its series have their own colors).
- A component makes its minimal packages with X.createMinimalStyle(X.MINIMAL_COLORS) (and X.MINIMAL_DARK_COLORS): the
  new ones come from the same function. A component with minimal packages and without those colors gets them as
  they are under the new names.
- Call it after the components are loaded (Ex: at the start of start()); a component loaded later does not have them.

USAGE:
const look = MinimalAccent.addPackages("minimalBlue", "#2A78D6"); // { light: "minimalBlue", dark: "minimalBlueDark" }
Toggle({ styleName: "minimalBlue", value: 1 });
CheckBox({ styleName: "minimalBlue", text: "Remember me" });
SmartButton({ styleName: "minimalBlue", tone: "minimalBlue", labelText: "Save" }); // the main action
Toast.show({ messageText: "Saved", theme: "minimalBlue" });
MinimalAccent.addPackages("minimalGreen", "#1F7A5C", "#7FE3B5"); // the color of the dark window too
MinimalAccent.addPackages("minimalNight", "#2A78D6", "#7AB8FF", "#161B27"); // minimalNightDark: a night blue window
MinimalAccent.addPackages("minimalForest", "#8A6A00", "#E3C15A", "#14211A", "#E3C15A"); // a green window, gold rings too

Started Date: November 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const MinimalAccent = {};

// The components that have minimal packages: a function for each gives it, or null when it is not loaded (it is
// skipped). WHY a function written for each name: the components are top-level "const" (const Toggle =
// function...), so they are not on window, and a page with a strict Content Security Policy (a Tauri app) refuses
// Function() and eval, which could reach them by a name.
MinimalAccent.COMPONENTS = {
    Accordion: () => ((typeof Accordion !== "undefined") ? Accordion : null),
    ChatView: () => ((typeof ChatView !== "undefined") ? ChatView : null),
    CheckBox: () => ((typeof CheckBox !== "undefined") ? CheckBox : null),
    CodeEditor: () => ((typeof CodeEditor !== "undefined") ? CodeEditor : null),
    ContextMenu: () => ((typeof ContextMenu !== "undefined") ? ContextMenu : null),
    DataTable: () => ((typeof DataTable !== "undefined") ? DataTable : null),
    Dialog: () => ((typeof Dialog !== "undefined") ? Dialog : null),
    TextField: () => ((typeof TextField !== "undefined") ? TextField : null),
    ItemList: () => ((typeof ItemList !== "undefined") ? ItemList : null),
    JsonEditor: () => ((typeof JsonEditor !== "undefined") ? JsonEditor : null),
    LoadingScreen: () => ((typeof LoadingScreen !== "undefined") ? LoadingScreen : null),
    MenuBar: () => ((typeof MenuBar !== "undefined") ? MenuBar : null),
    ProgressBar: () => ((typeof ProgressBar !== "undefined") ? ProgressBar : null),
    RadioButton: () => ((typeof RadioButton !== "undefined") ? RadioButton : null),
    RangeSlider: () => ((typeof RangeSlider !== "undefined") ? RangeSlider : null),
    ScrollArea: () => ((typeof ScrollArea !== "undefined") ? ScrollArea : null),
    SearchInput: () => ((typeof SearchInput !== "undefined") ? SearchInput : null),
    SelectBox: () => ((typeof SelectBox !== "undefined") ? SelectBox : null),
    ColorPicker: () => ((typeof ColorPicker !== "undefined") ? ColorPicker : null),
    DatePicker: () => ((typeof DatePicker !== "undefined") ? DatePicker : null),
    FilePicker: () => ((typeof FilePicker !== "undefined") ? FilePicker : null),
    TimePicker: () => ((typeof TimePicker !== "undefined") ? TimePicker : null),
    SidePanel: () => ((typeof SidePanel !== "undefined") ? SidePanel : null),
    Slider: () => ((typeof Slider !== "undefined") ? Slider : null),
    SliderField: () => ((typeof SliderField !== "undefined") ? SliderField : null),
    SmartTable: () => ((typeof SmartTable !== "undefined") ? SmartTable : null),
    Splitter: () => ((typeof Splitter !== "undefined") ? Splitter : null),
    StatusBar: () => ((typeof StatusBar !== "undefined") ? StatusBar : null),
    StepBar: () => ((typeof StepBar !== "undefined") ? StepBar : null),
    Stepper: () => ((typeof Stepper !== "undefined") ? Stepper : null),
    Tabs: () => ((typeof Tabs !== "undefined") ? Tabs : null),
    TagInput: () => ((typeof TagInput !== "undefined") ? TagInput : null),
    TimeLine: () => ((typeof TimeLine !== "undefined") ? TimeLine : null),
    Toggle: () => ((typeof Toggle !== "undefined") ? Toggle : null),
    ToolBar: () => ((typeof ToolBar !== "undefined") ? ToolBar : null),
    TreeView: () => ((typeof TreeView !== "undefined") ? TreeView : null),
};
// The others that take the color (their looks, tones and themes)
MinimalAccent.OTHERS = {
    SmartButton: () => ((typeof SmartButton !== "undefined") ? SmartButton : null),
    Toast: () => ((typeof Toast !== "undefined") ? Toast : null),
    Tooltip: () => ((typeof Tooltip !== "undefined") ? Tooltip : null),
};
MinimalAccent.WHITE = "#FFFFFF";
MinimalAccent.DARK_GROUND = "#1A1A19"; // the ground of a dark minimal window, and the dark text on a light color
MinimalAccent.READABLE_CONTRAST = 4.5; // WCAG for a text
MinimalAccent.HOVER_SHADE = 0.12; // the color under the mouse: 12 % darker on a light window, lighter on a dark one
MinimalAccent.VERY_DARK = 0.03; // a luminance under it gets lighter under the mouse (darker would not be seen)
MinimalAccent.LIGHTEN_STEP = 0.05;
// A grey at most this much lighter than the dark ground (0: the ground, 1: white) is a surface of it: #232322 is 0.04
MinimalAccent.SURFACE_LIFT = 0.15;
MinimalAccent.GREY_SPREAD = 0.01; // the parts of a grey are lifted by the same amount, within this

// *** PUBLIC FUNCTIONS:

// Makes the packages name and name + "Dark" and returns their names: { light, dark }. darkGround: the ground of the
// dark window ("": #1A1A19). darkFocus: the rings of the dark window ("": the blue of the theme).
MinimalAccent.addPackages = function (name, color, darkColor = "", darkGround = "", darkFocus = "") {
    const names = { light: name, dark: name + "Dark" };
    const ground = darkGround || MinimalAccent.DARK_GROUND;
    const lightInk = MinimalAccent.createInk(color, "light");
    const darkInk = MinimalAccent.createInk(darkColor || MinimalAccent.lightenForDarkGround(color, ground), "dark");
    if (darkFocus) darkInk.focus = darkFocus; // every color table calls the color of its ring "focus"
    for (const componentName of Object.keys(MinimalAccent.COMPONENTS)) {
        const component = MinimalAccent.findComponent(componentName);
        if (!component || !component.styles || !component.styles.minimal) continue;
        component.styles[names.light] = MinimalAccent.createPackage(component, "light", lightInk, names, ground);
        component.styles[names.dark] = MinimalAccent.createPackage(component, "dark", darkInk, names, ground);
    }
    MinimalAccent.addButtonLooks(names, lightInk, darkInk);
    MinimalAccent.addToastThemes(names, lightInk, darkInk, ground);
    MinimalAccent.addTooltipLooks(names, ground);
    return names;
};

// The colors a package takes from one color: { ink, inkHover, onInk } (addPackages adds focus with darkFocus).
MinimalAccent.createInk = function (color, theme) {
    const rgb = MinimalAccent.toRgb(color);
    const isVeryDark = (MinimalAccent.luminance(rgb) < MinimalAccent.VERY_DARK);
    const isLighterUnderMouse = (theme === "dark") || isVeryDark;
    const hoverTarget = MinimalAccent.toRgb(isLighterUnderMouse ? MinimalAccent.WHITE : "#000000");
    return {
        ink: MinimalAccent.toHex(rgb),
        inkHover: MinimalAccent.toHex(MinimalAccent.mix(rgb, hoverTarget, MinimalAccent.HOVER_SHADE)),
        onInk: MinimalAccent.textOn(rgb),
    };
};

// The color of a dark window from the color of a light one: lighter, until it reads on the dark ground.
MinimalAccent.lightenForDarkGround = function (color, darkGround = MinimalAccent.DARK_GROUND) {
    const rgb = MinimalAccent.toRgb(color);
    const ground = MinimalAccent.toRgb(darkGround);
    const white = MinimalAccent.toRgb(MinimalAccent.WHITE);
    for (let amount = 0; amount < 1; amount += MinimalAccent.LIGHTEN_STEP) {
        const lighter = MinimalAccent.mix(rgb, white, amount);
        if (MinimalAccent.contrast(lighter, ground) >= MinimalAccent.READABLE_CONTRAST) return MinimalAccent.toHex(lighter);
    }
    return MinimalAccent.WHITE;
};

// *** PRIVATE FUNCTIONS:

// A component of COMPONENTS or OTHERS by its name, or null when it is not loaded.
MinimalAccent.findComponent = function (name) {
    const find = MinimalAccent.COMPONENTS[name] || MinimalAccent.OTHERS[name];
    return find ? find() : null;
};

MinimalAccent.createPackage = function (component, theme, ink, names, darkGround) {
    const isDark = (theme === "dark");
    const colors = isDark ? component.MINIMAL_DARK_COLORS : component.MINIMAL_COLORS;
    const minimalPackage = isDark ? component.styles.minimalDark : component.styles.minimal;
    if (!colors || !component.createMinimalStyle) return minimalPackage;
    const groundColors = isDark ? MinimalAccent.onDarkGround(colors, darkGround) : colors;
    return component.createMinimalStyle(MinimalAccent.withInk(groundColors, ink, isDark, names));
};

// The colors of a dark component on darkGround: its ground and its surfaces (MinimalAccent.toDarkGround).
// WHY before the ink: the dark text on the ink (onInk "#1A1A19") is not a ground; the ink writes it again.
MinimalAccent.onDarkGround = function (colors, darkGround) {
    const result = Object.assign({}, colors);
    for (const key of Object.keys(colors)) result[key] = MinimalAccent.toDarkGround(colors[key], darkGround);
    return result;
};

// The dark ground (#1A1A19), or a surface a little lighter than it (#232322), as the same step over darkGround; any
// other value as it is.
MinimalAccent.toDarkGround = function (color, darkGround) {
    if (darkGround === MinimalAccent.DARK_GROUND) return color;
    const lift = MinimalAccent.liftOverDarkGround(color);
    if (lift < 0) return color;
    return MinimalAccent.toHex(MinimalAccent.mix(MinimalAccent.toRgb(darkGround), MinimalAccent.toRgb(MinimalAccent.WHITE), lift));
};

// How much lighter than the dark ground a grey is (0: the ground itself), or -1 when it is not the ground or a surface.
// WHY only "#rrggbb": an alpha of white (a line, a text, a hover) reads on any ground as it is.
MinimalAccent.liftOverDarkGround = function (color) {
    if (typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) return -1;
    const rgb = MinimalAccent.toRgb(color);
    const ground = MinimalAccent.toRgb(MinimalAccent.DARK_GROUND);
    const lifts = rgb.map((part, index) => (part - ground[index]) / (255 - ground[index]));
    const lift = (lifts[0] + lifts[1] + lifts[2]) / 3;
    const isGrey = (Math.max(...lifts) - Math.min(...lifts) <= MinimalAccent.GREY_SPREAD);
    if (!isGrey || lift < 0 || lift > MinimalAccent.SURFACE_LIFT) return -1;
    return lift;
};

// The colors of a component with the new ink. A package or a tone of the theme that they name (the fields of a Dialog,
// its main button "ink", the search box of a list) becomes the new one; "minimalDanger" stays (a ring of its own color:
// the new one, MinimalAccent.addButtonLooks makes it).
MinimalAccent.withInk = function (colors, ink, isDark, names) {
    const newName = isDark ? names.dark : names.light;
    const oldNames = isDark ? ["minimalDark", "inkDark"] : ["minimal", "ink"];
    const result = Object.assign({}, colors, ink);
    for (const key of Object.keys(colors)) {
        if (oldNames.includes(colors[key])) result[key] = newName;
        if (ink.focus && colors[key] === "minimalDangerDark") result[key] = newName + "Danger";
    }
    return result;
};

MinimalAccent.addButtonLooks = function (names, lightInk, darkInk) {
    const button = MinimalAccent.findComponent("SmartButton");
    if (!button || !button.styles.minimal) return;
    button.styles[names.light] = button.styles.minimal;
    button.styles[names.dark] = MinimalAccent.withButtonRing(button.styles.minimalDark, darkInk.focus);
    if (darkInk.focus) button.styles[names.dark + "Danger"] = MinimalAccent.withButtonRing(button.styles.minimalDangerDark, darkInk.focus);
    button.tones[names.light] = MinimalAccent.createButtonTone(button, lightInk);
    button.tones[names.dark] = MinimalAccent.createButtonTone(button, darkInk);
};

// A template of SmartButton with another ring (no color: the template itself).
MinimalAccent.withButtonRing = function (template, ringColor) {
    if (!ringColor) return template;
    const style = Object.assign({}, template.style, { focus: { ringColor: ringColor } });
    return Object.assign({}, template, { style: style });
};

// The tone of the main action: filled with the color, its edge in it too (as the tone "ink").
MinimalAccent.createButtonTone = function (button, ink) {
    // WHY LIGHT_TEXT: with it SmartButton turns the icon white too
    const text = (ink.onInk === MinimalAccent.WHITE) ? button.LIGHT_TEXT : ink.onInk;
    return { color: ink.ink, hover: ink.inkHover, text: text, edge: ink.ink, hoverEdge: ink.inkHover };
};

MinimalAccent.addToastThemes = function (names, lightInk, darkInk, darkGround) {
    const toast = MinimalAccent.findComponent("Toast");
    if (!toast || !toast.THEMES || !toast.THEMES.minimal) return;
    toast.THEMES[names.light] = Object.assign({}, toast.THEMES.minimal, { actionText: lightInk.ink });
    toast.THEMES[names.dark] = Object.assign(MinimalAccent.onDarkGround(toast.THEMES.minimalDark, darkGround), { actionText: darkInk.ink });
};

MinimalAccent.addTooltipLooks = function (names, darkGround) {
    const tooltip = MinimalAccent.findComponent("Tooltip");
    if (!tooltip || !tooltip.looks || !tooltip.looks.minimal) return;
    tooltip.looks[names.light] = tooltip.looks.minimal;
    tooltip.looks[names.dark] = tooltip.looks.minimalDark;
    if (darkGround !== MinimalAccent.DARK_GROUND) tooltip.looks[names.dark] = MinimalAccent.onDarkGround(tooltip.looks.minimalDark, darkGround);
};

// *** COLORS:

// [r, g, b] of a CSS color ("#2A78D6", "teal", "rgb(42, 120, 214)").
// WHY a canvas: it reads every CSS color and writes it as "#rrggbb" ("rgba(...)" when it is not opaque).
MinimalAccent.toRgb = function (color) {
    if (!MinimalAccent.colorReader) MinimalAccent.colorReader = document.createElement("canvas").getContext("2d");
    const reader = MinimalAccent.colorReader;
    const unread = "#010203";
    reader.fillStyle = unread;
    reader.fillStyle = String(color);
    const value = reader.fillStyle;
    if (value === unread && String(color).toLowerCase() !== unread) console.warn("MinimalAccent: not a color: " + color);
    if (value.startsWith("#")) return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
    return value.match(/[\d.]+/g).slice(0, 3).map(Number);
};

MinimalAccent.toHex = function (rgb) {
    return "#" + rgb.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("").toUpperCase();
};

// rgb moved toward target by amount (0: rgb, 1: target).
MinimalAccent.mix = function (rgb, target, amount) {
    return rgb.map((part, index) => part + (target[index] - part) * amount);
};

// The relative luminance of WCAG (0: black, 1: white).
MinimalAccent.luminance = function (rgb) {
    const linear = rgb.map(function (part) {
        const value = part / 255;
        return (value <= 0.03928) ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

MinimalAccent.contrast = function (rgb, otherRgb) {
    const first = MinimalAccent.luminance(rgb);
    const second = MinimalAccent.luminance(otherRgb);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

// White or the dark ground: the one that reads better on rgb.
MinimalAccent.textOn = function (rgb) {
    const onWhite = MinimalAccent.contrast(rgb, MinimalAccent.toRgb(MinimalAccent.WHITE));
    const onDark = MinimalAccent.contrast(rgb, MinimalAccent.toRgb(MinimalAccent.DARK_GROUND));
    return (onWhite >= onDark) ? MinimalAccent.WHITE : MinimalAccent.DARK_GROUND;
};
