"""Writing in a manner from the form of a new story: books, an author, a mix, or at random.

A step of tests/run.py, on every Omabook: tests/fake_style.js stands in for the
style profiles, so each source says exactly what is written here, and
tests/fake_ask.js answers the forms. The books' text, the names in the graph,
the library, the skills and the stories are Omabook's own.
"""

import contextlib
import json
import os
import shutil

import formchecks
import manner
from bench import NAME

# What each source says, so that a line of a skill shows whose it is.
WARM = {"tone": "warm", "voice": "plain", "pace": "brisk"}
BLEAK = {"tone": "bleak", "voice": "terse", "pace": "breathless"}
# Planted in one source's text, each takes a line that another source gives.
PHRASE = "Give direct speech a large share"
SHIP = "Wistful"
CHARACTER = "Lyrical"
FEN = "Dorian Vale"
GALE_NAMES = ["Odile", "Fenwright", "Isaura", "Quillon", "Gale Ledgers", "Ember Ferry", "Ottoline", "Marchbank", SHIP, CHARACTER]


def told(book, sentences, speech, told_in, words, **changes):
    person, tense = told_in
    made = manner.profile(book)
    made["measures"] = dict(
        made["measures"],
        words=sentences * 1000,
        sentences=1000,
        sentence_length={"mean": sentences, "histogram": []},
        dialogue_share=speech,
        point_of_view=person,
        tense=tense,
    )
    chapters = [
        dict(chapter, tone=[words["tone"]], voice=[words["voice"]], pace=words["pace"]) for chapter in made["described"]["chapters"]
    ]
    made["described"] = {"chapters": chapters, "turns": made["described"]["turns"]}
    made.update(changes)
    return made


@contextlib.contextmanager
def stood_in(bench, *scripts, data=None):
    """The scratch copy of the plugin with these test scripts included, and then as shipped."""
    main = os.path.join(bench.plugin, "main.js")
    with open(main, encoding="utf-8") as file:
        shipped = file.read()
    included = "".join(f'omabook.include("{script}");\n' for script in scripts)
    for script in scripts:
        shutil.copy(os.path.join(os.path.dirname(__file__), script), bench.plugin)
    fake = os.path.join(bench.plugin, "data", "fake-style.json")
    if data is not None:
        with open(fake, "w") as file:
            json.dump(data, file)
    with open(main, "w", encoding="utf-8") as file:
        file.write(shipped.replace("Manner.register(", included + "Manner.register("))
    try:
        yield
    finally:
        with open(main, "w", encoding="utf-8") as file:
            file.write(shipped)
        for script in scripts:
            os.remove(os.path.join(bench.plugin, script))
        if data is not None:
            os.remove(fake)


def book(bench, title, author, text, status="read"):
    number = manner.add_book(bench, title, text, status=status)
    bench.omabook("set", number, "--authors", author)
    return number


def library(bench):
    """The sources, and those that must never be one."""
    books = {
        # Gives the blend; its text holds the phrase of a line only another gives.
        "gale": book(
            bench, "Gale Ledgers", "Isaura Quillon", f'# One\n\n"Wait," said Odile Fenwright.\n\nThey moored the {SHIP} at noon.\n'
        ),
        # Gives one part; its text holds a phrase of a line the first gives.
        "ember": book(bench, "Ember Ferry", "Ottoline Marchbank", f"# One\n\n{PHRASE}, her father said, and rowed on.\n"),
        "author": book(bench, "Cinder Almanac", "Peregrine Ashdown", "# One\n\nNobody came to the almanac stall.\n"),
        # Begun in the library, but with nothing a profile can tell.
        "short": book(bench, "Thin Pamphlet", "Brief Writer", "# One\n\nSo.\n"),
        # Never begun: its profile has numbers here that must go nowhere.
        "unread": book(bench, "Sealed Volume", "Hidden Hand", f"# One\n\n{FEN} waited.\n", status=""),
    }
    bench.omabook(
        "graph", "add", "--kind", "character", "--name", CHARACTER, "--summary", "A cooper.", "--book", books["gale"], "--section", 0
    )
    own = next(one["id"] for one in bench.json("list") if one["generated"] == NAME)
    bench.omabook("set", own, "--status", "read")
    books["own"] = own
    return books


def profiles(books):
    gale = told(books["gale"], 9, 0.38, ("third-close", "past"), WARM)
    ember = told(books["ember"], 30, 0.05, ("first", "present"), BLEAK)
    almanac = told(books["author"], 20, 0.2, ("second", "present"), dict(BLEAK, tone="comic", voice="wry", pace="slow"))
    short = told(books["short"], 9, 0.38, ("first", "past"), WARM)
    short["measures"] = dict(short["measures"], sentences=3)
    sealed = told(books["unread"], 14, 0.6, ("first", "past"), dict(WARM, tone="solemn"), begun=False)
    ours = told(books["own"], 40, 0.9, ("second", "mixed"), dict(WARM, tone="dreamlike", voice="ornate"))

    def author(name, *listed):
        return {"author": name, "language": "en", "books": list(listed), "measures": listed[0]["measures"], "described": None}

    return {
        "books": {
            str(books[key]): value
            for key, value in (
                ("gale", gale),
                ("ember", ember),
                ("author", almanac),
                ("short", short),
                ("unread", sealed),
                ("own", ours),
            )
        },
        "authors": {
            "Peregrine Ashdown": author("Peregrine Ashdown", almanac),
            "Storyteller": author("Storyteller", ours, almanac),
            "Hidden Hand": author("Hidden Hand", sealed),
        },
    }


def texts(bench, books):
    return [bench.omabook("text", books[key]).stdout for key in ("gale", "ember", "author")]


def skills_by_id(bench):
    return {skill["id"]: skill for skill in bench.ok("skills", True)}


def mixing(bench, step, books):
    whole = bench.ok("styleSkill", {"books": [books["gale"]], "parts": {"speech": books["ember"]}})
    body = manner.body_of(bench, whole)
    assert sorted(whole["books"]) == sorted([books["gale"], books["ember"]]), whole
    # Gale's sentences and person, Ember's speech.
    assert "around 9 words" in body and "third person, close" in body and "very little direct speech" in body, body
    assert "large share" not in body and "first person" not in body, body

    parts = {"prose": books["ember"], "view": "author:Peregrine Ashdown", "voice": f"book:{books['ember']}", "pace": books["gale"]}
    made = bench.ok("styleSkill", {"parts": parts})
    body = manner.body_of(bench, made)
    for line in (
        "30 words and more",
        "second person",
        "present tense",
        "voice be: terse",
        "tone be: bleak",
        "Keep the pace brisk",
        "climax",
    ):
        assert line in body, (line, body)
    assert "direct speech" not in body and "mostly in scene" not in body and "Step back" not in body, (
        "a part not asked for is nobody's: " + body
    )
    assert made["id"] != whole["id"] and sorted(made["books"]) == sorted([books["ember"], books["author"], books["gale"]]), made
    swapped = bench.ok("styleSkill", {"parts": dict(parts, prose=books["gale"], pace=books["ember"])})
    assert swapped["id"] != made["id"], "the same books taken apart another way are another skill"
    step("each part of a mix comes from its own source, ticked or not; what no source was asked for says nothing")

    blend = bench.ok("styleSkill", {"books": [books["gale"], books["unread"]], "authors": ["Peregrine Ashdown", "Hidden Hand"]})
    body = manner.body_of(bench, blend)
    assert sorted(blend["books"]) == sorted([books["gale"], books["author"]]), blend
    assert sorted(blend["unread"]) == ["Hidden Hand", "Sealed Volume"], blend
    assert "solemn" not in body, "nothing of a book that was not read: " + body
    # Persons differ: the blend takes what most of the words share.
    assert "second person" in body and "third person" not in body, body
    one = bench.ok("styleSkill", {"books": [books["gale"], books["author"]], "parts": {"view": books["gale"]}})
    assert "third person, close" in manner.body_of(bench, one), "one choice settles the person"
    step("books and authors blend; what was not read is left out and said; two points of view are settled by one choice")


def checked(bench, step, books):
    sources = texts(bench, books)
    # Gale's lines on speech hold Ember's phrase, though Ember gives only the voice.
    plain = manner.body_of(bench, bench.ok("styleSkill", books["gale"]))
    assert PHRASE.lower() in plain.lower(), plain
    mixed = bench.ok("styleSkill", {"books": [books["gale"]], "parts": {"voice": books["ember"]}})
    body = manner.body_of(bench, mixed)
    assert PHRASE.lower() not in body.lower() and mixed["leftOut"] >= 1, body
    manner.holds_nothing(body, sources, GALE_NAMES)
    # A part from a source holds that source's names against every line, and the blend's against the part's.
    path = os.path.join(bench.plugin, "data", "fake-style.json")
    with open(path) as file:
        data = json.load(file)
    kept = json.dumps(data)
    for chapter in data["books"][str(books["author"])]["described"]["chapters"]:
        chapter.update(tone=["wistful"], voice=["lyrical"])
    data["authors"]["Peregrine Ashdown"]["books"][0] = data["books"][str(books["author"])]
    with open(path, "w") as file:
        json.dump(data, file)
    alone = manner.body_of(bench, bench.ok("styleSkill", {"parts": {"voice": books["author"], "pace": books["author"]}}))
    assert "wistful" in alone and "lyrical" in alone, alone
    against = manner.body_of(bench, bench.ok("styleSkill", {"books": [books["gale"]], "parts": {"voice": books["author"]}}))
    assert "wistful" not in against.lower() and "lyrical" not in against.lower(), "the blend's ship and character: " + against
    # Ember is no source of this one: only Gale's and the author's text counts.
    manner.holds_nothing(against, [sources[0], sources[2]], GALE_NAMES)
    with open(path, "w") as file:
        file.write(kept)
    bench.ok("forbid", "pace breathless")
    refused = bench.ok("styleSkill", {"books": [books["gale"]], "parts": {"pace": books["ember"]}})
    assert "breathless" not in manner.body_of(bench, refused).lower(), refused
    for seed in ("one", "two", "three", "four"):
        drawn = bench.ok("styleSkill", {"random": 3, "seed": seed})
        body = manner.body_of(bench, drawn)
        assert "breathless" not in body.lower(), body
        manner.holds_nothing(body, sources, GALE_NAMES)
        assert PHRASE.lower() not in body.lower() or books["ember"] not in drawn["books"], body
    bench.ok("settings", {"forbidden_names": []})
    step("every line of a mix and of a random pick is checked against every source, and refused names are left out")


def never_ours(bench, step, books):
    for asked in ([books["own"]], {"books": [books["gale"], books["own"]]}, {"parts": {"voice": books["own"]}}):
        refused = bench.run("styleSkill", asked)
        assert "never a source" in refused.get("error", ""), (asked, refused)
    theirs = bench.ok("styleSkill", {"author": "Storyteller"})
    body = manner.body_of(bench, theirs)
    assert theirs["books"] == [books["author"]], theirs
    assert "second person" in body and "dreamlike" not in body and "ornate" not in body and "mostly in direct speech" not in body, body
    step("a book Storyteller wrote is never a source: not by number, not as a part, not among an author's")


def picking(bench, step, books):
    able = {books["gale"], books["ember"], books["author"]}
    seen = set()
    for seed in ("a", "b", "c", "d", "e", "f", "g", "h"):
        first = bench.ok("pickManner", 1, seed)
        assert first == bench.ok("pickManner", 1, seed), (seed, first)
        numbers = [one["id"] for one in first["books"]]
        assert len(numbers) == 1 and set(numbers) <= able and first["seed"] == seed, first
        seen.update(numbers)
    assert len(seen) > 1, seen
    most = bench.ok("pickManner", 3, "all")
    assert {one["id"] for one in most["books"]} == able, f"never one unread, too short or our own: {most}"
    assert len(bench.ok("pickManner", 99, "all")["books"]) == 3
    before = skills_by_id(bench)
    bench.ok("pickManner", 2, "nothing kept")
    assert skills_by_id(bench).keys() == before.keys()
    drawn = bench.ok("styleSkill", {"random": 2, "seed": "pair"})
    assert drawn["seed"] == "pair" and len(drawn["books"]) == 2 and set(drawn["books"]) <= able, drawn
    assert sorted(drawn["books"]) == sorted(one["id"] for one in bench.ok("pickManner", 2, "pair")["books"])
    step("a random pick takes only books begun that tell enough, the same ones for the same seed")


def form(bench, step, books):
    offered = bench.ok("storyForm")
    fields = {field["id"]: field for field in offered["fields"]}
    manners = [choice["value"] for choice in fields["manner"]["choices"]]
    assert manners == ["none", "books", "author", "mix", "random"] and fields["manner"]["value"] == "none", fields["manner"]
    assert fields["manner"]["when"] == {"where": ["new", "world", "sequel"]}
    assert fields["manner_books"]["when"]["manner"] == "books" and fields["manner_surprise"]["when"]["manner"] == "random"
    listed = [choice["value"] for choice in fields["manner_mix"]["choices"]]
    assert str(books["gale"]) in listed and str(books["own"]) not in listed and str(books["unread"]) not in listed, listed
    for part in ("prose", "speech", "view", "voice", "pace", "telling"):
        sources = [choice["value"] for choice in fields["manner_" + part]["choices"]]
        assert sources[0] == "blend" and f"book:{books['gale']}" in sources and "author:Peregrine Ashdown" in sources, sources
        assert f"book:{books['own']}" not in sources and "author:Storyteller" not in sources, sources
    drawn = bench.run("formCheck", {})
    assert not drawn.get("error"), drawn
    formchecks.all_well(bench, offered)
    for language in ("nl", "de", "fr", "es"):
        spoken = bench.ok("reviewWords", language, "xyz")
        assert spoken["missing"] == [] and spoken["made"]["title"] != "Picked at random", spoken
        assert bench.ok("reviewWords", language, "")["missing"] == []
    step("the form of a new story offers a manner: books, an author, a mix part by part, or at random, in every language")


def reviewing(bench, step, books):
    bench.control()
    before = skills_by_id(bench)
    chosen = {"wish": "a bell foundry", "manner": "random", "manner_count": 1, "manner_seed": "a", "skills": [], "chapters": 2}
    left = bench.ok("sentForm", chosen, [None])
    assert left["made"] is None and bench.calls() == [] and skills_by_id(bench).keys() == before.keys(), left
    picked = bench.ok("pickManner", 1, "a")["books"][0]
    shown = left["forms"][0]
    assert shown["title"] == "Picked at random" and picked["title"] in shown["intro"] and "seed a" in shown["intro"], shown
    assert [choice["value"] for choice in shown["fields"][0]["choices"]] == ["start", "again"], shown
    again = bench.ok("sentForm", chosen, [{"next": "again"}, {"next": "start"}])
    first, second = (form["intro"].split("\n")[0] for form in again["forms"])
    assert first != second and len(again["forms"]) == 2, (first, second)
    kept = set(skills_by_id(bench)) - set(before)
    story = bench.story(again["made"]["story"])
    assert len(kept) <= 1 and [one["id"] for one in story["skills"]][0].startswith("manner-"), (kept, story["skills"])
    assert second.split('"')[1] in skills_by_id(bench)[story["skills"][0]["id"]]["from"], "the pick that was accepted"
    step("a random pick is shown before the story starts; Pick again picks another, and leaving it starts nothing")


def saying(bench, step, books):
    bench.control()
    half = {"manner": "mix", "manner_mix": [str(books["gale"])], "manner_voice": f"book:{books['short']}", "skills": [], "chapters": 2}
    left = bench.ok("sentForm", half, [None])
    assert left["made"] is None and bench.calls() == [], left
    intro = left["forms"][0]["intro"]
    assert '"Thin Pamphlet" is not read far enough' in intro and left["forms"][0]["accept"] == "Start Writing", intro
    mute = os.path.join(bench.plugin, "data", "fake-style.json")
    with open(mute) as file:
        kept = file.read()
    data = json.loads(kept)
    data["books"][str(books["ember"])]["described"] = {}
    with open(mute, "w") as file:
        json.dump(data, file)
    untold = bench.ok("sentForm", dict(half, manner_voice=f"book:{books['ember']}"), [None])["forms"][0]["intro"]
    assert "tells nothing yet" in untold and "voice and tone" in untold and "under Tone" in untold, untold
    made = bench.ok("styleSkill", {"books": [books["gale"]], "parts": {"voice": books["ember"]}})
    body = manner.body_of(bench, made)
    assert "tone be" not in body and "voice be" not in body, "never another source's part in its place: " + body
    with open(mute, "w") as file:
        file.write(kept)
    whole = bench.ok("sentForm", {"manner": "books", "manner_books": [str(books["gale"])], "skills": ["wry"], "chapters": 2}, [])
    assert whole["forms"] == [], "with nothing to say, no second form"
    ids = [one["id"] for one in bench.story(whole["made"]["story"])["skills"]]
    assert ids[0] == "wry" and ids[1].startswith("manner-"), ids
    step("what a source can't tell is said before anything is written; otherwise the manner's skill is ticked and writing starts")


def surprising(bench, step, books):
    bench.control()
    asked = {"manner": "random", "manner_count": 2, "manner_seed": "pair", "manner_surprise": True, "skills": [], "chapters": 2}
    titles = [one["title"] for one in bench.ok("pickManner", 2, "pair")["books"]]
    secrets = titles + GALE_NAMES + ["Peregrine", "Ashdown", "Cinder Almanac"]
    sent = bench.run("sentForm", asked, [])
    assert not sent.get("error") and sent["result"]["forms"] == [], sent
    made = sent["result"]["made"]
    story = bench.story(made["story"])
    skill = skills_by_id(bench)[story["skills"][0]["id"]]
    told_now = json.dumps([sent["said"], sent["log"], made, skill, story])
    for title in titles:
        assert title not in told_now and title not in bench.omabook("text", made["book"]).stdout, (title, told_now)
    assert "surprise" in skill["from"] and "reveal" not in story, (skill, story)
    quiet = bench.ok("styleSkill", {"random": 2, "seed": "pair", "surprise": True})
    assert "books" not in quiet and "unread" not in quiet and quiet["id"] == skill["id"], quiet
    ended = bench.ok("nextChapter", made["book"])
    assert ended["ended"], ended
    page = bench.omabook("text", made["book"]).stdout
    assert "The surprise: it was written in the manner of" in page and all(title in page for title in titles), page[-600:]
    for call in bench.calls():
        for name in secrets:
            assert name not in call["prompt"], (call["task"], name)
    assert all(call["prompt"].count("THE ORIGINALITY RULE") for call in bench.calls() if call["task"] in ("world", "chapter"))
    step("a surprise says nothing of what was picked until the story ends, then its last page tells; no prompt ever does")
    return made


def linked(bench, step, books, ended):
    bench.control()
    after = bench.ok(
        "startFromForm", {"where": "sequel", "story": ended["story"], "manner": "books", "manner_books": [books["gale"]], "chapters": 2}
    )
    ids = [one["id"] for one in bench.story(after["story"])["skills"]]
    earlier = bench.story(ended["story"])["skills"][0]["id"]
    assert len(ids) == 1 and ids[0].startswith("manner-") and ids[0] != earlier, (ids, earlier)
    mixed = bench.ok(
        "startFromForm",
        {"manner": "mix", "manner_mix": [books["gale"]], "manner_authors": ["Peregrine Ashdown"], "skills": ["wry"], "chapters": 2},
    )
    assert [one["id"] for one in bench.story(mixed["story"])["skills"]][0] == "wry"
    branched = bench.ok(
        "startFromForm", {"where": "branch", "story": ended["story"], "chapter": 1, "manner": "books", "manner_books": [books["gale"]]}
    )
    manners = [one["id"] for one in bench.story(branched["story"])["skills"] if one["id"].startswith("manner-")]
    assert manners == [earlier], f"a branch is written as its story is: {manners}"
    refused = bench.run("startFromForm", {"manner": "books", "manner_books": [books["own"]], "skills": []})
    assert "never a source" in refused.get("error", ""), refused
    step("the command line starts a mix too; a sequel's new manner takes the earlier one's place, and a branch keeps its own")


def absent(bench, step, books):
    with stood_in(bench, "no_style.js"):
        assert not [field["id"] for field in bench.ok("storyForm")["fields"] if field["id"].startswith("manner")]
        refused = bench.run("startFromForm", {"manner": "random", "skills": []})
        assert "Update Omabook" in refused.get("error", ""), refused
        assert "Update Omabook" in bench.run("pickManner", 1, "a").get("error", "")
    step("without style profiles the form offers no manner, and asking for one says to update Omabook")


def check(bench, step):
    bench.control()
    books = library(bench)
    with stood_in(bench, "fake_style.js", "fake_ask.js", data=profiles(books)):
        mixing(bench, step, books)
        checked(bench, step, books)
        never_ours(bench, step, books)
        picking(bench, step, books)
        form(bench, step, books)
        reviewing(bench, step, books)
        saying(bench, step, books)
        linked(bench, step, books, surprising(bench, step, books))
    absent(bench, step, books)
