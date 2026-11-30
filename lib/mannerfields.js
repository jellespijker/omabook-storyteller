// "In the manner of" in the form of a new story: its fields, and what is
// said of a manner before and after it is made, in the reader's language.
var MannerFields = (function () {
    "use strict";

    const say = Words.say;

    // The label of each part's choice, and the part's own name.
    const PARTS = {
        prose: ["Sentences and vocabulary from", "sentences and vocabulary"],
        speech: ["Dialogue share from", "dialogue share"],
        view: ["Point of view and tense from", "point of view and tense"],
        voice: ["Voice and tone from", "voice and tone"],
        pace: ["Pace and tension from", "pace and tension"],
        telling: ["Ways of telling from", "ways of telling"]
    };

    function bookChoice(book) { return {value: String(book.id), label: book.title, help: Util.list(book.authors).join(", ")}; }

    function manners(authors) {
        return [
            {value: "none", label: say("Nobody in particular")},
            {value: "books", label: say("Books you choose")}
        ].concat(authors.length ? [{value: "author", label: say("An author, over the books you have read")}] : [], [
            {value: "mix", label: say("A mix of books and authors"), help: say("Blended, or each part from a source of its own.")},
            {value: "random", label: say("At random from the library"), help: say("From the books you have begun.")}
        ]);
    }

    // The parts of a mix: each from the blend, or from one book or author.
    function parts(books, authors, when) {
        const sources = [{value: "blend", label: say("The blend"), help: say("What the chosen books and authors share.")}]
            .concat(books.map(function (book) { return {value: "book:" + book.id, label: book.title, help: Util.list(book.authors).join(", ")}; }),
                    authors.map(function (author) { return {value: "author:" + author, label: author}; }));
        const help = {
            prose: say("Each part comes from the blend, or from one book or author of its own, ticked above or not."),
            view: say("Two can't be blended: choose one here to settle it. In the blend, what most of the words share is taken; where they share none, the story decides.")
        };
        return Blend.PARTS.map(function (part) {
            return {id: "manner_" + part, type: "choice", label: say(PARTS[part][0]), value: "blend", choices: sources, help: help[part] || "",
                    when: when("mix")};
        });
    }

    // The fields, shown as `shown` (a `when`, or nothing) has them; none on an
    // Omabook without style profiles, or while no book has been begun.
    function fields(shown) {
        const begun = Profiles.available() ? Profiles.begun(0).slice(0, Profiles.LISTED) : [];
        if (begun.length === 0)
            return [];
        const authors = Array.from(new Set([].concat.apply([], begun.map(function (book) { return Util.list(book.authors); }))))
            .filter(Boolean).slice(0, Profiles.LISTED);
        const books = begun.map(bookChoice);
        function when(manner) { return Object.assign({}, shown, {manner: manner}); }
        const made = [
            Object.assign({id: "manner", type: "choice", label: say("In the manner of"), value: "none", choices: manners(authors),
                           help: say("A style skill is made from how they are written, as far as you have read, and ticked for this story. Technique only: no name, sentence, place or plot of theirs goes along.")},
                          shown ? {when: shown} : {}),
            {id: "manner_books", type: "multi", label: say("Which books?"), value: [], choices: books, required: true, when: when("books")}
        ];
        if (authors.length > 0)
            made.push({id: "manner_author", type: "choice", label: say("Which author?"), value: authors[0], choices: authors, when: when("author")});
        made.push({id: "manner_mix", type: "multi", label: say("Which books?"), value: [], choices: books, when: when("mix")});
        if (authors.length > 0)
            made.push({id: "manner_authors", type: "multi", label: say("Which authors?"), value: [], choices: authors, when: when("mix")});
        return made.concat(parts(begun, authors, when), [
            {id: "manner_count", type: "number", label: say("How many books?"), min: 1, max: Blend.AT_RANDOM, value: 1,
             help: say("More than one are blended."), when: when("random")},
            {id: "manner_surprise", type: "toggle", label: say("Keep it a surprise until the end"), value: false,
             help: say("Nothing says which were picked until the last page of the story."), when: when("random")}
        ]);
    }

    // What a note of Blend's or of a random pick says.
    function note(one) {
        if (one.kind === "unread")
            return say("%1 is not read far enough to tell how it is written, so it is left out. Reading further helps.", one.source);
        if (one.kind === "untold")
            return say("%1 tells nothing yet of the part \"%2\", so that is left to the story. Reading further may help, as may having Omabook describe how it is written, or saying the tone yourself under Tone.",
                       one.source, say(PARTS[one.part][1]));
        if (one.kind === "few")
            return say("Only %1 of the books you have begun tell enough, so the pick holds no more.", one.count);
        return say("Not all of them are told in the same person and tense. The blend takes what most of the words share, or leaves it to the story; \"Point of view and tense from\" settles it.");
    }

    // The form shown before a story starts with a manner: what was picked at
    // random, with Pick again, or what could not be had as asked.
    function review(drafted) {
        const found = drafted.found, random = !!drafted.seed;
        const picked = !random ? [] : found.books.map(function (book) {
            const by = Util.list(book.authors).join(", ");
            return by ? say("\"%1\" by %2", book.title, by) : say("\"%1\"", book.title);
        });
        const intro = picked.concat(found.notes.map(note), [say("Storyteller takes how they are written and nothing else: no name, sentence, place or plot of theirs.")],
                                    random ? [say("From the command line, the seed %1 repeats this pick.", drafted.seed)] : []).join("\n\n");
        if (!random)
            return {title: say("Before it starts"), accept: say("Start Writing"), intro: intro, fields: []};
        return {title: say("Picked at random"), accept: say("Continue"), intro: intro, fields: [
            {id: "next", type: "choice", label: say("And now?"), value: "start", choices: [
                {value: "start", label: say("Start writing with these")},
                {value: "again", label: say("Pick again"), help: say("Another pick from the books you have begun.")}
            ]}
        ]};
    }

    // The line said once the skill is made.
    function made(skill, drafted) {
        if (drafted.surprise)
            return say("Made a skill from a surprise pick. The last page of the story says what it was.");
        return [say("Made the skill \"%1\". Technique only.", skill.name)].concat(drafted.found.notes.map(note)).join(" ");
    }

    return {fields: fields, review: review, made: made};
})();
