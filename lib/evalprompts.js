// The words sent to the model for the skills' evals (tests/evals.py): the
// prompts no story is written with. They reuse the craft of prompts.js.
var EvalPrompts = (function () {
    "use strict";

    // A skill's eval (tests/evals.py): the brief written with the context a
    // chapter, a plan or an editor's pass has in the plugin, with the skill
    // or without it, so the difference is the skill's.
    function evalTask(brief, chosen) {
        const mode = /^\s*outline/i.test(brief) ? "outline" : /^\s*revise/i.test(brief) ? "revise" : "scene";
        return [
            "Task: eval",
            "",
            mode === "outline" ? "You are planning a novel. Do this:" : mode === "revise" ? "You are the editor of a novel. Do this:" : "You are writing a novel. Do this:",
            Prompts.quoted(brief),
            "",
            mode === "outline" ? Prompts.PLOT_CRAFT : Prompts.CRAFT,
            "",
            "What to stay away from:",
            Prompts.avoidLines([]),
            "",
            Prompts.skills(chosen),
            mode === "outline" ? "Answer with the outline in plain prose, a paragraph a chapter, nothing else." : "Answer with the prose only: no title, no note."
        ].join("\n");
    }

    // Grading an eval's result against plain statements. A judge that is a
    // model is a weak one (docs/craft.md), so the statements are concrete
    // things that can be checked on the page, each answered with evidence.
    function grade(text, statements) {
        return [
            "Task: grade",
            "",
            "Here is a piece of writing:",
            Prompts.quoted(text),
            "",
            "Here are statements about it:",
            Prompts.quoted(statements.map(function (statement) { return "- " + statement; }).join("\n")),
            "",
            "For each statement decide strictly whether it is true of the writing. Quote the words that decide it as evidence.",
            "Answer with one JSON object: {\"grades\": [{\"text\": \"the statement, as given\", \"passed\": true, \"evidence\": \"\"}]}"
        ].join("\n");
    }

    return {evalTask: evalTask, grade: grade};
})();
