// What a skill of a manner is made from: books and authors blended into one
// set of traits, or each part of the manner taken from a source of its own.
// Every trait comes from a style profile (profiles.js), so only from what has
// been read, and every book that gives one is among those the skill is
// checked against (echoes.js).
var Blend = (function () {
    "use strict";

    // The parts a manner can be taken apart in, and the traits of each. What
    // belongs together (point of view and tense) stays together.
    const PARTS = {
        prose: ["sentence", "spread", "paragraph", "variety", "lix"],
        speech: ["dialogue"],
        view: ["view", "tense"],
        voice: ["voice", "tone"],
        pace: ["pace", "shape", "turns"],
        telling: ["scene", "devices"]
    };
    const LISTS = ["voice", "tone", "turns", "devices"];
    const WORDS = ["spread", "view", "tense", "pace", "shape"];
    // The most books a pick at random blends.
    const AT_RANDOM = 3;

    // Traits that say nothing.
    function blank() {
        const traits = {};
        Object.keys(PARTS).forEach(function (part) {
            PARTS[part].forEach(function (key) { traits[key] = LISTS.indexOf(key) >= 0 ? [] : WORDS.indexOf(key) >= 0 ? "" : null; });
        });
        return traits;
    }

    // A source as it is named in a choice: "book:12" or "author:Name"; a
    // number is a book's too. "" for the blend.
    function sourceOf(given) {
        if (given && typeof given === "object")
            return Util.text(given.author) ? {author: Util.text(given.author)} : null;
        const words = Util.text(given);
        const author = /^author:([\s\S]+)$/.exec(words);
        if (author)
            return {author: author[1]};
        if (!words || words === "blend")
            return null;
        const book = Number(words.replace(/^book:/, ""));
        if (!(book > 0))
            throw new Error("\"" + words + "\" is no source: give a book's number, \"book:12\" or \"author:Name\".");
        return {book: book};
    }

    // What was asked, in one shape: {books, authors, tenant, parts}.
    function spec(what) {
        const object = what && typeof what === "object" && !Array.isArray(what);
        const books = object ? what.books : what;
        const authors = object ? [what.author].concat(Util.list(what.authors)) : [];
        const parts = {};
        Object.keys(object && what.parts || {}).forEach(function (part) {
            if (!PARTS[part])
                throw new Error("There is no part \"" + part + "\"; there are: " + Object.keys(PARTS).join(", ") + ".");
            const source = sourceOf(what.parts[part]);
            if (source)
                parts[part] = source;
        });
        const asked = {
            books: (Array.isArray(books) ? books : [books]).map(Number).filter(function (id) { return id > 0; }),
            authors: authors.map(Util.text).filter(function (name, at, all) { return name && all.indexOf(name) === at; }),
            tenant: object ? Util.text(what.tenant) : "",
            parts: parts
        };
        if (asked.books.length === 0 && asked.authors.length === 0 && Object.keys(parts).length === 0)
            throw new Error("Say which books, by their numbers, or which author: {\"author\": \"…\"}.");
        return asked;
    }

    function tooLittle(names) {
        return new Error("How a book or an author writes is told only as far as you have read, and there is too little yet of "
                         + names.join(", ") + ". Read further, or have Omabook describe how it is written, or say the tone yourself "
                         + "under Tone, then try again.");
    }

    function quoted(title) { return "\"" + title + "\""; }

    // The ticked books and authors as one pool: {books, profiles, unread}.
    // An author with too little to tell is left out and said. All of an
    // author's books are among `books`, as for an author alone, so that the
    // skill is checked against each.
    function pooled(asked) {
        const pool = Profiles.gather(asked.books), met = {};
        pool.books.forEach(function (book) { met[book.id] = true; });
        asked.authors.forEach(function (author) {
            let theirs = {profiles: []};
            try {
                theirs = Profiles.ofAuthor(author, asked.tenant);
            } catch (error) {
                omabook.log("Left out: " + error.message);
            }
            if (theirs.profiles.length === 0) {
                pool.unread.push(author);
                return;
            }
            theirs.profiles.forEach(function (profile) {
                if (!pool.profiles.some(function (other) { return other.book === profile.book; }))
                    pool.profiles.push(profile);
            });
            theirs.books.forEach(function (book) {
                if (!met[book.id]) {
                    met[book.id] = true;
                    pool.books.push(book);
                }
            });
        });
        return pool;
    }

    // The traits of everything ticked. One author alone is told as Omabook
    // sums them up; anything more by the words of all their books together.
    function blended(asked) {
        if (asked.authors.length === 1 && asked.books.length === 0)
            return Profiles.ofAuthor(asked.authors[0], asked.tenant);
        if (asked.authors.length === 0)
            return asked.books.length ? Profiles.ofBooks(asked.books) : {traits: blank(), books: [], profiles: [], unread: []};
        const pool = pooled(asked);
        if (!Profiles.enough(pool.profiles))
            throw tooLittle(pool.books.map(function (book) { return quoted(book.title); }).concat(pool.unread));
        return Object.assign(pool, {traits: Profiles.traitsOf(pool.profiles)});
    }

    function tells(traits, part) {
        const only = blank();
        PARTS[part].forEach(function (key) { only[key] = traits[key]; });
        const lines = Techniques.lines(only);
        return lines.prose.length + lines.plot.length > 0;
    }

    // Takes one part from its own source, in place of the blend's. A source
    // that can't tell it leaves the part to the story: never another's.
    function take(made, part, source, tenant) {
        const book = source.book ? Profiles.theBook(source.book) : null;
        const name = book ? quoted(book.title) : source.author;
        PARTS[part].forEach(function (key) { made.traits[key] = blank()[key]; });
        let found;
        try {
            found = book ? Profiles.ofBooks([book.id]) : Profiles.ofAuthor(source.author, tenant);
        } catch (error) {
            made.notes.push({kind: "unread", source: name});
            return;
        }
        if (!tells(found.traits, part)) {
            made.notes.push({kind: "untold", source: name, part: part});
            return;
        }
        PARTS[part].forEach(function (key) { made.traits[key] = found.traits[key]; });
        found.books.forEach(function (one) {
            if (!made.books.some(function (other) { return other.id === one.id; }))
                made.books.push(one);
        });
        made.taken.push({part: part, source: source.book ? book.global_id || book.id : source.author, name: name});
    }

    // Whether the blend's books are told in more than one person or tense.
    function differ(found) {
        return ["point_of_view", "tense"].some(function (key) {
            const told = found.profiles.map(function (profile) { return (profile.measures || {})[key]; }).filter(Boolean);
            return told.some(function (value) { return value !== told[0]; });
        });
    }

    // A name for what it was made from, the same for the same choice, and the
    // words that say it. One author, or books alone, are named as ever.
    function named(asked, made) {
        const books = made.books.map(function (book) { return book.global_id || book.id; }).sort().join(" ");
        const plain = Object.keys(asked.parts).length === 0;
        if (plain && asked.books.length === 0 && asked.authors.length === 1)
            return {of: "author " + Util.norm(asked.authors[0]), from: "how " + asked.authors[0] + " writes"};
        const names = made.books.map(function (book) { return quoted(book.title); });
        const from = "how " + names.join(", ") + (names.length === 1 ? " is" : " are") + " written";
        if (plain && asked.authors.length === 0)
            return {of: "books " + books, from: from};
        const taken = made.taken.map(function (one) { return one.part + "=" + one.source; });
        return {of: ["mix", books, asked.authors.map(Util.norm).sort().join(" "), taken.join(" ")].join("|"), from: from};
    }

    // What `what` says: {traits, books, unread, notes, of, from}. `books` are
    // all that gave a trait, and `notes` what could not be had as asked.
    function of(what) {
        const asked = spec(what), found = blended(asked);
        const made = {traits: Object.assign({}, found.traits), books: found.books.slice(), unread: found.unread, taken: [], notes: []};
        made.notes = found.unread.map(function (name) { return {kind: "unread", source: name}; });
        if (!asked.parts.view && differ(found))
            made.notes.push({kind: "differ"});
        Object.keys(PARTS).forEach(function (part) {
            if (asked.parts[part])
                take(made, part, asked.parts[part], asked.tenant);
        });
        if (made.books.length === 0)
            throw tooLittle(made.notes.map(function (note) { return note.source; }).filter(Boolean));
        return Object.assign(made, named(asked, made));
    }

    return {of: of, PARTS: Object.keys(PARTS), AT_RANDOM: AT_RANDOM};
})();
