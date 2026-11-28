// Whether sentences hold a name or a phrase of certain books: the check on a
// skill made from their style (manner.js). Such a skill is written from
// numbers and closed lists (styleprompts.js), so this is the second lock, as
// the originality rule is for a story. A name is one the library, the graph
// or the originality rule knows, or a word a book only ever writes with a
// capital inside a sentence; a phrase is a run of words the book has too.
//
// A book is gone through a piece at a time (omabook.after): every call of a
// script must come back within five seconds.
var Echoes = (function () {
    "use strict";

    // A run this long is a phrase, when at least TELLING of its words say
    // something: "at the end of the" is in every book and nobody's.
    const RUN = 5, TELLING = 2, PIECE = 40000, OVERLAP = 400;
    const NAMED = ["character", "place", "group", "item", "series", "book", "author"];
    const PLAIN = {};
    ("a about after all also among an and another any are as at be been before but by can come each even every few for from had has have he "
     + "her his how if in into is it its itself just keep let like little long make more most much never no nor not of off on once one only "
     + "or other others out over own same seldom set she so some still such take than that the their them then there these they thing "
     + "things this those through to too towards under until up upon very was way were what when where which while who why will with "
     + "within without you your").split(" ").forEach(function (word) { PLAIN[word] = true; });

    function words(text) { return Util.norm(text).match(/[a-z0-9ß-ɏͰ-ϿЀ-ӿ]+/g) || []; }

    function runs(line) {
        const all = words(line), found = [];
        for (let at = 0; at + RUN <= all.length; at += 1) {
            const run = all.slice(at, at + RUN);
            if (run.filter(function (word) { return !PLAIN[word]; }).length >= TELLING)
                found.push(run.join(" "));
        }
        return found;
    }

    // Every name known of the books: their titles, series and authors, and
    // what the graph has met in them.
    function namesOf(books) {
        const names = [];
        books.forEach(function (book) {
            names.push(book.title, book.series);
            Util.list(book.authors).forEach(function (author) {
                names.push(author, Util.text(author).split(/\s+/).at(-1));
            });
            omabook.graph.ofBook(book.id).nodes.forEach(function (node) {
                if (NAMED.indexOf(node.kind) >= 0)
                    names.push.apply(names, [node.name].concat(Util.list((node.data || {}).aliases)));
            });
        });
        return names.map(function (name) { return Originality.asName(name); }).filter(Boolean);
    }

    function holdsName(line, names) {
        const folded = Util.norm(line);
        return names.some(function (name) { return Util.wholeWords(name, "g").test(folded); })
            || Originality.hitsIn({text: line}).length > 0;
    }

    // How each word of the lines is written in a piece of a book: in lower
    // case somewhere, or with a capital inside a sentence.
    function capitals(piece, pattern, seen) {
        let found;
        pattern.lastIndex = 0;
        while ((found = pattern.exec(piece)) !== null) {
            const word = found[0].toLowerCase();
            if (found[0] === word)
                seen.lower.add(word);
            else if (!/(^|[.!?:…])[\s"'‘’“”*_#>(\[—–-]*$/.test(piece.slice(Math.max(0, found.index - 40), found.index)))
                seen.capital.add(word);
        }
    }

    function later(work) {
        return new Promise(function (resolve, reject) {
            omabook.after(0, function () {
                try { resolve(work()); } catch (error) { reject(error); }
            });
        });
    }

    // Goes through each book's text, a piece a call.
    function read(books, look) {
        let chain = Promise.resolve();
        books.forEach(function (book) {
            chain = chain.then(function () {
                return later(function () { return Util.text(omabook.library.text(book.id)); });
            }).then(function (text) {
                let pieces = Promise.resolve();
                for (let at = 0; at < text.length; at += PIECE) {
                    const from = at;
                    pieces = pieces.then(function () { return later(function () { look(text.slice(from, from + PIECE + OVERLAP)); }); });
                }
                return pieces;
            });
        });
        return chain;
    }

    // A promise of which of `lines` hold nothing of these books: a list of
    // true and false, one a line.
    function clear(lines, books) {
        const names = namesOf(books);
        const clean = lines.map(function (line) { return !holdsName(line, names); });
        const phrases = lines.map(runs);
        const vocabulary = lines.map(function (line) {
            return words(line).filter(function (word) { return /^[a-z]{3,}$/.test(word) && !PLAIN[word]; });
        });
        const all = Array.from(new Set([].concat.apply([], vocabulary)));
        const pattern = new RegExp("\\b(?:" + all.join("|") + ")\\b", "gi");
        const seen = {lower: new Set(), capital: new Set()};
        return read(books, function (piece) {
            const flat = " " + words(piece).join(" ") + " ";
            phrases.forEach(function (list, index) {
                if (clean[index] && list.some(function (run) { return flat.indexOf(" " + run + " ") >= 0; }))
                    clean[index] = false;
            });
            if (all.length > 0)
                capitals(piece, pattern, seen);
        }).then(function () {
            return clean.map(function (ok, index) {
                return ok && !vocabulary[index].some(function (word) { return seen.capital.has(word) && !seen.lower.has(word); });
            });
        });
    }

    return {clear: clear};
})();
