/* Bismillah */

/*

CurrencyField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, comp/text-field.js; the look of 02-comp-examples/text-field-8-light-dark.htm), unless the user asks for another one.

Started Date: June 2024
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/


/*

- input.getValueAsNumber();
-- To get number with out groupSeparators

- A number the field can not take as it is (a group separator where no group is, as the decimal comma of "1,5"
  with groupSeparator ","; a "-" with allowNegative 0; more decimal digits than maxDecimalDigits; a letter...) stays
  as it was typed or pasted, and the warning shows (status 2).

*/

"use strict";

// Default values
const CurrencyFieldDefaults = {
    required: 0,
    titleText: "CURRENCY",
    placeholder: "(auto)",
    maxLength: 35,
    allowNegative: 1,
    allowDecimal: 1,
    decimalSeparator: ".", // or ","
    maxDecimalDigits: 2,
    groupSeparator: ",", // for thousands grouping
    unitText: "TL",
};

const CurrencyField = function(params = {}) {

    const box = startExtendedObject(TextField, CurrencyFieldDefaults, params);

    // *** PRIVATE VARIABLES:
    const inputElem = box.input.inputElement;
    let charsAfterCursor = 0; // WHY: Counted from the end, because the separators added by the format are before the cursor.
    let fieldText = ""; // the text the field wrote last: its group separators are the field's own
    let isTextKept = 0; // 1: the field holds a text it could not take, as it was typed (isValid() says 0)

    // *** PRIVATE FUNCTIONS:
    const rememberCursorPosition = function() {
        charsAfterCursor = inputElem.value.length - inputElem.selectionStart;
    }

    // Call after formatting
    const restoreCursorPosition = function() {
        const cursorPos = inputElem.value.length - charsAfterCursor;
        inputElem.setSelectionRange(cursorPos, cursorPos);
    }

    const makeExamplePlaceholder = function() {
        let value = "";

        if (box.allowNegative) {
            value = "-";
        }

        value += "1" + box.groupSeparator + "000" + box.groupSeparator + "000";

        if (box.allowDecimal) {
            value += box.decimalSeparator + "0".repeat(box.maxDecimalDigits);
        }

        return value;
    }

    const escapeForRegex = function(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    const clearGroupFormat = function(value) {
        const escapedSeparator = escapeForRegex(box.groupSeparator);
        return value.replace(new RegExp(escapedSeparator, "g"), "");
    }

    const formatWithGrouping = function(value) {

        value = value.toString();

        let newValue = "";
        let digitCount = 0;
        // A number with no fraction: the grouping starts at once.
        let isGrouping = !value.includes(box.decimalSeparator);
        // WHY: No separator before the first digit (index 0, or 1 after a "-").
        const firstDigitIndex = (value[0] == "-") ? 1 : 0;

        for (let i = (value.length - 1); i >= 0; i--) {

            newValue = value[i] + newValue;

            if (isGrouping && i > firstDigitIndex) {

                if (!isNaN(value[i])) {
                    digitCount++;
                }

                if (digitCount == 3) {
                    digitCount = 0;
                    newValue = box.groupSeparator + newValue;
                }

            }
            
            // Past the fraction: the grouping starts.
            if (!isGrouping && value[i] == box.decimalSeparator) {
                isGrouping = true;
            }

        }

        return newValue;

    }

    // Group separators only between groups of three digits of the whole part: "1,234", "-12,345,678.5"
    const hasGroupsInPlace = function(value) {
        const wholePart = value.split(box.decimalSeparator)[0].replace(/^-/, "");
        const group = escapeForRegex(box.groupSeparator);
        return new RegExp("^[0-9]{1,3}(" + group + "[0-9]{3})+$").test(wholePart);
    };

    // The text of the field without the group separators it wrote itself (an edit leaves them in wrong places:
    // "1,234" -> "1,23"; they are written again). A separator that the edit put in is the user's.
    // WHY: every group separator went, so a decimal comma typed or pasted joined the digits: "1,5" became "15"
    const withoutOwnGroupSeparators = function(text) {
        if (isTextKept) return text; // (a kept text is all the user's)
        let start = 0;
        while (start < text.length && start < fieldText.length && text[start] === fieldText[start]) start++;
        let end = 0;
        while (end < text.length - start && end < fieldText.length - start
            && text[text.length - 1 - end] === fieldText[fieldText.length - 1 - end]) end++;
        const before = text.substring(0, start);
        const edited = text.substring(start, text.length - end);
        const after = text.substring(text.length - end);
        return clearGroupFormat(before) + edited + clearGroupFormat(after);
    };

    // The number of a text as this field takes it (no group separators), or null when it could only be taken by
    // changing it: group separators where no groups are, a "-" that is not allowed or not at the start, more decimal
    // digits than maxDecimalDigits, any other character.
    // WHY null: the characters it did not take were removed and the decimals cut, so the number was another one with
    //     no warning: "1,5" became "15", "-5" "5", "3.14159" "3.14"
    const readNumberText = function(text) {
        const separator = box.decimalSeparator;
        let value = String(text).trim();

        if (box.groupSeparator && value.indexOf(box.groupSeparator) !== -1) {
            if (!hasGroupsInPlace(value)) return null;
            value = clearGroupFormat(value);
        }

        // A second decimal mark moves it: the first one stays, no digit goes
        // WHY: the value was built again from two parts, so "12.5" with a "." typed after the 1 became "1.2"
        const parts = value.split(separator);
        if (box.allowDecimal && parts.length > 2) {
            value = parts[0] + separator + parts.slice(1).join("");
        }

        const sign = (box.allowNegative) ? "-?" : "";
        const decimalDigits = (box.maxDecimalDigits >= 0) ? "{0," + box.maxDecimalDigits + "}" : "*";
        const fraction = (box.allowDecimal) ? "(" + escapeForRegex(separator) + "[0-9]" + decimalDigits + ")?" : "";
        const isNumber = new RegExp("^" + sign + "[0-9]*" + fraction + "$").test(value);
        return (isNumber) ? value : null;
    };

    // The text of a number as this field writes it, in groups of three; null when it can not take it.
    const formatText = function(text) {

        let value = readNumberText(text);
        if (value === null) return null;

        // More than one "0": "00*" -> "0"
        if (parseFloat(value) == 0 && !value.includes(box.decimalSeparator) && !value.includes("-")) {
            value = "0";
        }

        // It starts with ".": "0."
        if (value == box.decimalSeparator) {
            value = "0" + box.decimalSeparator;
        }

        // It starts with "-.": "-0."
        if (value == ("-"+box.decimalSeparator)) {
            value = "-0" + box.decimalSeparator;
        }

        return formatWithGrouping(value);

    };

    // *** PUBLIC FUNCTIONS:
    box.getValueAsNumber = function() {
        return clearGroupFormat(box.getValue());
    }

    const superSetValue = box.setValue; // TextField: the text as it is

    // isKept 1: a text the field can not take, as it was typed (the warning shows)
    // WHY isTextKept first: TextField.setValue() asks isValid() at once
    const writeFieldText = function(text, isKept) {
        isTextKept = isKept;
        fieldText = text;
        superSetValue(text);
    };

    box.applyFormattedValueToInput = function() { // OVERRIDE
        const text = box.getValue();
        const formatted = formatText(withoutOwnGroupSeparators(text));
        if (formatted === null) {
            writeFieldText(text, 1);
            return;
        }
        rememberCursorPosition();
        writeFieldText(formatted, 0);
        restoreCursorPosition();
    };

    // WHY: a number given in code (or as the start value) was written as it is: "1234567.5", not "1,234,567.5"
    box.setValue = function(value) { // OVERRIDE
        const text = String(value ?? "");
        const formatted = formatText(text);
        if (formatted === null) {
            writeFieldText(text, 1);
            return;
        }
        writeFieldText(formatted, 0);
    };

    box.isValid = function() { // OVERRIDE
        return (isTextKept) ? 0 : 1;
    };

    // *** OBJECT INIT CODE:

    // Show example placeholder
    if (box.placeholder == "(auto)") {
        box.setPlaceholder(makeExamplePlaceholder());
    }

    if (inputElem.value !== "") box.setValue(inputElem.value); // WHY: a start value is written in groups too (setValue)
    box.checkInputValue(); // WHY: TextField checked the start value before this isValid()

    return endExtendedObject(box);
};
