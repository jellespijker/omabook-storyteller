"""What tests/run.py asks of the form that starts a story, beyond its fields."""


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
