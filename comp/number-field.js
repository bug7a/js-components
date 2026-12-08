/* Bismillah */

/*

NumberField - v26.12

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

- A number the field can not take as it is (a "-" with allowNegative 0, more decimal digits than maxDecimalDigits,
  a letter...) stays as it was typed or pasted, and the warning shows (status 2). The other decimal mark alone is
  this one: "1,5" is "1.5" with decimalSeparator ".".

*/

"use strict";

// Default values
const NumberFieldDefaults = {
    required: 0,
    type: "number",
    titleText: "NUMERIC",
    maxLength: 35,
    placeholder: "(auto)",
    allowNegative: 0,
    allowDecimal: 1,
    decimalSeparator: ".", // ","
    maxDecimalDigits: 2,
};

const NumberField = function(params = {}) {

    // Merge params first
    mergeIntoIfMissing(params, NumberFieldDefaults);

    // BOX: Component container
    const box = startExtendedObject(TextField, params);

    // *** PRIVATE VARIABLES:

    // *** PUBLIC VARIABLES:

    // *** PRIVATE FUNCTIONS:
    const makeExamplePlaceholder = function() {

        let value = "";
        if (box.allowNegative) {
            value = "-";
        }
        value = value + "100";
        if (box.allowDecimal) {
            value = value + box.decimalSeparator + "0".repeat(box.maxDecimalDigits);
        }
        return value;

    };

    const escapeForRegex = function(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    // The number of a text as this field takes it, or null when it could only be taken by changing it: a "-" that is
    // not allowed or not at the start, a decimal mark in a number without decimals, more decimal digits than
    // maxDecimalDigits, any other character.
    // WHY null: the characters it did not take were removed and the decimals cut, so the number was another one with
    //     no warning: "1,5" became "15", "-5" "5", "1e-7" "17", "3.14159" "3.14"
    const readNumberText = function(text) {
        const separator = box.decimalSeparator;
        let value = String(text).trim();

        // The other decimal mark alone is this one: "1,5" is "1.5" (a decimal comma typed on a Turkish keyboard)
        const otherMark = (separator === ".") ? "," : ".";
        if (box.allowDecimal && value.split(otherMark).length === 2 && value.indexOf(separator) === -1) {
            value = value.replace(otherMark, separator);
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

    // *** PUBLIC FUNCTIONS:
    box.applyFormattedValueToInput = function() { // OVERRIDE

        let value = readNumberText(box.getValue());
        if (value === null) return; // (as it was typed, with the warning: isValid())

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

        box.setValue(value); // Put back formatted value.

    }

    // WHY: a number the field can not take stays as it was typed, and the warning tells it
    box.isValid = function() { // OVERRIDE
        const value = box.getValue();
        return (readNumberText(value) === value) ? 1 : 0;
    };
    
    // *** OBJECT VIEW:

    // *** OBJECT INIT CODE:

    // Show example placeholder
    if (box.placeholder == "(auto)") {
        box.setPlaceholder(makeExamplePlaceholder());
    }

    box.checkInputValue(); // WHY: TextField checked the start value before this isValid()

    return endExtendedObject(box);

};
