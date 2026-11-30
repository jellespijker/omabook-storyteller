"""What tests/run.py asks of the form that starts a story, beyond its fields."""


def laid_out(fields):
    """The fields in their order, the manner's (tests/mannermix.py) aside, and where a story may live."""
    ordinary = ["wish", "where", "story", "chapter", "skills", "pov", "tone", "chapters", "words"]
    assert [one for one in fields if not one.startswith("manner")] == ordinary, list(fields)
    assert [choice["value"] for choice in fields["where"]["choices"]] == ["new", "world", "sequel", "branch"]


def skills_offered(field, skills):
    """Every skill is a box to tick, standing in the group of its kind."""
    assert {choice["value"] for choice in field["choices"]} == {skill["id"] for skill in skills}
    groups = [choice["group"] for choice in field["choices"]]
    assert all(groups) and "Style" in groups and "Craft" in groups, groups


def choices_have_values(form):
    """Omabook refuses a choice without a value; every one has one, the defaults included."""
    for field in form["fields"]:
        for choice in field.get("choices", []):
            value = choice["value"] if isinstance(choice, dict) else choice
            assert value != "", (field["id"], choice)


def translated(bench):
    """In each language Storyteller has, nothing the form says is left in English."""
    for language, title in [("nl", "Een nieuw verhaal schrijven"), ("de", "Eine neue Geschichte schreiben"),
                            ("fr", "Écrire une nouvelle histoire"), ("es-MX", "Escribir una historia nueva")]:
        spoken = bench.ok("storyForm", language)
        assert spoken["missing"] == [], (language, spoken["missing"])
        assert spoken["made"]["title"] == title, spoken["made"]["title"]
    assert bench.ok("storyForm", "ja")["made"]["title"] == "Write a new story"


def all_well(bench, form):
    choices_have_values(form)
    translated(bench)
