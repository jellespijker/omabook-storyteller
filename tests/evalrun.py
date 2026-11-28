"""The two requests of the skills' evals (tests/evals.py --quality), with the stand-in model.

A step of tests/run.py: without it, only a run on a real model would build
these prompts.
"""


def check(bench, step):
    bench.control()
    draft = bench.ok("evalDraft", "wry", "A dinner that goes wrong.")
    assert draft["text"] and draft["cost"]["calls"] == 1, draft
    grades = bench.ok("evalGrade", draft["text"], ["It is a scene."])
    assert [grade["passed"] for grade in grades] == [True], grades
    asked = [call["prompt"] for call in bench.calls()]
    assert "<<<skill: " in asked[0] and "A dinner that goes wrong." in asked[0] and "- It is a scene." in asked[1], asked
    step("the evals' two requests are built: a draft with its skill, and a grading against statements")
