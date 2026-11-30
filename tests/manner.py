"""Writing in the manner of books or an author: the skill made from Omabook's style profiles.

A step of tests/run.py. What it can check depends on the Omabook it runs on. One
without style profiles (omabook.library.style) is stood in for by
tests/fake_style.js, which answers what is written here; one that has them is
asked itself, and the stand-in is not used. Either way the book's text, its
names in the graph and the skills are Omabook's own.
"""

import json
import os
import re
import shutil

from bench import NAME

# Names and phrases of the source books that sentences of a skill happen to
# share: a ship only ever written with a capital, a character the graph knows,
# and a run of five words.
SHIP, CHARACTER, PHRASE = "Brisk", "Lyrical", "Tell mostly in scene, moment by moment"
AUTHOR = "Ann Pemberton"
NAMES = ["Odile", "Fenwright", "Pemberton", "Quay at Low Water", SHIP, CHARACTER, "drowned crown"]
# What a skill made of `profile` says.
TOLD = (
    "Take these techniques and nothing else from any book",
    "around 9 words",
    "Vary sentence length widely",
    "paragraphs of only a few lines",
    "direct speech a large share",
    "wide vocabulary",
    "very easy reading",
    "third person, close",
    "past tense",
    "Let the tone be: warm.",
    "Step back into earlier times",
    "tension rise slowly",
    "Place the climax late, about 75 percent",
)
TEXT = f"""# One

"We should go," said Odile Fenwright, and she walked along the quay to where they had moored the {SHIP} at dawn.
The old man would tell her nothing. {PHRASE}, as his mother used to say, and no more than that.

# Two

The water rose over the third step. She looked at it for a long while and thought about the debt.
"""


def six_word_runs(text):
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {" ".join(words[at : at + 6]) for at in range(len(words) - 5)}


def profile(book, **changes):
    measures = {
        "words": 20000,
        "sentences": 2200,
        "sentence_length": {
            "mean": 9.1,
            "median": 8,
            "p90": 22,
            "histogram": [{"from": 1, "to": 5, "count": 700}, {"from": 31, "to": 40, "count": 300}],
        },
        "paragraph_length": {"mean": 28.0},
        "dialogue_share": 0.38,
        "scene_share": 0.82,
        "vocabulary": {"variety": 0.76},
        "reading_level": {"lix": 24.0, "band": "very-easy"},
        "point_of_view": "third-close",
        "tense": "past",
    }
    chapters = [
        {
            "section": section,
            "tension": tension,
            "pace": "brisk",
            "tone": ["warm", "Odile"],
            "voice": ["plain", "lyrical"],
            "tropes": ["revenge", "flashbacks", "the drowned crown of Fenwright"],
        }
        for section, tension in enumerate((2, 3, 5, 6, 8, 9))
    ]
    made = {
        "book": book,
        "begun": True,
        "whole": True,
        "measured": True,
        "language": "en",
        "sections": 6,
        "measures": measures,
        "described": {
            "tone": ["warm", "Fenwright"],
            "voice": ["plain", "lyrical"],
            "tropes": ["revenge", "flashbacks"],
            "pace": "brisk",
            "chapters": chapters,
            "turns": [{"section": 4, "turn": "climax"}, {"section": 1, "turn": "Odile leaves"}],
        },
    }
    made.update(changes)
    return made


def add_book(bench, title, text, status="read"):
    path = os.path.join(bench.scratch, title + ".md")
    with open(path, "w", encoding="utf-8") as file:
        file.write(text)
    before = {book["id"] for book in bench.json("list")}
    bench.omabook("add", path)
    book = next(book["id"] for book in bench.json("list") if book["id"] not in before)
    bench.omabook("set", book, "--title", title, "--authors", AUTHOR, *(["--status", status] if status else []))
    return book


def body_of(bench, skill):
    return bench.ok("skill", skill["id"])["body"]


def holds_nothing(body, texts, names):
    for name in names:
        assert not re.search(rf"\b{re.escape(name)}\b", body, re.I), (name, body)
    techniques = body.split("\n", 1)[1]
    for text in texts:
        shared = six_word_runs(techniques) & six_word_runs(text)
        assert not shared, (shared, body)


def has_profiles(bench):
    return "omabook.library.style(" in bench.omabook("plugin", "api").stdout


def check(bench, step):
    bench.control()
    source = add_book(bench, "The Quay at Low Water", TEXT)
    unread = add_book(bench, "The Mill Pond", "# One\n\nNothing happened at the mill.\n", status="")
    if has_profiles(bench):
        print("skip      the stand-in for style profiles: this Omabook has them, and is asked itself", flush=True)
        real(bench, step, unread)
    else:
        print("skip      the real style profiles: this Omabook has no omabook.library.style; tests/fake_style.js stands in", flush=True)
        absent(bench, step, source)
        faked(bench, step, source, unread)


def registered(bench):
    return json.dumps(bench.json("plugin", "check", NAME, "--folder", bench.plugins)["registered"])


def absent(bench, step, source):
    assert "story-manner" not in registered(bench)
    refused = bench.run("styleSkill", source)
    assert "style profiles" in refused.get("error", "") and "Update Omabook" in refused["error"], refused
    step("on an Omabook without style profiles the command is not there, and asking for the skill says to update Omabook")


def faked(bench, step, source, unread):
    other = add_book(bench, "Salt Ledgers", "# One\n\nShe counted the sacks twice.\n")
    bench.omabook("graph", "add", "--kind", "character", "--name", CHARACTER, "--summary", "A ferryman.", "--book", source, "--section", 0)
    long_winded = profile(other, language="nl")
    long_winded["measures"] = dict(
        long_winded["measures"], words=60000, sentences=1800, dialogue_share=0.05, sentence_length={"mean": 33.3, "histogram": []}
    )
    together = {
        "author": AUTHOR,
        "language": "en",
        "books": [profile(source)],
        "measures": profile(source)["measures"],
        "described": {"tone": ["wistful"], "voice": ["terse"], "tropes": [], "pace": "slow"},
    }
    data = os.path.join(bench.plugin, "data", "fake-style.json")
    with open(data, "w") as file:
        json.dump({"books": {str(source): profile(source), str(other): long_winded}, "authors": {AUTHOR: together}}, file)
    main = os.path.join(bench.plugin, "main.js")
    with open(main, encoding="utf-8") as file:
        shipped = file.read()
    shutil.copy(os.path.join(os.path.dirname(__file__), "fake_style.js"), bench.plugin)
    with open(main, "w", encoding="utf-8") as file:
        file.write(shipped.replace("Manner.register(", 'omabook.include("fake_style.js");\nManner.register('))
    try:
        with_profiles(bench, step, source, other, unread)
    finally:
        with open(main, "w", encoding="utf-8") as file:
            file.write(shipped)
        os.remove(os.path.join(bench.plugin, "fake_style.js"))
        os.remove(data)


def with_profiles(bench, step, source, other, unread):
    made = one_book(bench, step, source)
    several(bench, step, source, other, unread)
    asking(bench, step, source, unread)
    written(bench, step, made)


def one_book(bench, step, source):
    made = bench.ok("styleSkill", source)
    assert made["kind"] == "style" and made["source"] == "own" and made["books"] == [source], made
    assert not made["problems"], made
    assert made["name"] == "Manner: short sentences, much speech" and made["stages"] == ["plot", "draft", "revise"], made
    assert "The Quay at Low Water" in made["from"], made
    body = body_of(bench, made)
    for line in TOLD:
        assert line in body, (line, body)
    holds_nothing(body, [TEXT], NAMES)
    step("a book's style profile becomes a style skill of techniques: sentences, speech, person, tense, tone, tension and the climax")

    # The ship takes the line on pace, the character the one on the voice, and
    # the book's own run of words the one on scenes. Words of a profile that
    # are in no list go nowhere.
    assert made["leftOut"] == 3, (made["leftOut"], body)
    for gone in ("brisk", "lyrical", "moment by moment", "revenge", "Odile leaves"):
        assert gone.lower() not in body.lower(), (gone, body)
    told = json.dumps(made)
    assert CHARACTER not in told and SHIP not in told, "what was left out is not named: it may not have been read yet"
    step("a sentence of the skill that holds a source book's name or phrase is left out, and words outside Omabook's lists never go in")
    return made


def several(bench, step, source, other, unread):
    first = bench.ok("styleSkill", source)
    again = bench.ok("styleSkill", [source])
    assert again["id"] == first["id"] and [one["id"] for one in bench.ok("skills", True)].count(first["id"]) == 1
    both = bench.ok("styleSkill", {"books": [source, other, unread]})
    assert both["id"] != first["id"] and both["books"] == [source, other] and both["unread"] == ["The Mill Pond"], both
    body = body_of(bench, both)
    assert "long sentences, around 20 words" in body and "sparingly" in body, body
    assert "tense." not in body and "easy reading" not in body, "books in two languages share no tense or reading level: " + body
    by_author = bench.ok("styleSkill", {"author": AUTHOR})
    body = body_of(bench, by_author)
    assert "Let the voice be: terse." in body and "Let the tone be: wistful." in body and "pace be slow" in body, body
    holds_nothing(body, [TEXT], NAMES)
    step("several books, or an author, make one skill of what they share; making it again replaces it")


def asking(bench, step, source, unread):
    refusals = (
        (unread, "only as far as you have read"),
        ({"author": "Nobody At All"}, "too little"),
        ([], "Say which books"),
        (999999, "no book"),
    )
    for asked, why in refusals:
        refused = bench.run("styleSkill", asked)
        assert why in refused.get("error", ""), (asked, refused)
    assert "story-manner" in registered(bench)
    form = bench.ok("mannerFormCheck", source)
    fields = {field["id"]: field for field in form["fields"]}
    assert fields["books"]["value"] == [str(source)], form
    assert str(unread) not in [choice["value"] for choice in fields["books"]["choices"]], form
    assert AUTHOR in fields["author"]["choices"] and fields["start"]["value"] is True
    asked = bench.run("command:story-manner", {"book": source})
    assert not asked.get("error") and asked["result"] is None, asked
    step("a book not begun is told nothing of; the command asks whose manner, of the books begun")


def written(bench, step, made):
    bench.control()
    bench.ok("startStory", "a lighthouse", [made["id"]])
    sent = {call["task"]: call["prompt"] for call in bench.calls()}
    for task in ("plot", "chapter", "revise"):
        assert "<<<skill: Manner: short sentences, much speech" in sent[task] and "nothing else from any book" in sent[task], task
        assert "THE ORIGINALITY RULE" in sent[task]
    for call in bench.calls():
        for name in ("Odile", "Fenwright", "Pemberton", "Quay at Low Water"):
            assert name not in call["prompt"], (call["task"], name)
    step("a story is written with the skill: the prompts say technique only, keep the originality rule and carry nothing of the books")


def real(bench, step, unread):
    said = '"We should go," said Odile Fenwright.'
    chapter = f"\n\n{said} She walked along the quay and looked at the water. She knew the tide was turning, and it was."
    text = "".join(f"# Chapter {number}{chapter * 30}\n\n" for number in range(1, 4))
    source = add_book(bench, "The Quay in Spring", text)
    assert "story-manner" in registered(bench)
    made = bench.ok("styleSkill", source)
    body = body_of(bench, made)
    assert made["kind"] == "style" and "nothing else from any book" in body and "direct speech" in body, (made, body)
    holds_nothing(body, [text], ["Odile", "Fenwright", "Pemberton", "Quay in Spring"])
    refused = bench.run("styleSkill", unread)
    assert "only as far as you have read" in refused.get("error", ""), refused
    # The author's books are all its sources, the one that holds PHRASE too: the
    # line the first skill may say of scenes is left out of the author's.
    author = bench.ok("styleSkill", {"author": AUTHOR})
    assert source in author["books"] and len(author["books"]) > 1, author
    holds_nothing(body_of(bench, author), [text, TEXT], ["Odile", "Fenwright", "Pemberton"])
    # A pick at random and a mix, from Omabook's own profiles.
    drawn = bench.ok("styleSkill", {"random": 2, "seed": "real"})
    assert drawn["seed"] == "real" and drawn["books"] and unread not in drawn["books"], drawn
    mixed = bench.ok("styleSkill", {"books": [source], "parts": {"speech": source, "prose": f"author:{AUTHOR}"}})
    for skill in (drawn, mixed):
        sources = [bench.omabook("text", book).stdout for book in skill["books"]]
        holds_nothing(body_of(bench, skill), sources, ["Odile", "Fenwright", "Pemberton"])
    step("with Omabook's own style profiles, a skill is made of a book read and of its author; a book not begun is refused")
