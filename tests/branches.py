"""A branch of a story, and its timeline in Omabook's chronology (#5).

Steps of tests/run.py: the story they are given is branched, and the
chronology is read as `omabook chronology` tells it, both with everything
known and cut where the reader is.
"""

from bench import names


def lanes(bench, *arguments):
    """The chronology's lanes by the timeline's name: its [(event, shared)] and where it splits off."""
    found = {}
    for part in bench.json("chronology", *arguments)["parts"]:
        for lane in part["lanes"]:
            items = [(item["name"], bool(item.get("shared"))) for item in lane["items"]]
            found[lane["timeline"]["name"]] = {"items": items, "split": lane.get("branch")}
    return found


def events(bench):
    return sorted(node["name"] for node in bench.json("graph", "show")["nodes"] if node["kind"] == "event")


def event(title, chapter):
    return f"Weight {chapter} turns out false ({title}, chapter {chapter})"


def labels(bench, book):
    fields = {field["id"]: field for field in bench.ok("branchForm", book)["fields"]}
    assert list(fields) == ["difference", "chapter"], fields
    chapter = fields["chapter"]
    return chapter["value"], [(choice["value"], choice["label"]) for choice in chapter["choices"]]


def check(bench, step, ctx):
    """Branches the story; answers the branch's book and id."""
    asking(bench, step, ctx)
    made = branching(bench, step, ctx)
    splitting(bench, step, ctx, made)
    reading(bench, step, ctx, made)
    again(bench, step, ctx, made)
    return made


def asking(bench, step, ctx):
    parent = bench.story(ctx["story"])
    assert not events(bench) and "timeline" not in parent, "a story that never branched puts nothing in the general graph"
    assert parent["chapters"][1]["record"]["event"] == "Weight 2 turns out false"

    # The form the command puts: the chapter in hand, and each one before by what happens in it.
    bench.omabook("progress", ctx["book"], "--section", 1, "--fraction", 0.9)
    value, offered = labels(bench, ctx["book"])
    assert value == "2" and offered == [(str(n), f"After: Weight {n} turns out false") for n in (1, 2, 3, 4)], offered
    bench.control()
    asked = bench.run("command:story-branch", {"book": ctx["book"], "place": "reader"})
    assert not asked.get("error") and bench.tasks() == [], "with no window the form is answered null, and nothing is written"
    step("branching asks where the story splits off, naming what happens in each chapter read")


def branching(bench, step, ctx):
    story_id, plan = ctx["story"], ctx["plan"]
    bench.control()
    made = bench.ok("branch", ctx["book"], "What if she burns the ledger?", 2)
    fork_book, fork_id = made["book"], made["story"]
    fork, parent = bench.story(fork_id), bench.story(story_id)
    assert bench.tasks() == ["replan", "chapter", "revise", "update"], bench.tasks()
    assert "What if she burns the ledger?" in bench.calls()[0]["prompt"]
    assert '"event":' in bench.calls()[3]["prompt"], "the chapter's event is asked for with what it established"
    assert fork["lineage"]["kind"] == "fork" and fork["lineage"]["story"] == story_id and fork["lineage"]["chapter"] == 2
    assert fork["lineage"]["difference"] == "What if she burns the ledger?" and fork["title"] == "The Glass Tithe: The Other Door"
    assert fork["lineage"]["at"] == "Weight 2 turns out false"
    assert [chapter["text"] for chapter in fork["chapters"][:2]] == [chapter["text"] for chapter in parent["chapters"][:2]]
    assert len(fork["chapters"]) == 3 and fork["chapters"][2]["number"] == 3 and len(parent["chapters"]) == 4
    copied(bench, fork, fork_id, plan)
    listed = {entry["id"]: entry for entry in bench.json("list")}
    assert listed[fork_book]["identifiers"]["storyteller"] == fork_id and listed[fork_book]["title"] == fork["title"]
    assert "A branch of" in bench.json("show", fork_book)["description"]
    assert bench.json("progress", fork_book)["section"] == 2, "a branch opens at the first chapter that is its own"
    assert bench.json("progress", ctx["sequel_book"])["section"] == 0
    assert [skill["id"] for skill in fork["skills"]] == [skill["id"] for skill in parent["skills"]], "a branch is written as its parent was"
    step("a branch is a new book: the chapters up to there, both graphs copied and cut back, its lineage kept")

    value, offered = labels(bench, fork_book)
    assert value == "3" and offered[1:] == [("2", "After: Weight 2 turns out false"), ("3", "After chapter 3")], offered
    step("a chapter not finished is offered by its number, not by what happens in it")
    return fork_book, fork_id


def copied(bench, fork, fork_id, plan):
    """The branch's world: the parent's two graphs copied and cut back to the split."""
    assert fork["world"]["seen"] == "world:" + fork_id and fork["world"]["plan"] == "world:" + fork_id + ":plan"
    seen, planned = names(bench.scope(fork["world"]["seen"])), names(bench.scope(fork["world"]["plan"]))
    assert "Weight of chapter 2" in seen and "Weight of chapter 3" not in seen, seen
    assert "Weight of chapter 4" not in planned and "Weight of chapter 2" in planned and "Ilse Marrow" in planned
    assert "Weight of chapter 4" in names(bench.scope(plan)), "the parent's world is untouched"


def splitting(bench, step, ctx, made):
    parent, fork = bench.story(ctx["story"]), bench.story(made[1])
    title, other = parent["title"], fork["title"]
    first = [chapter["happening"]["name"] for chapter in parent["chapters"][:2]]
    assert first == [event(title, 1), event(title, 2)], first
    assert [chapter["happening"] for chapter in fork["chapters"][:2]] == [chapter["happening"] for chapter in parent["chapters"][:2]]
    assert fork["timeline"]["from"] == [parent["timeline"]["line"]] and parent["timeline"]["from"] == []
    whole = lanes(bench, "--whole")
    assert set(whole) == {title, other} and whole[title]["split"] is None, whole
    assert whole[title]["items"] == [(event(title, n), False) for n in (1, 2, 3, 4)], "what was read of it, and nothing of the branch"
    split = whole[other]["split"]
    assert split["from_name"] == title and split["at_name"] == event(title, 2), split
    revealed = split["revealed"]
    assert (revealed["book"], revealed["section"], revealed["fraction"]) == (made[0], 2, 0), revealed
    assert whole[other]["items"] == [(event(title, 1), True), (event(title, 2), True)], "its own chapter is not read yet"
    assert not [node for node in bench.json("graph", "show")["nodes"] if node["name"] == "Real history"]
    step("the branch's timeline splits off its parent's at the chapter's event, which both share")


def reading(bench, step, ctx, made):
    book, story_id = ctx["book"], ctx["story"]
    title, other = bench.story(story_id)["title"], bench.story(made[1])["title"]
    bench.control()
    bench.ok("settings", {"write_ahead": False})
    bench.turn(made[0], made[1], 2, 0.9)
    bench.turn(book, story_id, 3, 0.9)
    assert bench.tasks() == []
    whole, read = lanes(bench, "--whole"), lanes(bench)
    own = bench.story(made[1])["chapters"][2]["happening"]["name"]
    assert own == event(other, 3), own
    assert whole[title]["items"] == [(event(title, n), False) for n in (1, 2, 3, 4)], whole[title]
    assert whole[other]["items"] == [(event(title, 1), True), (event(title, 2), True), (own, False)], whole[other]
    assert read == whole, (read, whole)
    step("what happens after the split goes on the branch's own timeline as it is read, and the parent's on the parent's")

    # Cut at a place: up to the second chapter of the first book. The other book is cut where it was read to.
    early = lanes(bench, book, "--upto", 1, "--fraction", 0.6)
    assert early[title]["items"] == [(event(title, 1), False), (event(title, 2), False)], early
    assert early[other]["items"] == [(event(title, 1), True), (event(title, 2), True)], early
    step("the timeline is told no further than the reader has read")


def again(bench, step, ctx, made):
    """A branch of the branch, from a chapter the two older ones share."""
    parent, fork = bench.story(ctx["story"]), bench.story(made[1])
    title, other = parent["title"], fork["title"]
    before = lanes(bench, "--whole")
    bench.control()
    deeper = bench.ok("branch", made[0], "What if the ferryman speaks?", 1)
    bench.ok("settings", {"write_ahead": True})
    third = bench.story(deeper["story"])
    whole = lanes(bench, "--whole")
    split = whole[third["title"]]["split"]
    assert split["from_name"] == other and split["at_name"] == event(title, 1), split
    assert whole[third["title"]]["items"] == [(event(title, 1), True)], whole[third["title"]]
    assert whole[other]["split"]["at_name"] == event(title, 2)
    assert third["timeline"]["from"] == [fork["timeline"]["line"], parent["timeline"]["line"]]
    bench.ok("removeStory", deeper["book"])
    assert lanes(bench, "--whole") == before
    # What is on the timelines is not taken for somebody else's invention.
    forbidden = [entry["name"] for entry in bench.ok("forbiddenNames")]
    assert not [name for name in forbidden if "turns out false" in name], forbidden
    step("a branch branches again, and removing it takes only what was its own from the timelines")


def gone(bench, step):
    """After every story of the world is removed, nothing of theirs is on a timeline."""
    left = []
    for part in bench.json("chronology", "--whole")["parts"]:
        left += [item["name"] for item in part["unplaced"]]
        for lane in part["lanes"]:
            left += [lane["timeline"]["name"]] + [item["name"] for item in lane["items"]]
    assert not [name for name in left if "Glass" in name], left
    step("removing the stories takes their events and timelines out of the chronology")
    apart(bench, step)


def apart(bench, step):
    """A branch in another top-level collection than its parent: Omabook keeps their graphs apart."""
    bench.control()
    bench.ok("settings", {"write_ahead": False})
    made = bench.ok("startStory", "a story kept on a shelf of its own")
    bench.omabook("collections", "add", "Apart")
    bench.omabook("collections", "include", "Apart", made["book"])
    bench.omabook("progress", made["book"], "--section", 0, "--fraction", 0.9)
    answer = bench.run("branch", made["book"], "Elsewhere.", 1)
    assert not answer.get("error") and answer["result"]["chapter"] == 2, answer
    assert "same top-level collection" in " ".join(answer["said"]), answer["said"]
    title = bench.story(answer["result"]["story"])["title"]
    drawn = lanes(bench, "--whole")
    assert not (drawn.get(title) or {}).get("split"), drawn
    for book in (answer["result"]["book"], made["book"]):
        bench.ok("removeStory", book)
    bench.ok("settings", {"write_ahead": True})
    step("a branch in another top-level collection is written all the same, and the reader is told why no split is drawn")
