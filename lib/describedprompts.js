// The words of a skill made from style profiles for what a model said of a
// book in Omabook (see `library.style` in the plugin guide): each is a word
// of a closed list there, and this says what the plugin tells for it. A word
// that isn't here goes nowhere.
var DescribedPrompts = (function () {
    "use strict";

    const TONE = {warm: "warm", bleak: "bleak", playful: "playful", ominous: "ominous", melancholy: "melancholy", hopeful: "hopeful",
                  tense: "tense", comic: "comic", solemn: "solemn", wistful: "wistful", "matter-of-fact": "matter-of-fact", dreamlike: "dreamlike"};
    const VOICE = {plain: "plain", lyrical: "lyrical", wry: "wry", formal: "formal", colloquial: "colloquial", ornate: "ornate",
                   terse: "terse", analytical: "analytical"};
    const PACE = {
        slow: "Let the pace be slow, with room to dwell.",
        steady: "Hold a steady pace.",
        brisk: "Keep the pace brisk.",
        breathless: "Keep the pace breathless, with little room to rest."
    };
    // Of the devices a description names, those that are ways of telling.
    // The rest say what a book is about, which is not taken.
    const DEVICES = {
        "unreliable-narrator": "Let the telling be one the reader learns to doubt.",
        "frame-story": "Set the story inside a frame, told from another time or another teller.",
        flashbacks: "Step back into earlier times where the present needs it."
    };
    const SHAPE = {
        rising: "Let tension rise slowly from the opening to its height late in the book.",
        falling: "Open at high tension and let it ease towards the end.",
        peaked: "Build tension to its height around the middle, then let the later chapters settle.",
        waves: "Alternate tense chapters with quiet ones.",
        low: "Keep tension low and even throughout.",
        high: "Keep tension high from first to last.",
        even: "Keep tension at an even, moderate level."
    };
    const TURNS = {
        inciting: "the event that sets the story going",
        midpoint: "the turn that changes what the story is after",
        reversal: "the great reversal",
        climax: "the climax",
        resolution: "the resolution"
    };
    const WHERE = [
        [0.2, "very early"], [0.4, "early"], [0.6, "around the middle"], [0.8, "late"], [Infinity, "very late"]
    ];

    return {TONE: TONE, VOICE: VOICE, PACE: PACE, DEVICES: DEVICES, SHAPE: SHAPE, TURNS: TURNS, WHERE: WHERE};
})();
