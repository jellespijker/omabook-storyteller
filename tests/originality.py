"""What tests/run.py asks of the originality check: where the forbidden names come
from, and what it does with a name that is also an everyday word
(lib/ordinary.js). A word such as "Hand" never throws away a cast by itself, the
model is told to avoid it, and real names are refused as ever.
"""

AVOID = "Before you name anything:"


def collected(bench, step):
    forbidden = [entry["name"] for entry in bench.ok("forbiddenNames")]
    known = ("Vesper Quill", "Quillmaster", "Harrowgate", "Brass Orchard", "Mira Tolland", "Tolland", "Gandalf")
    for name in known:
        assert name in forbidden, (name, forbidden)
    assert "debts between friends" not in forbidden and "tidal mechanics" not in forbidden
    roses = "She rose early. Rose petals fell. He handed Vesper Quill the key in harrowgate."
    assert bench.ok("checkOriginality", roses) == ["Vesper Quill"]
    assert bench.ok("checkOriginality", "They sailed for Harrowgate at dawn.") == ["Harrowgate"]
    bench.ok("forbid", "Zorvath")
    assert bench.ok("checkOriginality", "They met Zorvath on the road.") == ["Zorvath"]
    bench.ok("allow", "Harrowgate")
    assert bench.ok("checkOriginality", "They sailed for Harrowgate at dawn.") == []
    bench.ok("settings", {"allowed_names": []})
    step("forbidden names come from the graph, the library, the built-in list and the reader's own")


def library(bench):
    """A made-up book of a made-up author, with a character called after a word and one Dutch book."""
    path = bench.scratch + "/The Ninth Seat.md"
    with open(path, "w") as file:
        file.write("# One\n\nThey called her the Hand, and nobody asked why.\n")
    bench.omabook("add", path)
    book = [one["id"] for one in bench.json("list") if one["title"] == "The Ninth Seat"][0]
    bench.omabook("set", book, "--authors", "Corwin Hand", "--language", "en")
    bench.omabook(
        "graph", "add", "--kind", "character", "--name", "the Hand", "--summary", "A king's fixer.", "--book", book, "--section", 0
    )
    bench.omabook("graph", "add", "--kind", "character", "--name", "Smid", "--summary", "A smith.", "--book", book, "--section", 0)
    for kind, name in (("character", "Raven"), ("place", "Mercy")):
        bench.omabook("graph", "add", "--kind", kind, "--name", name, "--summary", "", "--book", book, "--section", 0)
    bench.omabook("graph", "sync")
    return book


def everyday(bench):
    return sorted(one["name"] for one in bench.ok("forbiddenNames") if one["everyday"])


def prompts(bench, task):
    return [call["prompt"] for call in bench.calls() if call["task"] == task]


def everyday_words(bench, step):
    bench.control()
    book = library(bench)
    assert "Hand" in everyday(bench) and "Smid" not in everyday(bench), everyday(bench)
    # A Dutch book in the library: the everyday words of Dutch count too.
    bench.omabook("set", book, "--language", "dut")
    assert {"Hand", "Smid"} <= set(everyday(bench)) and "Corwin Hand" not in everyday(bench), everyday(bench)

    # German writes its nouns with a capital: there the word in a sentence is only a word.
    assert bench.ok("checkOriginality", "She took her Hand away.") == ["Hand"]
    bench.ok("settings", {"language": "German"})
    assert bench.ok("checkOriginality", "Sie nahm seine Hand.") == []
    bench.ok("settings", {"language": "English"})

    # Names that are somebody's, and not everyday words, are no more let go than before.
    assert "Raven" not in everyday(bench) and "Mercy" not in everyday(bench), everyday(bench)
    assert bench.ok("checkOriginality", "She met Raven at the Mercy gate.") == ["Raven", "Mercy"]

    def start(**how):
        bench.control(**how)
        return bench.run("startStory", "a harbour and its debts", "")

    def told(task):
        listed = prompts(bench, task)[0].split(AVOID)
        assert len(listed) == 2, (task, listed)
        return listed[1].split("): ")[1].split(".")[0].split(", ")

    # An everyday word inside a longer name is no name of anybody's: said beforehand, never asked about.
    for word in ("Hand of Winter", "hired hand"):
        started = start(epithet=word, lower=True)
        assert not started.get("error") and "rename" not in bench.tasks(), (word, started, bench.tasks())
        for task in ("world", "cast", "plot", "chapter", "revise"):
            assert told(task) == everyday(bench), (task, told(task))
        bench.ok("removeStory", started["result"]["book"], {"world": "all"})
    step("an everyday word is said beforehand, and inside a longer name nobody asks about it")

    # A name that is exactly the word is refused as any name is: renamed, or the cast is not kept.
    started = start(epithet="Hand")
    assert not started.get("error") and bench.tasks().count("rename") == 1, (started, bench.tasks())
    bench.ok("removeStory", started["result"]["book"], {"world": "all"})
    started = start(epithet="Hand", swap=True)
    assert "The cast was not kept" in started.get("error", "") and "Hand" in started["error"], started
    assert "plot" not in bench.tasks() and bench.tasks().count("rename") == 2, bench.tasks()
    for story in bench.ok("unfinished"):
        bench.ok("abandon", story["story"])
    step("a new name that is exactly an everyday word of the library's is renamed, and refuses the cast when it stays")

    # In running text it is asked about, and the page is kept when the model will not give it up.
    started = start(chapter_word="Hand", stubborn="Hand")
    assert not started.get("error") and bench.tasks().count("rename") == 2, (started, bench.tasks())
    assert "The chapter is kept with the everyday words Hand." in "\n".join(started["log"]), started["log"]
    bench.ok("removeStory", started["result"]["book"], {"world": "all"})
    step("an everyday word in the running text is asked about, and never throws a chapter away")

    # The full name of an author, and what the reader forbids, are refused as before.
    for word, setting in (("Corwin Hand", []), ("Hand", ["Hand"])):
        bench.ok("settings", {"forbidden_names": setting})
        failed = start(epithet=word, stubborn=word)
        error = failed.get("error", "")
        assert "The cast was not kept" in error and word in error, failed
        assert "plot" not in bench.tasks(), bench.tasks()
        for story in bench.ok("unfinished"):
            bench.ok("abandon", story["story"])
    bench.ok("settings", {"forbidden_names": []})
    bench.control()
    bench.omabook("remove", book)
    bench.omabook("graph", "sync")
    step("the full name of an author and a name the reader forbids still refuse the cast")
