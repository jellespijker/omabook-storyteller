// A manner picked at random from the books the reader has begun. The same
// seed picks the same books from the same library, read as far.
var AtRandom = (function () {
    "use strict";

    function seed() { return Math.random().toString(36).slice(2, 8) || "story"; }

    // Numbers from 0 to 1 that follow from the words of a seed (FNV-1a into
    // mulberry32): the engine's own Math.random can't be seeded.
    function numbers(words) {
        let state = 2166136261;
        for (let at = 0; at < words.length; at += 1)
            state = Math.imul(state ^ words.charCodeAt(at), 16777619);
        return function () {
            state = (state + 0x6D2B79F5) | 0;
            let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
            mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
            return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
        };
    }

    // The begun books in the order this seed has them, from an order of
    // their own, so that opening a book doesn't change a pick.
    function shuffled(books, words) {
        function name(book) { return String(book.global_id || book.id); }
        const list = books.slice().sort(function (a, b) { return name(a) < name(b) ? -1 : 1; }), next = numbers(words);
        for (let at = list.length - 1; at > 0; at -= 1) {
            const other = Math.floor(next() * (at + 1)), held = list[at];
            list[at] = list[other];
            list[other] = held;
        }
        return list;
    }

    function tellsEnough(book) {
        try {
            return Profiles.enough(Profiles.gather([book.id]).profiles);
        } catch (error) {
            return false;
        }
    }

    // The books of a pick or of a draft, to tell two picks apart.
    function ids(books) { return books.map(function (book) { return book.id; }).sort().join(" "); }

    // A pick of `count` books with enough of a profile, drafted into a skill:
    // a promise of Manner.draft's answer with its `seed`. A pick that yields
    // no skill gives way to the next, without saying which it was. A book is
    // looked at in a call of its own, since measuring a long one takes time.
    // `other` is a pick to get away from ("Pick again"): while the seed gives
    // it again, up to `tries` further seeds are taken.
    function draft(options) {
        const count = Math.max(1, Math.min(Blend.AT_RANDOM, Math.round(Number(options.count) || 1)));
        const words = Util.text(options.seed) || seed();
        let books;
        try {
            Profiles.need();
            books = shuffled(Profiles.begun(0), words);
        } catch (error) {
            return Promise.reject(error);
        }
        function none() {
            return Promise.reject(new Error("No book you have begun tells enough of how it is written yet. Read further in one, then try again."));
        }
        function later() {
            return new Promise(function (resolve) { omabook.after(0, resolve); });
        }
        function next(at, ready) {
            if (ready.length < count && at < books.length)
                return later().then(function () { return next(at + 1, tellsEnough(books[at]) ? ready.concat([books[at]]) : ready); });
            if (ready.length === 0)
                return none();
            if (options.tries > 0 && ids(ready) === options.other)
                return draft(Object.assign({}, options, {seed: seed(), tries: options.tries - 1}));
            return Manner.draft({books: ready.map(function (book) { return book.id; })}, options.surprise).then(function (made) {
                if (ready.length < count)
                    made.found.notes.push({kind: "few", count: ready.length});
                return Object.assign(made, {seed: words});
            }, function (error) {
                omabook.log("A pick gave no skill, so another is made" + (options.surprise ? "." : ": " + error.message));
                return next(at, ready.slice(1));
            });
        }
        return next(0, []);
    }

    return {draft: draft, seed: seed, ids: ids};
})();
