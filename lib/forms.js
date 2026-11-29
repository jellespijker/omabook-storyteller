// The forms Storyteller puts to the reader, as omabook.ui.form takes them:
// the one that starts a story from the shelf, and the one that asks where a
// story splits off.
var Forms = (function () {
    "use strict";

    // The stories a new one can be linked to: those with a chapter, newest first.
    function toldStories() {
        return Stories.all().filter(function (story) { return story.chapters.length > 0; })
            .sort(function (a, b) { return a.created < b.created ? 1 : -1; });
    }

    // A skill as a box to tick, grouped by its kind ("Style", "Craft"); an
    // Omabook that has no groups shows the boxes in one block.
    function skillChoice(skill) {
        return {value: skill.id, label: skill.title, help: skill.description,
                group: skill.kind.charAt(0).toUpperCase() + skill.kind.slice(1)};
    }

    // The form, as omabook.ui.form takes it. Where the story lives is offered
    // only when there are stories to link it to; a sequel only to one that has
    // ended. A field that doesn't apply to the choice is hidden (`when`).
    // `ticked` are the skills ticked to start with; the defaults when left out.
    function story(ticked) {
        const told = toldStories(), linked = ["world", "sequel", "branch"];
        const fields = [
            {id: "wish", type: "textarea", label: "What should it be?",
             help: "A mood, a kind of story, a what-if. Leave it empty to be surprised."}
        ];
        if (told.length > 0) {
            const where = [{value: "new", label: "A world of its own", help: "A new world, new people, a new plot."},
                           {value: "world", label: "A new story in the world of one of yours",
                            help: "The world as you know it from that book, new people and a new plot. Nothing it established is contradicted, and nothing it hasn't shown you is given away."}];
            if (told.some(function (story) { return story.ended; }))
                where.push({value: "sequel", label: "A sequel to one that has ended", help: "The same world, later: what that book left behind, and a new plot."});
            where.push({value: "branch", label: "A branch of one, from a chapter", help: "The chapters up to there, and from there it goes another way."});
            fields.push({id: "where", type: "choice", label: "Where does it live?", value: "new", choices: where});
            fields.push({id: "story", type: "choice", label: "Which story?", when: {where: linked},
                         choices: told.map(function (story) {
                             return {value: story.id, label: story.title,
                                     help: story.chapters.length + (story.chapters.length === 1 ? " chapter" : " chapters") + (story.ended ? ", ended" : ", still being written")};
                         })});
            fields.push({id: "chapter", type: "number", label: "Branch from chapter", min: 1, value: 1, when: {where: "branch"},
                         max: Math.max.apply(null, told.map(function (story) { return story.chapters.length; })),
                         help: "It keeps the chapters up to this one, splits off after what happens in it, and goes its own way."});
        }
        const notBranch = told.length > 0 ? {where: ["new", "world", "sequel"]} : undefined;
        function only(field) {
            if (notBranch)
                field.when = notBranch;
            return field;
        }
        fields.push(only({id: "skills", type: "multi", label: "Write it with", value: ticked || Config.get("skills"),
                          choices: Skills.all().map(skillChoice),
                          help: "Skills shape how the story is written. None: the house style. A sequel or a story in another's world is written as that one was unless you choose."}));
        fields.push(only({id: "pov", type: "choice", label: "Point of view", value: "story",
                          choices: [{value: "story", label: "Let the story decide"}, {value: "first", label: "First person"},
                                    {value: "third", label: "Close third person"}],
                          help: "A skill that sets the point of view goes first."}));
        fields.push({id: "tone", type: "text", label: "Tone", placeholder: "Warm, eerie, wry, tender…",
                     help: "Empty: the story finds its own."});
        fields.push(only({id: "chapters", type: "number", label: "Chapters", min: 2, max: 60, value: Config.get("chapters"),
                          help: "Where the plan aims; steering can change it."}));
        fields.push(only({id: "words", type: "number", label: "Words a chapter", min: 150, max: 6000, step: 50,
                          value: Math.round(Config.get("chapter_words") / 50) * 50, help: "The biggest lever on what a story costs."}));
        return {title: "Write a new story", accept: "Start Writing", fields: fields,
                intro: "Storyteller writes it for you, with the AI set up in Omabook: an original story, with no people, places or plots from other books. Chapter one is ready in a few minutes; the rest are written as you read."};
    }

    // Where a branch of a story splits off: after what happens in a chapter
    // the reader has been in. An event they have not read to is not named.
    function branch(bookId) {
        const mine = Stories.own(bookId, "branched"), story = mine.story;
        const current = Math.max(1, Math.min(story.chapters.length, Stories.place(mine.book.id).section + 1));
        const furthest = Math.max(current, Math.min(story.chapters.length, story.reached || 0));
        const choices = story.chapters.slice(0, furthest).map(function (chapter) {
            const read = chapter.number <= story.revealed;
            return {value: String(chapter.number), label: read ? "After: " + Timeline.eventOf(chapter) : "After chapter " + chapter.number,
                    help: "Chapter " + chapter.number + ", \"" + chapter.title + "\"" + (read ? "." : ", which you have not finished.")};
        });
        return {title: "Branch \"" + story.title + "\"", accept: "Branch",
                intro: "A new book with the chapters up to the split, which goes another way from there. The original stays as it is.",
                fields: [
                    {id: "difference", type: "text", label: "How should it go differently from there?", placeholder: "What changes. Empty: somewhere else."},
                    {id: "chapter", type: "choice", label: "Where does it split off?", value: String(current), choices: choices}
                ]};
    }

    return {story: story, branch: branch};
})();
