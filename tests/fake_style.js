// A stand-in for Omabook's style profiles, for tests/manner.py on an Omabook
// without them. It is copied into the scratch copy of the plugin only, and
// answers what the test wrote to data/fake-style.json, in the shape
// `omabook plugin api` gives `library.style` and `library.authorStyle`.
(function () {
    "use strict";
    function told() { return JSON.parse(omabook.files.read("data/fake-style.json")); }
    Profiles.use({
        style: function (book) { return told().books[String(book)] || {book: book, begun: false, whole: false, measured: false}; },
        authorStyle: function (author) { return told().authors[author] || {author: author, books: []}; }
    });
})();

// The command's forms, put to Omabook, which checks a form before drawing it.
function mannerFormCheck(book) {
    const form = Manner.form(book);
    return omabook.ui.form(form).then(function () {
        return omabook.ui.form(Forms.story(["wry"])).then(function () { return form; });
    });
}
