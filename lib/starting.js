// Starting a story as a form, or the command line, describes it: its wish,
// length and skills, where it lives, and the manner it is written in.
//
// What opens the book and branches it is main.js's (`doors`: {opened,
// branch}), since only the front door includes every part.
var Starting = (function () {
    "use strict";

    // How many further seeds "Pick again" tries to find another pick.
    const TRIES = 20;

    // Skills named in words or as a list, settled, or an Error that says which
    // names were not understood. `orDefaults`: nothing named is the defaults.
    function skills(asked, orDefaults) {
        let ids = asked;
        if (!Array.isArray(asked)) {
            const chosen = Skills.choose(asked || "");
            if (chosen.unknown.length > 0)
                throw new Error("There is no skill for \"" + chosen.unknown.join("\", \"") + "\". These are the skills: "
                                + Skills.all().map(function (skill) { return skill.id; }).join(", ") + ".");
            ids = chosen.ids;
        }
        if (ids.length === 0 && orDefaults)
            ids = Config.get("skills");
        const settled = Skills.settle(ids);
        if (settled.problems.length > 0)
            throw new Error("Those skills can't be used: " + settled.problems.join("; ") + ".");
        return settled.skills;
    }

    function length(given) {
        if (!given || (!given.chapters && !given.words))
            return null;
        return {chapters: given.chapters ? Math.max(2, Math.min(60, Math.round(Number(given.chapters)))) : 0,
                words: given.words ? Math.max(150, Math.min(6000, Math.round(Number(given.words)))) : 0};
    }

    // The manner asked for, or "". A branch is written as its story is.
    function manner(values) {
        const asked = Util.text(values.manner);
        if (!asked || asked === "none" || values.where === "branch")
            return "";
        if (["books", "author", "mix", "random"].indexOf(asked) < 0)
            throw new Error("A story is written in the manner of books, an author, a mix or at random; not \"" + asked + "\".");
        return asked;
    }

    // What the form's fields ask of a skill, as Blend.of takes it.
    function asked(values, which) {
        if (which === "books")
            return {books: Util.list(values.manner_books)};
        if (which === "author")
            return {author: values.manner_author};
        const parts = {};
        Blend.PARTS.forEach(function (part) { parts[part] = values["manner_" + part]; });
        return {books: Util.list(values.manner_mix), authors: Util.list(values.manner_authors), parts: parts};
    }

    // `other` is the pick shown before, which another must not repeat.
    function draft(values, other) {
        const which = manner(values);
        omabook.say("Looking at how it is written…");
        if (which === "random")
            return AtRandom.draft({count: values.manner_count, seed: other ? AtRandom.seed() : values.manner_seed,
                                   surprise: !!values.manner_surprise, other: other, tries: other ? TRIES : 0});
        return Manner.draft(asked(values, which));
    }

    // The story a new one is linked to, or null for a world of its own.
    function parentOf(values) {
        const where = values.where || "new";
        if (where === "new")
            return null;
        if (["world", "sequel", "branch"].indexOf(where) < 0)
            throw new Error("A story lives in a world of its own (new), in the world of another (world), after one (sequel) or branches from one (branch); not \"" + where + "\".");
        const parent = values.story && Stories.exists(values.story) ? Stories.load(values.story) : null;
        if (!parent)
            throw new Error("Choose which of your stories it goes with.");
        if (where === "sequel" && !parent.ended)
            throw new Error("\"" + parent.title + "\" has not ended yet; a sequel follows an ending. A new story in its world, or a branch, can start now.");
        return parent;
    }

    // The skills a story starts with, a manner's among them. A story linked to
    // another and given none keeps that one's, and a new manner takes the
    // place of an earlier one it would have inherited.
    function ticked(chosen, made, parent) {
        if (!made)
            return chosen;
        const base = chosen.length || !parent ? chosen
            : Util.list(parent.skills).filter(function (skill) { return !/^manner-/.test(skill.id); });
        const ids = base.map(function (skill) { return skill.id; }).filter(function (id) { return id !== made; });
        // Refused here, in words, when the reader switched that skill off.
        const snapshot = Skills.snapshot(skills([made])[0]);
        // The limits of a kind and of all skills, the manner's put last so that it stays.
        const kept = Skills.settle(ids.concat([made])).skills.map(function (skill) { return skill.id; });
        return base.filter(function (skill) { return skill.id !== made && (kept.indexOf(skill.id) >= 0 || !Skills.find(skill.id)); })
            .concat([snapshot]);
    }

    function wishOf(values) {
        const extras = [Util.text(values.tone) ? "Tone: " + Util.text(values.tone) + "." : "",
                        values.pov === "first" ? "Tell it in the first person." : values.pov === "third" ? "Tell it in close third person." : ""];
        return [Util.text(values.wish)].concat(extras).filter(Boolean).join(" ");
    }

    // Starts the story, with the manner's skill when one was made.
    function begin(values, doors, made) {
        const parent = parentOf(values), where = values.where || "new";
        // Skills that were given are those, none included; not given, the defaults.
        const given = values.skills !== undefined;
        const wish = wishOf(values), size = length(values);
        if (!parent) {
            const chosen = given ? skills(Util.list(values.skills), false) : skills([], true);
            return Writer.start(wish, ticked(chosen.map(Skills.snapshot), made), size).then(doors.opened);
        }
        const parentBook = Stories.bookOf(parent);
        if (where === "branch") {
            if (!parentBook)
                throw new Error("\"" + parent.title + "\" is not in this library, so it can't be branched.");
            return doors.branch(parentBook.id, wish, Math.max(1, Math.min(parent.chapters.length, Number(values.chapter) || 1)));
        }
        const chosen = given && Util.list(values.skills).length ? skills(Util.list(values.skills), false).map(Skills.snapshot) : [];
        const written = ticked(chosen, made, parent);
        const writing = where === "sequel" ? Writer.sequel(parent, wish, written, size)
            : Writer.inWorld(parent, parentBook ? parentBook.id : 0, wish, written, size);
        return writing.then(doors.opened);
    }

    function keep(values, doors, drafted) {
        const skill = Manner.keep(drafted);
        omabook.say(MannerFields.made(skill, drafted));
        return begin(values, doors, skill.id);
    }

    // What the command line and the panel do: no form in between.
    function direct(values, doors) {
        if (!manner(values))
            return begin(values, doors);
        // What is wrong with the story is said before anything is made.
        parentOf(values);
        return draft(values).then(function (drafted) { return keep(values, doors, drafted); });
    }

    // Shows a random pick, or what could not be had as asked, before anything
    // is kept or written; a surprise shows nothing. Leaving the form leaves it.
    function reviewed(values, doors, drafted, ask) {
        const random = !!drafted.seed;
        if (drafted.surprise || (!random && !drafted.found.notes.some(function (note) { return note.kind !== "differ"; })))
            return keep(values, doors, drafted);
        return ask(MannerFields.review(drafted)).then(function (answer) {
            if (!answer)
                return null;
            if (answer.next !== "again")
                return keep(values, doors, drafted);
            return draft(values, AtRandom.ids(drafted.found.books))
                .then(function (next) { return reviewed(values, doors, next, ask); });
        });
    }

    // What sending the form does. `ask` puts a form to the reader: Omabook's
    // own, unless the tests answer it.
    function fromForm(values, doors, ask) {
        if (!manner(values))
            return begin(values, doors);
        parentOf(values);
        const put = ask || function (form) { return omabook.ui.form(form); };
        return draft(values).then(function (drafted) { return reviewed(values, doors, drafted, put); });
    }

    // A skill of a manner on its own, picked at random when `what` says so
    // ({random: 2, seed, surprise}).
    function styleSkill(what) {
        if (!what || !what.random)
            return Manner.make(what);
        return AtRandom.draft({count: what.random, seed: what.seed, surprise: !!what.surprise}).then(function (drafted) {
            return Object.assign(Manner.keep(drafted), {seed: drafted.seed});
        });
    }

    // The books a seed picks, with nothing kept.
    function pick(count, seed) {
        return AtRandom.draft({count: count, seed: seed}).then(function (drafted) {
            return {seed: drafted.seed, books: drafted.found.books.map(function (book) {
                return {id: book.id, title: book.title, authors: Util.list(book.authors)};
            })};
        });
    }

    return {skills: skills, length: length, direct: direct, fromForm: fromForm, styleSkill: styleSkill, pick: pick};
})();
