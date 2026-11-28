// What each JSON answer of the model must hold to be used, one function per
// request. Ai asks again when a shape throws, with its message as the reason.
var Shapes = (function () {
    "use strict";

    function shapeWorld(answer) {
        if (!Util.text(answer.title))
            throw new Error("it has no title");
        answer.places = Ai.named(answer.places, 2, "places");
        answer.groups = Ai.named(answer.groups, 1, "groups");
        answer.rules = Ai.named(answer.rules, 1, "rules");
        answer.history = Ai.named(answer.history, 0, "events");
        return answer;
    }

    function shapeCast(answer) {
        answer.characters = Ai.named(answer.characters, 3, "characters");
        return answer;
    }

    // Beats in order, numbered without gaps from `from`, each with the
    // fields a chapter is written from.
    function beats(value, from, least) {
        const list = Util.list(value).filter(function (beat) { return beat !== null && typeof beat === "object"; })
            .sort(function (a, b) { return (Number(a.chapter) || 0) - (Number(b.chapter) || 0); });
        if (list.length < least)
            throw new Error("it plans " + list.length + " chapters, and at least " + least + " are needed");
        return list.map(function (beat, index) {
            const made = {chapter: from + index, title: Util.text(beat.title), pov: Util.text(beat.pov), goal: Util.text(beat.goal),
                          events: Util.text(beat.events), seeds: Util.text(beat.seeds), turn: Util.text(beat.turn)};
            // The scenes, each with a goal, what is in the way, and how it
            // comes out; and the question the chapter leaves open.
            const scenes = Util.list(beat.scenes).filter(function (scene) { return scene && typeof scene === "object"; }).slice(0, 6).map(function (scene) {
                return {goal: Util.text(scene.goal), conflict: Util.text(scene.conflict), outcome: Util.text(scene.outcome)};
            }).filter(function (scene) { return scene.goal || scene.conflict || scene.outcome; });
            if (scenes.length)
                made.scenes = scenes;
            if (Util.text(beat.hook))
                made.hook = Util.text(beat.hook);
            return made;
        });
    }

    function shapePlot(answer) {
        answer.threads = Ai.named(answer.threads, 1, "threads");
        answer.promises = Ai.named(answer.promises, 0, "promises");
        answer.twists = Ai.named(answer.twists, 1, "twists");
        answer.endings = Ai.named(answer.endings, 1, "endings");
        answer.beats = beats(answer.beats, 1, 2);
        answer.structure = Util.text(answer.structure);
        answer.arcs = Util.list(answer.arcs).filter(function (arc) { return arc && typeof arc === "object" && Util.text(arc.name); }).slice(0, 8).map(function (arc) {
            return {name: Util.text(arc.name), chapters: Util.list(arc.chapters).map(Number).filter(Boolean).slice(0, 2),
                    purpose: Util.text(arc.purpose), ends_with: Util.text(arc.ends_with)};
        });
        return answer;
    }

    // The editor's answer: the checks, and the edits that mend what they
    // found.
    function shapeRevise(answer) {
        const checks = answer.checks !== null && typeof answer.checks === "object" ? answer.checks : {};
        const edits = Util.list(answer.edits).filter(function (edit) {
            return edit && typeof edit.find === "string" && typeof edit.replace === "string" && edit.find.trim() !== "" && edit.find !== edit.replace;
        }).slice(0, 12);
        const tidy = {};
        Object.keys(checks).forEach(function (key) { tidy[key] = Util.clip(checks[key], 400); });
        return {checks: tidy, edits: edits.map(function (edit) { return {find: edit.find, replace: edit.replace, why: Util.text(edit.why)}; })};
    }

    function shapeSequel(answer) {
        if (!Util.text(answer.title))
            throw new Error("it has no title");
        answer.characters = Ai.named(answer.characters, 0, "characters");
        return shapePlot(answer);
    }

    function shapeUpdate(answer) {
        if (!Util.text(answer.summary))
            throw new Error("it has no summary");
        return {
            summary: Util.text(answer.summary),
            // What the chapter turns on, in a few words: where a branch may split off (timeline.js).
            event: Util.clip(Util.text(answer.event), 90),
            knows: Ai.named(answer.knows, 0, "things").map(function (thing) {
                return {kind: Util.text(thing.kind).toLowerCase() || "concept", name: thing.name, summary: Util.text(thing.summary),
                        aliases: Util.list(thing.aliases).map(Util.text).filter(Boolean)};
            }),
            relations: Util.list(answer.relations).filter(function (relation) {
                return relation && Util.text(relation.from) && Util.text(relation.to) && Util.text(relation.relation);
            }).map(function (relation) { return {from: Util.text(relation.from), to: Util.text(relation.to), relation: Util.text(relation.relation)}; }),
            seeds_planted: Util.list(answer.seeds_planted).map(Util.text).filter(Boolean),
            twists_paid: Util.list(answer.twists_paid).map(Util.text).filter(Boolean),
            promises_kept: Util.list(answer.promises_kept).map(Util.text).filter(Boolean),
            // Continuity, for the author's graph only (World.record).
            people: Util.list(answer.people).filter(function (person) { return person && Util.text(person.name); }).map(function (person) {
                return {name: Util.text(person.name), where: Util.text(person.where), learned: Util.text(person.learned),
                        wants_now: Util.text(person.wants_now), changed: Util.text(person.changed)};
            }),
            threads: Util.list(answer.threads).filter(function (thread) { return thread && Util.text(thread.name) && Util.text(thread.state); })
                .map(function (thread) { return {name: Util.text(thread.name), state: Util.text(thread.state)}; }),
            when: Util.text(answer.when),
            questions: Util.list(answer.questions).map(Util.text).filter(Boolean).slice(0, 6)
        };
    }

    return {world: shapeWorld, cast: shapeCast, beats: beats, plot: shapePlot, revise: shapeRevise, sequel: shapeSequel, update: shapeUpdate};
})();
