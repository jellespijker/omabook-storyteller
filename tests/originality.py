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

    # The model keeps naming somebody after the word: the story is written.
    bench.control(epithet="Hand")
    started = bench.run("startStory", "a harbour and its debts", "")
    assert not started.get("error"), started
    made = started["result"]
    assert made["chapter"] == 1, made
    assert bench.tasks().count("rename") == 2, bench.tasks()
    for task in ("world", "cast", "plot", "chapter", "revise", "rename"):
        asked = prompts(bench, task)
        told = asked[0].split(AVOID)
        assert len(told) == 2, (task, told)
        listed = told[1].split("): ")[1].split(".")[0].split(", ")
        assert listed == everyday(bench), (task, listed)
    assert "The cast is kept with the everyday words Hand." in "\n".join(started["log"]), started["log"]
    bench.ok("removeStory", made["book"], {"world": "all"})
    step("an everyday word that is a name is said beforehand, asked to be renamed, and never throws a cast away")

    # In a name, only a capital makes it that name: no request is spent on "a hired hand".
    bench.control(epithet="hired hand", lower=True)
    made = bench.ok("startStory", "a harbour and its debts", "")
    assert "rename" not in bench.tasks(), bench.tasks()
    bench.ok("removeStory", made["book"], {"world": "all"})

    # The full name, and what the reader forbids, are refused as before.
    for word, setting in (("Corwin Hand", []), ("Hand", ["Hand"])):
        bench.ok("settings", {"forbidden_names": setting})
        bench.control(epithet=word)
        failed = bench.run("startStory", "a harbour and its debts", "")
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
