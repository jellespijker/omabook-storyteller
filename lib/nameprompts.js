// The words about names that go with a request (see prompts.js for the rest).
var NamePrompts = (function () {
    "use strict";

    // A request with the everyday words to keep out of names added, so the
    // model knows before it answers. Only words from ordinary.js are ever
    // listed: no name that tells what the reader's library holds.
    function avoiding(prompt, words) {
        if (words.length === 0)
            return prompt;
        return prompt + "\n\nBefore you name anything: these everyday words already name somebody or something in an existing book. Use none of "
               + "them as a name, a title, an alias or an epithet, alone or within one (as ordinary words in a sentence they are fine): "
               + words.join(", ") + ".";
    }

    return {avoiding: avoiding};
})();
