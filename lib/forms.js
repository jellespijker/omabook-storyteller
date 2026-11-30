// The forms Storyteller puts to the reader, as omabook.ui.form takes them:
// the one that starts a story from the shelf, and the one that asks where a
// story splits off.
var Forms = (function () {
    "use strict";

    const say = Words.say;

    // The stories a new one can be linked to: those with a chapter, newest first.
    function toldStories() {
        return Stories.all().filter(function (story) { return story.chapters.length > 0; })
            .sort(function (a, b) { return a.created < b.created ? 1 : -1; });
    }

    // How far a story is: "3 chapters, ended".
    function chaptersOf(story) {
        const one = story.chapters.length === 1;
        const how = story.ended ? (one ? "%1 chapter, ended" : "%1 chapters, ended")
            : (one ? "%1 chapter, still being written" : "%1 chapters, still being written");
        return say(how, story.chapters.length);
    }

    // A skill as a box to tick, grouped by its kind ("Style", "Craft"); an
    // Omabook that has no groups shows the boxes in one block.
    function skillChoice(skill) {
        // A skill of the reader's own has no translation, and keeps its words.
        const own = skill.source === "own";
        return {value: skill.id, label: own ? skill.title : say(skill.title), help: own ? skill.description : say(skill.description),
                group: say(skill.kind.charAt(0).toUpperCase() + skill.kind.slice(1))};
    }

    // The form, as omabook.ui.form takes it. Where the story lives is offered
    // only when there are stories to link it to; a sequel only to one that has
    // ended. A field that doesn't apply to the choice is hidden (`when`).
    // `ticked` are the skills ticked to start with; the defaults when left out.
    function story(ticked) {
        const told = toldStories(), linked = ["world", "sequel", "branch"];
        const fields = [
            {id: "wish", type: "textarea", label: say("What should it be?"),
             help: say("A mood, a kind of story, a what-if. Leave it empty to be surprised.")}
        ];
        if (told.length > 0) {
            const where = [{value: "new", label: say("A world of its own"), help: say("A new world, new people, a new plot.")},
                           {value: "world", label: say("A new story in the world of one of yours"),
                            help: say("The world as you know it from that book, new people and a new plot. Nothing it established is contradicted, and nothing it hasn't shown you is given away.")}];
            if (told.some(function (story) { return story.ended; }))
                where.push({value: "sequel", label: say("A sequel to one that has ended"), help: say("The same world, later: what that book left behind, and a new plot.")});
            where.push({value: "branch", label: say("A branch of one, from a chapter"), help: say("The chapters up to there, and from there it goes another way.")});
            fields.push({id: "where", type: "choice", label: say("Where does it live?"), value: "new", choices: where});
            fields.push({id: "story", type: "choice", label: say("Which story?"), when: {where: linked},
                         choices: told.map(function (story) {
                             return {value: story.id, label: story.title, help: chaptersOf(story)};
                         })});
            fields.push({id: "chapter", type: "number", label: say("Branch from chapter"), min: 1, value: 1, when: {where: "branch"},
                         max: Math.max.apply(null, told.map(function (story) { return story.chapters.length; })),
                         help: say("It keeps the chapters up to this one, splits off after what happens in it, and goes its own way.")});
        }
        const notBranch = told.length > 0 ? {where: ["new", "world", "sequel"]} : undefined;
        function only(field) {
            if (notBranch)
                field.when = notBranch;
            return field;
        }
        fields.push.apply(fields, MannerFields.fields(notBranch));
        fields.push(only({id: "skills", type: "multi", label: say("Write it with"), value: ticked || Config.get("skills"),
                          choices: Skills.all().map(skillChoice),
                          help: say("Skills shape how the story is written. None: the house style. A sequel or a story in another's world is written as that one was unless you choose.")}));
        fields.push(only({id: "pov", type: "choice", label: say("Point of view"), value: "story",
                          choices: [{value: "story", label: say("Let the story decide")}, {value: "first", label: say("First person")},
                                    {value: "third", label: say("Close third person")}],
                          help: say("A skill that sets the point of view goes first.")}));
        fields.push({id: "tone", type: "text", label: say("Tone"), placeholder: say("Warm, eerie, wry, tender…"),
                     help: say("Empty: the story finds its own.")});
        fields.push(only({id: "chapters", type: "number", label: say("Chapters"), min: 2, max: 60, value: Config.get("chapters"),
                          help: say("Where the plan aims; steering can change it.")}));
        fields.push(only({id: "words", type: "number", label: say("Words a chapter"), min: 150, max: 6000, step: 50,
                          value: Math.round(Config.get("chapter_words") / 50) * 50, help: say("The biggest lever on what a story costs.")}));
        return {title: say("Write a new story"), accept: say("Start Writing"), fields: fields,
                intro: say("Storyteller writes it for you, with the AI set up in Omabook: an original story, with no people, places or plots from other books. Chapter one is ready in a few minutes; the rest are written as you read.")};
    }

    // Where a branch of a story splits off: after what happens in a chapter
    // the reader has been in. An event they have not read to is not named.
    function branch(bookId) {
        const mine = Stories.own(bookId, "branched"), story = mine.story;
        const current = Math.max(1, Math.min(story.chapters.length, Stories.place(mine.book.id).section + 1));
        const furthest = Math.max(current, Math.min(story.chapters.length, story.reached || 0));
        const choices = story.chapters.slice(0, furthest).map(function (chapter) {
            const read = chapter.number <= story.revealed;
            return {value: String(chapter.number), label: read ? say("After: %1", Timeline.eventOf(chapter)) : say("After chapter %1", chapter.number),
                    help: say(read ? "Chapter %1, \"%2\"." : "Chapter %1, \"%2\", which you have not finished.", chapter.number, chapter.title)};
        });
        return {title: say("Branch \"%1\"", story.title), accept: say("Branch"),
                intro: say("A new book with the chapters up to the split, which goes another way from there. The original stays as it is."),
                fields: [
                    {id: "difference", type: "text", label: say("How should it go differently from there?"), placeholder: say("What changes. Empty: somewhere else.")},
                    {id: "chapter", type: "choice", label: say("Where does it split off?"), value: String(current), choices: choices}
                ]};
    }

    // The form that starts a story, put to Omabook and its answer left alone:
    // Omabook checks a form before drawing it, and throws when it can't be drawn.
    function check() {
        return omabook.ui.form(story()).then(function () { return null; });
    }

    return {story: story, branch: branch, check: check};
})();
