// A story that branches, in Omabook's chronology.
//
// Omabook keeps timelines that branch (its ADR 0015): a branch is the same
// as another timeline up to an event, and its own after it. A story that
// was branched, and each branch of it, has its book's timeline with one
// event a chapter, the one the chapter turns on. The branch's timeline
// splits off its parent's at the event of the last chapter the two share:
// the events up to there are the parent's, shown on both, and what happens
// after goes on the branch's own. Nothing is put on real history, or on
// the timeline of any other book.
//
// These are the only things Storyteller writes in the general graph, and
// only for stories that branch. Each is marked as met in its book at the
// chapter that shows it, so Omabook shows it to a reader no earlier. A
// story that was never branched puts nothing there.
//
// A story keeps what it put there, since a name must stay the name it was:
//   story.timeline         {line: {id, name}, from: [its ancestors' lines]}
//   chapter.happening      {id, name}: the chapter's event; a branch has the
//                          parent's for the chapters they share
//
// Omabook has branching timelines from 0.4.1. With an older one a branch is
// a book as before, and nothing here fails.
var Timeline = (function () {
    "use strict";

    // How far into its chapter an event is revealed, as the world is
    // (reading.js).
    const SHOWN_AT = 0.5;

    function available() { return typeof omabook.graph.branch === "function"; }

    // What a chapter turns on, in words; its title where the chapter was
    // written before events were noted.
    function eventOf(chapter) { return Util.text(chapter.record && chapter.record.event) || chapter.title; }

    function isFork(story) { return !!story.lineage && story.lineage.kind === "fork"; }

    // Whether what was kept of a node still is that node: numbers are one
    // library's, and a reader can remove a node.
    function still(kept, kind) {
        const node = kept ? omabook.graph.node(kept.id) : null;
        return !!node && node.kind === kind && node.name === kept.name;
    }

    // The timeline of a story's book, marked as met on its first page, so
    // that no other book of the same title takes it for its own.
    function lineOf(story, bookId) {
        const kept = (story.timeline || {}).line;
        const id = still(kept, "timeline") ? kept.id : omabook.graph.timeline(bookId);
        const name = omabook.graph.node(id).name;
        omabook.graph.upsert({kind: "timeline", name: name, book: bookId, section: 0, fraction: 0});
        return {id: id, name: name};
    }

    // The name a chapter's event has in the graph, which tells apart the
    // events of stories that share a title.
    function nameOf(story, chapter) {
        const twin = Stories.all().some(function (other) { return other.id !== story.id && other.title === story.title; });
        return eventOf(chapter) + " (" + story.title + (twin ? " " + story.id.slice(-4) : "") + ", chapter " + chapter.number + ")";
    }

    // Where a chapter's event is revealed. One the reader branches at before
    // finishing the chapter is revealed where they are in it.
    function placeOf(story, chapter, bookId) {
        const at = Stories.place(bookId), here = chapter.number > story.revealed && at.section === chapter.number - 1;
        return {book: bookId, section: chapter.number - 1, fraction: here ? Math.min(at.fraction, SHOWN_AT) : SHOWN_AT};
    }

    // One chapter's event, on the story's timeline and after the one before.
    function put(story, chapter, bookId, line, before) {
        const name = chapter.happening ? chapter.happening.name : nameOf(story, chapter);
        const place = placeOf(story, chapter, bookId);
        const id = omabook.graph.upsert(Object.assign({kind: "event", name: name, summary: Util.clip(chapter.summary, 400),
                                                       data: {storyteller: story.id}}, place));
        omabook.graph.link(id, line.id, "on", place);
        if (before)
            omabook.graph.link(before.id, id, "before", place);
        chapter.happening = {id: id, name: name};
        return chapter.happening;
    }

    // The story a branch is of, with its book, while both are there.
    function parentOf(story) {
        if (!isFork(story) || !Stories.exists(story.lineage.story))
            return null;
        const parent = Stories.load(story.lineage.story), book = Stories.bookOf(parent);
        return book ? {story: parent, book: book.id} : null;
    }

    // Splits the branch's timeline off its parent's, revealed on the first
    // page that is the branch's own. Omabook keeps the two books' graphs
    // apart when they are in different top-level collections; then there is
    // no split to draw, and why is answered.
    function split(line, from, at, bookId, section) {
        try {
            omabook.graph.branch({timeline: line.id, from: from.id, at: at.id, book: bookId, section: section, fraction: 0});
            return "";
        } catch (error) {
            return error.message;
        }
    }

    // Gives a branch its parent's events for the chapters they share. One the
    // parent has since written anew stays the branch's: its text is the old one.
    function share(story, parent, shared) {
        parent.chapters.slice(0, shared).forEach(function (chapter, index) {
            const mine = story.chapters[index].happening, theirs = chapter.happening;
            if (theirs && (!mine || mine.name === theirs.name))
                story.chapters[index].happening = theirs;
        });
    }

    // Brings a story's timeline up to chapter `upTo` or what was read of it,
    // whichever is further, and its parent's up to the split first. Answers
    // {line, problem}, with every chapter's `happening` kept in the story.
    function sync(story, bookId, upTo) {
        const was = JSON.stringify(story);
        const last = Math.min(story.chapters.length, Math.max(upTo, story.revealed));
        const line = lineOf(story, bookId), shared = isFork(story) ? story.lineage.chapter : 0;
        const parent = parentOf(story);
        let from = null, problem = "", before = null, ancestors = (story.timeline || {}).from || [];
        if (parent) {
            from = sync(parent.story, parent.book, shared);
            share(story, parent.story, shared);
            ancestors = [from.line].concat(parent.story.timeline.from);
            const at = story.chapters[shared - 1].happening;
            problem = split(line, from.line, at, bookId, shared);
            before = problem ? null : at;
        }
        story.chapters.slice(shared, last).forEach(function (chapter) {
            before = put(story, chapter, bookId, line, before);
        });
        story.timeline = {line: line, from: ancestors};
        if (JSON.stringify(story) !== was)
            Stories.save(story);
        return {line: line, problem: problem || (from ? from.problem : "")};
    }

    // Brings a story's timeline up to date; null where there is nothing to
    // do or it could not be done. A timeline that can't be kept must never
    // stop a chapter.
    function keep(storyId) {
        try {
            const story = Stories.load(storyId), book = story ? Stories.bookOf(story) : null;
            if (!available() || !book)
                return null;
            const made = sync(story, book.id, 0);
            if (made.problem)
                omabook.log("The timeline of \"" + story.title + "\" could not be branched: " + made.problem);
            return made;
        } catch (error) {
            omabook.log("The timeline could not be brought up to date: " + error.message);
            return null;
        }
    }

    // Keeps up with the reader: called when more of a story was revealed.
    // Only a story that was branched, or is a branch, has a timeline.
    function read(story, revealed) {
        if (revealed && (story.timeline || isFork(story)))
            keep(story.id);
    }

    // A branch that was just written: its timeline splits off its parent's.
    function branched(storyId) {
        const made = keep(storyId);
        if (made && made.problem)
            omabook.say("The branch is written, but Omabook can't show where it splits off: put both books in the same "
                        + "top-level collection, and it is drawn as you read on.");
    }

    // Takes what removed stories put on timelines out of the graph, but for
    // what the stories that stay share with them.
    function drop(removed) {
        if (!available())
            return;
        const used = {};
        Stories.all().forEach(function (story) {
            nodesOf(story).forEach(function (node) { used[node.kept.id] = true; });
        });
        removed.forEach(function (story) {
            nodesOf(story).forEach(function (node) {
                if (!used[node.kept.id] && still(node.kept, node.kind))
                    omabook.graph.remove(node.kept.id);
            });
        });
    }

    // Every node a story's timeline is made of, its ancestors' included.
    function nodesOf(story) {
        const timeline = story.timeline;
        const lines = timeline ? [timeline.line].concat(timeline.from) : [];
        return lines.map(function (line) { return {kind: "timeline", kept: line}; })
            .concat(story.chapters.filter(function (chapter) { return chapter.happening; })
                .map(function (chapter) { return {kind: "event", kept: chapter.happening}; }));
    }

    return {eventOf: eventOf, read: read, branched: branched, drop: drop};
})();
