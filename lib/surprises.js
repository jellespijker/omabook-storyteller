// What a manner picked at random and kept a surprise was made from, until
// the story written with it ends. It is kept by the skill's name, not in the
// story: the story's file and book hold it only once the last chapter is
// written, so neither the reader, search nor the AI companion meets it early.
var Surprises = (function () {
    "use strict";

    const FILE = "data/surprises.json";

    function all() {
        try {
            return JSON.parse(omabook.files.read(FILE)) || {};
        } catch (error) {
            return {};
        }
    }

    function seal(skill, books) {
        const kept = all();
        kept[skill] = books.map(function (book) { return {title: book.title, authors: Util.list(book.authors)}; });
        if (!omabook.files.write(FILE, JSON.stringify(kept, null, 1)))
            throw new Error("What was picked could not be kept in " + FILE + ".");
    }

    // Puts into an ended story what any surprise it was written with, at any
    // chapter, was made from.
    function unseal(story) {
        if (!story.ended || story.reveal)
            return;
        const kept = all(), met = {}, books = [];
        const used = Util.list(story.skills).map(function (skill) { return skill.id; });
        Util.list(story.skillLog).reduce(function (ids, entry) { return ids.concat(Util.list(entry.skills)); }, used).forEach(function (id) {
            Util.list(Object.prototype.hasOwnProperty.call(kept, id) ? kept[id] : []).forEach(function (book) {
                const name = JSON.stringify(book);
                if (!met[name])
                    books.push(book);
                met[name] = true;
            });
        });
        if (books.length > 0)
            story.reveal = books;
    }

    // The paragraph after "The end" that tells the surprise, or "".
    function line(story) {
        function plain(words) { return Util.text(words).replace(/[\\`*_\[\]<>#]/g, "\\$&"); }
        const books = Util.list(story.reveal).map(function (book) {
            const by = Util.list(book.authors).map(plain).join(" and ");
            return "\"" + plain(book.title) + "\"" + (by ? " by " + by : "");
        });
        return books.length ? "\n\nThe surprise: it was written in the manner of " + books.join(", ")
                              + ". Only how they are written was taken, nothing else of them." : "";
    }

    return {seal: seal, unseal: unseal, line: line};
})();
