// What Storyteller says to the reader in their own language: the forms, so
// far. The English is the key and what is said when there is no translation:
// another language, a skill of the reader's own, or an Omabook that doesn't
// say which language it speaks (omabook.ui.language, 0.8.0).
var Words = (function () {
    "use strict";

    // A language asked for in Omabook's place, and what it had no words for.
    let asked = "", missing = null;

    function language() {
        const code = asked || (omabook.ui.language ? omabook.ui.language() : "en");
        return code.split("-")[0];
    }

    // `english` in the reader's language, %1 and %2 filled with the rest.
    function say(english) {
        const table = WordsTables[language()];
        let words = table && (table[english] !== undefined ? table[english] : MannerWords[language()][english]);
        if (table && words === undefined && missing)
            missing.push(english);
        words = words === undefined || words === null ? english : words;
        const given = arguments;
        return words.replace(/%(\d)/g, function (all, at) {
            return given[Number(at)] === undefined ? all : String(given[Number(at)]);
        });
    }

    // What `build` makes in the language `code`, and the English it found no
    // words for, for the tests.
    function inLanguage(code, build) {
        asked = code;
        missing = [];
        try {
            return {made: build(), missing: missing};
        } finally {
            asked = "";
            missing = null;
        }
    }

    return {say: say, inLanguage: inLanguage};
})();
