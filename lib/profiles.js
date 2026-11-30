// Omabook's style profiles (`omabook.library.style` and `authorStyle`), and
// what several of them say together. Omabook tells a profile only as far as
// the book has been read, so nothing here can run ahead of the reader. An
// older Omabook has neither call: `available` says so.
var Profiles = (function () {
    "use strict";

    // The fewest sentences a profile says anything by.
    const LEAST = 40;
    // The fewest chapters described, and the share of the book they must
    // reach, before the course of its tension is read from them.
    const CHAPTERS = 3, REACH = 0.7;
    // The most books, and authors, a form lists.
    const LISTED = 80;

    let source = typeof omabook.library.style === "function" && typeof omabook.library.authorStyle === "function" ? omabook.library : null;

    // For the tests, which stand in for the API on an Omabook without it.
    function use(other) { source = other; }

    function available() { return !!source; }

    function need() {
        if (!source)
            throw new Error("Writing in the manner of a book needs an Omabook that tells how a book is written (style profiles, "
                            + "omabook.library.style), and this one doesn't. Update Omabook and try again.");
        return source;
    }

    function number(value) { return typeof value === "number" && isFinite(value) ? value : null; }

    // The mean of `value` over [{value, weight}], or null.
    function mean(pairs) {
        let sum = 0, weight = 0;
        pairs.forEach(function (pair) {
            if (number(pair.value) !== null && pair.weight > 0) {
                sum += pair.value * pair.weight;
                weight += pair.weight;
            }
        });
        return weight > 0 ? sum / weight : null;
    }

    // The values met most, at most `most` of them; those met as often in the
    // order they were first met.
    function mostOf(values, most) {
        const counts = new Map();
        values.filter(Boolean).forEach(function (value) { counts.set(value, (counts.get(value) || 0) + 1); });
        return Array.from(counts.keys()).sort(function (a, b) { return counts.get(b) - counts.get(a); }).slice(0, most);
    }

    // What most of the words say of a thing that is told in a word (point of
    // view, tense): nothing unless it is more than half of them.
    function agreed(measures, key) {
        const weights = {};
        let all = 0;
        measures.forEach(function (one) {
            all += one.words || 0;
            if (one[key])
                weights[one[key]] = (weights[one[key]] || 0) + (one.words || 0);
        });
        return Object.keys(weights).filter(function (value) { return weights[value] * 2 > all; })[0] || "";
    }

    // Whether sentences are of very mixed or very even lengths, from the
    // histogram's counts.
    function spread(measures) {
        let all = 0, short = 0, long = 0;
        measures.forEach(function (one) {
            Util.list((one.sentence_length || {}).histogram).forEach(function (bar) {
                all += bar.count;
                short += bar.from <= 6 ? bar.count : 0;
                long += bar.from >= 26 ? bar.count : 0;
            });
        });
        if (all === 0)
            return "";
        if (short / all >= 0.25 && long / all >= 0.1)
            return "wide";
        return (short + long) / all <= 0.1 ? "even" : "";
    }

    function counted(measures) {
        function over(read) {
            return mean(measures.map(function (one) { return {value: read(one), weight: one.words || 0}; }));
        }
        const words = measures.reduce(function (sum, one) { return sum + (one.words || 0); }, 0);
        const sentences = measures.reduce(function (sum, one) { return sum + (one.sentences || 0); }, 0);
        return {
            sentence: sentences > 0 ? words / sentences : null,
            spread: spread(measures),
            paragraph: over(function (one) { return (one.paragraph_length || {}).mean; }),
            dialogue: over(function (one) { return one.dialogue_share; }),
            scene: over(function (one) { return one.scene_share; }),
            variety: over(function (one) { return (one.vocabulary || {}).variety; })
        };
    }

    // What depends on a language, which books in several don't share.
    function worded(measures, language) {
        if (!language)
            return {lix: null, view: "", tense: ""};
        return {
            lix: mean(measures.map(function (one) { return {value: (one.reading_level || {}).lix, weight: one.words || 0}; })),
            view: agreed(measures, "point_of_view"),
            tense: agreed(measures, "tense")
        };
    }

    function chaptersOf(profile) { return Util.list((profile.described || {}).chapters); }

    // How tension runs through a book read to its end and described far
    // enough to tell: a word for StylePrompts, or "".
    function shapeOf(profile) {
        const chapters = chaptersOf(profile).filter(function (chapter) { return number(chapter.tension) !== null; });
        const last = chapters.length ? chapters[chapters.length - 1].section + 1 : 0;
        if (!profile.whole || chapters.length < CHAPTERS || last < profile.sections * REACH)
            return "";
        const third = Math.max(1, Math.round(chapters.length / 3));
        function level(list) { return mean(list.map(function (chapter) { return {value: chapter.tension, weight: 1}; })); }
        const first = level(chapters.slice(0, third)), end = level(chapters.slice(-third));
        const middle = level(chapters.slice(third, -third));
        if (middle !== null && middle - Math.max(first, end) >= 2)
            return "peaked";
        if (Math.abs(end - first) >= 2)
            return end > first ? "rising" : "falling";
        return levelShape(chapters, level(chapters));
    }

    function levelShape(chapters, all) {
        const apart = mean(chapters.map(function (chapter) { return {value: Math.abs(chapter.tension - all), weight: 1}; }));
        if (apart >= 2)
            return "waves";
        return all <= 3 ? "low" : all >= 7 ? "high" : "even";
    }

    // Where each turn falls, as a share of the book, over the books read to
    // their end: [{turn, at}] in the order they come.
    function turnsOf(profiles) {
        const found = {};
        profiles.filter(function (profile) { return profile.whole && profile.sections > 0; }).forEach(function (profile) {
            const met = {};
            Util.list((profile.described || {}).turns).forEach(function (turn) {
                if (!met[turn.turn]) {
                    met[turn.turn] = true;
                    found[turn.turn] = (found[turn.turn] || []).concat([{value: (turn.section + 0.5) / profile.sections, weight: 1}]);
                }
            });
        });
        return Object.keys(found).map(function (turn) { return {turn: turn, at: mean(found[turn])}; })
            .sort(function (a, b) { return a.at - b.at; });
    }

    function described(profiles, together) {
        const chapters = profiles.reduce(function (all, profile) { return all.concat(chaptersOf(profile)); }, []);
        function said(key, most) {
            if (together)
                return Util.list(together[key]).slice(0, most);
            return mostOf(chapters.reduce(function (all, chapter) { return all.concat(Util.list(chapter[key])); }, []), most);
        }
        const pace = together ? together.pace : mostOf(chapters.map(function (chapter) { return chapter.pace; }), 1)[0];
        const devices = chapters.reduce(function (all, chapter) { return all.concat(Util.list(chapter.tropes)); }, []);
        return {
            tone: said("tone", 2), voice: said("voice", 2), pace: pace || "", devices: mostOf(devices, devices.length),
            shape: mostOf(profiles.map(shapeOf), 1)[0] || "", turns: turnsOf(profiles)
        };
    }

    // A book that may be a source: one of the library's that Storyteller did
    // not write. Its own stories are never a source of technique.
    function theBook(id) {
        const book = omabook.library.get(Number(id));
        if (!book)
            throw new Error("There is no book " + id + " in the library.");
        if (Stories.mine(book))
            throw new Error("\"" + book.title + "\" was written by Storyteller, and its own stories are never a source.");
        return book;
    }

    // The books the reader has begun, newest first, the one in hand included:
    // those that may have something to tell. Storyteller's own are left out.
    function begun(inHand) {
        return omabook.library.list().filter(function (book) {
            return !Stories.mine(book) && (book.id === inHand || book.percent_read > 0 || book.status === "read" || !!book.finished);
        }).sort(function (a, b) { return a.id === inHand ? -1 : b.id === inHand ? 1 : a.added < b.added ? 1 : -1; });
    }

    function readEnough(profiles) {
        return profiles.reduce(function (sum, profile) { return sum + ((profile.measures || {}).sentences || 0); }, 0) >= LEAST;
    }

    function oneLanguage(profiles) {
        const languages = mostOf(profiles.map(function (profile) { return profile.language || "none"; }), 2);
        return languages.length === 1 && languages[0] !== "none" ? languages[0] : "";
    }

    // What the profiles of some books say together.
    function traitsOf(profiles) {
        const measures = profiles.map(function (profile) { return profile.measures; });
        return Object.assign(counted(measures), worded(measures, oneLanguage(profiles)), described(profiles, null));
    }

    // The profiles of some books that have something to tell, however
    // little: {books, profiles, unread}, `books` as library.get answers them,
    // one for each profile, and `unread` the titles with nothing yet.
    function gather(ids) {
        const api = need(), books = [], profiles = [], unread = [];
        Util.list(ids).forEach(function (id) {
            const book = theBook(id), profile = api.style(book.id);
            if (profile && profile.begun && profile.measures) {
                books.push(book);
                profiles.push(profile);
            } else {
                unread.push(book.title);
            }
        });
        return {books: books, profiles: profiles, unread: unread};
    }

    // The traits of some books: {traits, books, profiles, unread}. Throws
    // when they have too little to tell.
    function ofBooks(ids) {
        const found = gather(ids);
        if (!readEnough(found.profiles)) {
            const titles = found.books.map(function (book) { return book.title; }).concat(found.unread);
            throw new Error("How a book is written is told only as far as you have read it, and there is too little yet of \""
                            + titles.join("\", \"") + "\". Read further, then try again.");
        }
        return Object.assign(found, {traits: traitsOf(found.profiles)});
    }

    // The traits of an author's books, as ofBooks answers. An author who
    // shares a name with Storyteller's pen name is told from the others only.
    function ofAuthor(author, tenant) {
        const profile = need().authorStyle(author, tenant ? {tenant: tenant} : {});
        const all = Util.list(profile && profile.books);
        const theirs = all.filter(function (one) { return !Stories.mine(omabook.library.get(one.book)); });
        const told = theirs.filter(function (one) { return one.begun !== false && one.measures; });
        const own = theirs.length < all.length;
        if (!profile || !(own || profile.measures) || !readEnough(own ? told : theirs))
            throw new Error("How an author writes is told only as far as you have read their books, and there is too little yet of "
                            + author + "'s. Read further, then try again.");
        // Omabook's own sum counts every book of the author, ours included,
        // so it is only taken where there is none of ours.
        const measures = own ? [] : [profile.measures];
        const traits = own ? traitsOf(told)
            : Object.assign(counted(measures), worded(measures, profile.language), described(theirs, profile.described || null));
        return {traits: traits, books: theirs.map(function (one) { return theBook(one.book); }), profiles: told, unread: []};
    }

    return {
        LISTED: LISTED, available: available, need: need, use: use, theBook: theBook, begun: begun, gather: gather, enough: readEnough,
        traitsOf: traitsOf, ofBooks: ofBooks, ofAuthor: ofAuthor
    };
})();
