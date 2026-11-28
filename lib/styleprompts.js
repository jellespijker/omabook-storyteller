// The words of a skill made from style profiles (manner.js): its rule, and
// those for what is measured of a book (describedprompts.js has the rest). A
// skill is sent to the model, so, as with Prompts, every word of one can be
// read in these two; techniques.js chooses among them.
var StylePrompts = (function () {
    "use strict";

    // The first line of every such skill, which goes with a story wherever
    // the skill does.
    const RULE = "These are techniques measured from books the reader chose. Take these techniques and nothing else from any book: "
        + "no sentence or phrase, no name, no place, no character, no plot.";
    const DESCRIPTION = "Techniques measured from books you have read: sentences, speech, point of view, pace. Technique only, nothing else of them.";
    const TITLE = "Measured manner";
    const FIRST = "Where the story or another skill sets the person or the tense, that goes first.";

    // Measured numbers, each as [up to this value, label for a title, the line].
    // The last row of a table takes everything above.
    const SENTENCES = [
        [11, "short sentences", "Keep most sentences short, around {n} words."],
        [17, "mid-length sentences", "Let sentences run to a middling length, around {n} words."],
        [23, "long sentences", "Write long sentences, around {n} words, that carry a thought through its turns."],
        [Infinity, "very long sentences", "Write very long sentences, {n} words and more, clause upon clause, each still clear."]
    ];
    const PARAGRAPHS = [
        [35, "", "Break often: paragraphs of only a few lines."],
        [90, "", "Give paragraphs a moderate length, one step of thought or action each."],
        [Infinity, "", "Let paragraphs run long before breaking."]
    ];
    const SPEECH = [
        [0.1, "little speech", "Use very little direct speech: narration carries the story."],
        [0.25, "some speech", "Use direct speech sparingly, among longer stretches of narration."],
        [0.45, "much speech", "Give direct speech a large share: people talk often, and talk moves things on."],
        [Infinity, "mostly speech", "Carry the story mostly in direct speech, with narration kept lean between the lines."]
    ];
    const SCENE = [
        [0.4, "", "Move much of the story in summary, and save full scenes for what matters most."],
        [0.7, "", "Balance full scenes with passages of summary."],
        [Infinity, "", "Tell mostly in scene, moment by moment, and keep summary brief."]
    ];
    const VARIETY = [
        [0.62, "", "Keep the vocabulary plain and let words come back."],
        [0.73, "", ""],
        [Infinity, "", "Draw on a wide vocabulary and seldom lean on the same word twice."]
    ];
    const LEVEL = [
        [30, "", "Make it very easy reading: everyday words, one idea at a time."],
        [40, "", "Make it easy reading: mostly familiar words."],
        [50, "", ""],
        [Infinity, "", "Expect an attentive reader: longer words and denser sentences are welcome."]
    ];

    const SPREAD = {
        wide: "Vary sentence length widely, very short ones beside long ones.",
        even: "Keep sentence length even from one to the next."
    };
    // The words Omabook tells a point of view and a tense in (see
    // `library.style` in the plugin guide), and what this plugin says for each.
    const POINT_OF_VIEW = {
        first: "Tell it in the first person.",
        second: "Tell it in the second person.",
        "third-close": "Tell it in the third person, close to one mind at a time, with its thoughts and feelings.",
        "third-distant": "Tell it in the third person from a distance, showing people from outside more than from within."
    };
    const TENSE = {past: "Tell it in the past tense.", present: "Tell it in the present tense.", mixed: "Move between past and present tense where it serves."};

    return {
        RULE: RULE, DESCRIPTION: DESCRIPTION, TITLE: TITLE, FIRST: FIRST, SENTENCES: SENTENCES, PARAGRAPHS: PARAGRAPHS,
        SPEECH: SPEECH, SCENE: SCENE, VARIETY: VARIETY, LEVEL: LEVEL, SPREAD: SPREAD, POINT_OF_VIEW: POINT_OF_VIEW, TENSE: TENSE
    };
})();
