// The two requests of the skills' evals (tests/evals.py --quality).
var Evaluate = (function () {
    "use strict";

    // A brief written with a skill, or with none (`id` empty).
    function draft(id, brief) {
        const chosen = id ? [Skills.find(id, true)].filter(Boolean) : [];
        if (id && chosen.length === 0)
            throw new Error("There is no skill called \"" + id + "\".");
        const before = Ai.tally();
        return Ai.prose("eval", EvalPrompts.evalTask(Util.text(brief), chosen.map(Skills.snapshot))).then(function (text) {
            return {text: text, cost: Ai.since(before)};
        });
    }

    // A result graded against statements.
    function grade(text, statements) {
        return Ai.json("grade", EvalPrompts.grade(text, Util.list(statements)), function (answer) {
            const grades = Util.list(answer.grades);
            if (grades.length !== Util.list(statements).length)
                throw new Error("it grades " + grades.length + " statements, and there are " + Util.list(statements).length);
            return grades.map(function (one, index) {
                return {text: Util.list(statements)[index], passed: one.passed === true, evidence: Util.clip(one.evidence, 400)};
            });
        });
    }

    return {draft: draft, grade: grade};
})();
