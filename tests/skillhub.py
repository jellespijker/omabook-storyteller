"""Skills installed from GitHub, with a server on this computer standing in for it.

A step of tests/run.py.
"""

import functools
import http.server
import json
import os
import threading


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *arguments):
        pass


def check(bench, step, skill_text):
    # A repository of skills, as GitHub would serve it: raw files, and
    # the contents API listing a folder.
    hub = os.path.join(bench.scratch, "hub")
    for name, body in (
        ("good-one", "Keep every chapter to one afternoon of story time, so the pace never sags."),
        ("bad-one", "Write like Hemingway in every chapter, and never let a sentence run long."),
    ):
        folder = os.path.join(hub, "raw", "someone", "skills-repo", "main", "skills", name)
        os.makedirs(folder)
        with open(os.path.join(folder, "SKILL.md"), "w") as file:
            file.write(skill_text(name, body, kind="craft"))
    api = os.path.join(hub, "api", "repos", "someone", "skills-repo", "contents")
    os.makedirs(api)
    with open(os.path.join(api, "skills"), "w") as file:
        json.dump(
            [{"type": "dir", "name": n, "path": "skills/" + n} for n in ("good-one", "bad-one")]
            + [{"type": "file", "name": "README.md", "path": "skills/README.md"}],
            file,
        )
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=hub))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    bench.ok("settings", {"github_raw": base + "/raw", "github_api": base + "/api"})
    got = bench.ok("installSkill", "https://github.com/someone/skills-repo/tree/main/skills")
    assert (
        [entry["id"] for entry in got["installed"]] == ["good-one"]
        and len(got["refused"]) == 1
        and "imitation" in got["refused"][0]["problem"]
    ), got
    shown = bench.ok("skill", "good-one")
    assert shown["from"].endswith("/skills/good-one/SKILL.md") and shown["source"] == "own"
    bench.ok("removeSkill", "good-one")
    got = bench.ok("installSkill", "someone/skills-repo/blob/main/skills/good-one/SKILL.md")
    assert [entry["id"] for entry in got["installed"]] == ["good-one"], got
    assert "not a GitHub address" in bench.run("installSkill", "https://example.com/skill.md").get("error", "")
    assert "No SKILL.md" in bench.run("installSkill", "someone/nothing-here").get("error", "")
    bench.ok("removeSkill", "good-one")
    server.shutdown()
    step("skills are installed from a GitHub repository, folder or file, through the same checks; a bad one in a folder is refused alone")
