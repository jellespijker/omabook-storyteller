// Writing in the manner of books or of an author: their style profiles
// (profiles.js) become a style skill of the reader's own, in words written
// here and not taken from the books (styleprompts.js, techniques.js), checked to hold no
// name or phrase of theirs (echoes.js) and then checked like every skill.
var Manner = (function () {
    "use strict";

    // The fewest techniques worth keeping as a skill, and the most books a
    // form lists.
    const LEAST = 3, LISTED = 80;

    // A short name that is the same for the same books or author, so that
    // making it again, after reading further, replaces it.
    function key(text) {
        let sum = 5381;
        for (let at = 0; at < text.length; at += 1)
            sum = (sum * 33 + text.charCodeAt(at)) % 4294967296;
        return sum.toString(36);
    }

    function gathered(what) {
        if (what && !Array.isArray(what) && typeof what === "object" && Util.text(what.author)) {
            const author = Util.text(what.author);
            return Object.assign(Profiles.ofAuthor(author, Util.text(what.tenant)),
                                 {of: "author " + Util.norm(author), from: "how " + author + " writes"});
        }
        const asked = what && typeof what === "object" && !Array.isArray(what) ? what.books : what;
        const ids = (Array.isArray(asked) ? asked : [asked]).map(Number).filter(function (id) { return id > 0; });
        if (ids.length === 0)
            throw new Error("Say which books, by their numbers, or which author: {\"author\": \"…\"}.");
        const found = Profiles.ofBooks(ids);
        return Object.assign(found, {
            of: "books " + found.books.map(function (book) { return book.global_id || book.id; }).sort().join(" "),
            from: "how " + found.books.map(function (book) { return "\"" + book.title + "\""; }).join(", ") + (found.books.length === 1 ? " is" : " are") + " written"
        });
    }

    function file(id, title, plot, body) {
        return ["---", "name: " + id, "description: " + JSON.stringify(StylePrompts.DESCRIPTION), "metadata:", "  title: " + JSON.stringify(title),
                "  kind: style", "  stages: " + (plot ? "plot, draft, revise" : "draft, revise"), "---"].concat(body).join("\n");
    }

    // Makes the skill for `what`: a book's number, a list of them,
    // {books: [...]} or {author, tenant}. A promise of the skill as `skills`
    // lists it, with `books` (the numbers it was told from), `unread` (titles
    // with nothing to tell yet) and `leftOut` (how many lines the check took
    // out; never which, since a book may not have shown its names yet).
    function make(what) {
        let found;
        try {
            Profiles.need();
            found = gathered(what);
        } catch (error) {
            return Promise.reject(error);
        }
        const lines = Techniques.lines(found.traits), title = Techniques.title(found.traits);
        const asked = [StylePrompts.RULE, StylePrompts.DESCRIPTION, StylePrompts.TITLE, title].concat(lines.prose, lines.plot);
        return Echoes.clear(asked, found.books).then(function (clear) {
            const kept = {};
            asked.forEach(function (line, index) { kept[line] = clear[index]; });
            function held(line) { return kept[line]; }
            const prose = lines.prose.filter(held), plot = lines.plot.filter(held);
            const techniques = prose.concat(plot).filter(function (line) { return line !== StylePrompts.FIRST; });
            const named = held(title) ? title : StylePrompts.TITLE;
            if (![StylePrompts.RULE, StylePrompts.DESCRIPTION, named].every(held) || techniques.length < LEAST)
                throw new Error("No skill was made: too little can be said of " + found.from
                                + " in words that aren't also a name or a phrase of the books.");
            const body = [StylePrompts.RULE].concat(prose.concat(plot).map(function (line) { return "- " + line; }));
            const skill = Skills.add(file("manner-" + key(found.of), named, plot.length > 0, body), "the style profile: " + found.from);
            return Object.assign(skill, {books: found.books.map(function (book) { return book.id; }), unread: found.unread,
                                         leftOut: asked.length - clear.filter(Boolean).length});
        });
    }

    // The books the reader has begun, newest first, the one in hand included:
    // those that have something to tell. Storyteller's own are left out.
    function begun(inHand) {
        return omabook.library.list().filter(function (book) {
            return !Stories.mine(book) && (book.id === inHand || book.percent_read > 0 || book.status === "read" || !!book.finished);
        }).sort(function (a, b) { return a.id === inHand ? -1 : b.id === inHand ? 1 : a.added < b.added ? 1 : -1; });
    }

    // The form that asks whose manner, or null when nothing has been begun.
    function form(inHand) {
        const books = begun(inHand);
        if (books.length === 0)
            return null;
        const authors = Array.from(new Set([].concat.apply([], books.map(function (book) { return Util.list(book.authors); })))).slice(0, LISTED);
        const chosen = books.filter(function (book) { return book.id === inHand; });
        const fields = [];
        if (authors.length > 0)
            fields.push({id: "of", type: "choice", label: "In the manner of", value: "books",
                         choices: [{value: "books", label: "Books you choose"}, {value: "author", label: "An author, over the books you have read"}]});
        const which = {id: "books", type: "multi", label: "Which books?", value: chosen.map(function (book) { return String(book.id); }),
                       choices: books.slice(0, LISTED).map(function (book) {
                           return {value: String(book.id), label: book.title, help: Util.list(book.authors).join(", ")};
                       })};
        fields.push(which);
        if (authors.length > 0) {
            which.when = {of: "books"};
            fields.push({id: "author", type: "choice", label: "Which author?", when: {of: "author"}, choices: authors,
                         value: chosen.length && Util.list(chosen[0].authors)[0] || authors[0]});
        }
        fields.push({id: "start", type: "toggle", label: "Start a story with it now", value: true});
        return {title: "Write in the manner of…", accept: "Make the Skill", fields: fields,
                intro: "Storyteller makes a skill from how they are written, as far as you have read them: sentences, speech, point of view, pace. "
                    + "Technique only: no sentence, name, place or plot of theirs."};
    }

    // What the command does: asks whose, makes the skill, and then offers the
    // form of a new story with it ticked. `start` begins that story.
    function ask(inHand, start) {
        const asked = form(inHand);
        if (!asked)
            throw new Error("Begin a book first: how it is written is told only as far as you have read it.");
        return omabook.ui.form(asked).then(function (values) {
            if (!values)
                return null;
            omabook.say("Looking at how it is written…");
            return make(values.of === "author" ? {author: values.author} : {books: values.books}).then(function (skill) {
                omabook.say("Made the skill \"" + skill.name + "\"" + (skill.unread.length ? ", without " + skill.unread.join(", ") + " (not read far enough)" : "")
                            + ". Technique only.");
                if (!values.start)
                    return skill;
                const ticked = Skills.settle(Config.get("skills").concat([skill.id])).skills.map(function (one) { return one.id; });
                return omabook.ui.form(Forms.story(ticked)).then(function (story) { return story ? start(story) : skill; });
            });
        });
    }

    // The command, where Omabook can tell how a book is written; on an older
    // one it isn't there. `command` registers it as main.js does the others.
    function register(command, start) {
        if (Profiles.available())
            command("story-manner", "Storyteller: write in the manner of books or an author", "library", "", "always",
                    function (context) { return ask(context.book, start); });
    }

    return {make: make, form: form, register: register};
})();
